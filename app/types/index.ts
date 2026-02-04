// TypeScript types for FixItAI

export interface FileNode {
  id: string
  name: string
  type: 'file' | 'folder'
  content?: string
  children?: FileNode[]
  language?: string
  isExpanded?: boolean
}

export type IssueSeverity = 'critical' | 'high' | 'medium' | 'low'

export type IssueCategory = 'bug' | 'security' | 'performance' | 'style' | 'type-safety'

export interface AnalysisIssue {
  id: string
  filePath: string
  line: number
  column?: number
  severity: IssueSeverity
  category: IssueCategory
  title: string
  description: string
  suggestion: string
  codeSnippet?: string
  fixedCode?: string
  isFixed?: boolean
}

export interface AnalysisReport {
  id: string
  timestamp: Date
  totalIssues: number
  issuesByCategory: Record<IssueCategory, number>
  issuesBySeverity: Record<IssueSeverity, number>
  issues: AnalysisIssue[]
  summary: string
}

export interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  timestamp: Date
  toolCalls?: ToolCall[]
}

export interface ToolCall {
  id: string
  name: string
  args: Record<string, unknown>
  result?: unknown
}

// File system state
export interface FileSystemState {
  files: FileNode[]
  activeFileId: string | null
  expandedFolders: Set<string>
}

// Analysis state
export interface AnalysisState {
  isAnalyzing: boolean
  currentReport: AnalysisReport | null
  history: AnalysisReport[]
}

// Utility function to get file extension
export function getFileExtension(filename: string): string {
  const parts = filename.split('.')
  return parts.length > 1 ? parts[parts.length - 1] : ''
}

// Utility function to detect language from extension
export function detectLanguage(filename: string): string {
  const ext = getFileExtension(filename).toLowerCase()
  const languageMap: Record<string, string> = {
    'js': 'javascript',
    'jsx': 'javascript',
    'ts': 'typescript',
    'tsx': 'typescript',
    'vue': 'vue',
    'py': 'python',
    'rb': 'ruby',
    'go': 'go',
    'rs': 'rust',
    'java': 'java',
    'cpp': 'cpp',
    'cc': 'cpp',
    'cxx': 'cpp',
    'hpp': 'cpp',
    'c': 'c',
    'h': 'c',
    'cs': 'csharp',
    'php': 'php',
    'html': 'html',
    'css': 'css',
    'scss': 'scss',
    'json': 'json',
    'yaml': 'yaml',
    'yml': 'yaml',
    'md': 'markdown',
    'sql': 'sql',
    'sh': 'bash',
    'bash': 'bash'
  }
  return languageMap[ext] || 'plaintext'
}

// Generate unique ID
export function generateId(): string {
  return Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15)
}
