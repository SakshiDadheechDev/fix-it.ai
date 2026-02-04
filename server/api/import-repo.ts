// API endpoint to import a GitHub repository
import { runRemoteAction } from 'repomix'
import * as os from 'node:os'
import * as path from 'node:path'

// Language detection based on file extension
const extensionToLanguage: Record<string, string> = {
  '.js': 'javascript',
  '.jsx': 'javascript',
  '.ts': 'typescript',
  '.tsx': 'typescript',
  '.vue': 'vue',
  '.py': 'python',
  '.rb': 'ruby',
  '.go': 'go',
  '.rs': 'rust',
  '.java': 'java',
  '.kt': 'kotlin',
  '.swift': 'swift',
  '.c': 'c',
  '.cpp': 'cpp',
  '.h': 'c',
  '.hpp': 'cpp',
  '.cs': 'csharp',
  '.php': 'php',
  '.html': 'html',
  '.css': 'css',
  '.scss': 'scss',
  '.sass': 'sass',
  '.less': 'less',
  '.json': 'json',
  '.yaml': 'yaml',
  '.yml': 'yaml',
  '.xml': 'xml',
  '.md': 'markdown',
  '.sql': 'sql',
  '.sh': 'bash',
  '.bash': 'bash',
  '.zsh': 'bash',
  '.dockerfile': 'dockerfile',
  '.toml': 'toml',
  '.ini': 'ini',
  '.env': 'plaintext',
  '.txt': 'plaintext',
  '.graphql': 'graphql',
  '.gql': 'graphql',
  '.svelte': 'svelte',
  '.astro': 'astro',
}

function getLanguage(filePath: string): string {
  const ext = filePath.substring(filePath.lastIndexOf('.')).toLowerCase()
  
  // Special cases for files without extensions
  const fileName = filePath.split('/').pop()?.toLowerCase() || ''
  if (fileName === 'dockerfile') return 'dockerfile'
  if (fileName === 'makefile') return 'makefile'
  if (fileName === '.gitignore') return 'plaintext'
  if (fileName === '.env' || fileName.startsWith('.env.')) return 'plaintext'
  
  return extensionToLanguage[ext] || 'plaintext'
}

// Filter for code files we want to import
function isCodeFile(path: string): boolean {
  const ext = path.substring(path.lastIndexOf('.')).toLowerCase()
  const codeExtensions = [
    '.js', '.jsx', '.ts', '.tsx', '.vue', '.svelte', '.astro',
    '.py', '.rb', '.go', '.rs', '.java', '.kt', '.swift',
    '.c', '.cpp', '.h', '.hpp', '.cs', '.php',
    '.html', '.css', '.scss', '.sass', '.less',
    '.json', '.yaml', '.yml', '.xml', '.toml',
    '.md', '.sql', '.sh', '.bash', '.graphql', '.gql'
  ]
  
  // Skip certain files
  if (path.includes('node_modules/') ||
      path.includes('.git/') ||
      path.includes('dist/') ||
      path.includes('build/') ||
      path.endsWith('.lock') ||
      path.endsWith('-lock.json') ||
      path.endsWith('-lock.yaml') ||
      path.endsWith('.min.js') ||
      path.endsWith('.min.css') ||
      path.endsWith('.map')) {
    return false
  }
  
  return codeExtensions.includes(ext)
}

export default defineEventHandler(async (event) => {
  const body = await readBody(event)
  const { repoUrl, maxFiles = 50 } = body as { 
    repoUrl: string
    maxFiles?: number
  }

  if (!repoUrl) {
    throw createError({
      statusCode: 400,
      message: 'Repository URL is required'
    })
  }

  // Validate GitHub URL format
  const githubUrlPattern = /^https?:\/\/(www\.)?github\.com\/[\w.-]+\/[\w.-]+\/?.*$/
  if (!githubUrlPattern.test(repoUrl.replace(/\.git$/, ''))) {
    throw createError({
      statusCode: 400,
      message: 'Invalid GitHub repository URL. Format: https://github.com/owner/repo'
    })
  }

  console.log('[import-repo] Fetching repository:', repoUrl)

  try {
    // Use /tmp directory for serverless environments (read-only filesystem)
    const isServerless = typeof process !== 'undefined' && process.env?.VERCEL
    const tempDir = isServerless ? '/tmp' : os.tmpdir()
    const outputPath = path.join(tempDir, `repomix-${Date.now()}.xml`)
    
    console.log('[import-repo] Using temp output path:', outputPath)
    
    // Use repomix runRemoteAction to fetch and process remote repo
    const actionResult = await runRemoteAction(
      repoUrl, // Single string, not array
      {
        output: outputPath, // Output to temp directory for serverless
        copy: false // Don't copy to clipboard
      }
    )

    const result = actionResult.packResult

    console.log('[import-repo] Pack result:', {
      totalFiles: result.totalFiles,
      totalTokens: result.totalTokens,
      processedFilesCount: result.processedFiles?.length
    })

    // Convert processedFiles to our format
    const files = (result.processedFiles || [])
      .filter(f => isCodeFile(f.path))
      .slice(0, maxFiles)
      .map(f => ({
        path: f.path,
        content: f.content,
        language: getLanguage(f.path)
      }))

    console.log('[import-repo] Returning files:', files.length)

    return {
      success: true,
      repoUrl,
      totalFiles: result.totalFiles,
      totalTokens: result.totalTokens,
      files,
      truncated: (result.processedFiles?.length || 0) > maxFiles
    }
  } catch (error: any) {
    console.error('[import-repo] Error:', error)
    throw createError({
      statusCode: 500,
      message: error.message || 'Failed to import repository'
    })
  }
})
