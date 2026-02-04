// AI Chat endpoint for code analysis
import { createOpenRouter } from '@openrouter/ai-sdk-provider'
import { streamText, tool, convertToModelMessages, stepCountIs } from 'ai'
import type { UIMessage } from 'ai'
import { z } from 'zod'

export default defineLazyEventHandler(async () => {
  const config = useRuntimeConfig()
  const apiKey = config.openrouterApiKey

  if (!apiKey) {
    throw new Error('Missing OPENROUTER_API_KEY environment variable')
  }

  const openrouter = createOpenRouter({
    apiKey: apiKey
  })

  return defineEventHandler(async (event) => {
    const body = await readBody(event)
    console.log('[Server] Received request body keys:', Object.keys(body))
    console.log('[Server] Messages count:', body.messages?.length || 0)
    console.log('[Server] Files count:', body.files?.length || 0)
    console.log('[Server] Model:', body.model)
    
    const { messages = [], files = [], model = 'nvidia/nemotron-nano-9b-v2:free' } = body as { 
      messages?: UIMessage[]
      files?: { path: string; content: string; language: string }[]
      model?: string
    }

    if (!messages || messages.length === 0) {
      console.error('[Server] ERROR: No messages provided!')
      throw createError({
        statusCode: 400,
        message: 'Messages array is required'
      })
    }

    const fileList = files.length > 0 
      ? files.map(f => `- ${f.path} (${f.language})`).join('\n')
      : 'No files loaded yet.'

    const systemPrompt = `You are CodeRoko, an expert AI code analysis agent. Your job is to analyze code for bugs, security vulnerabilities, performance issues, code style problems, and type safety concerns.

## Your Capabilities:
1. **Bug Detection**: Find logic errors, null pointer issues, race conditions, off-by-one errors
2. **Security Analysis**: Identify XSS, SQL injection, sensitive data exposure, insecure practices
3. **Performance Issues**: Detect inefficient algorithms, memory leaks, N+1 queries, unnecessary operations
4. **Code Style**: Check naming conventions, code organization, best practices
5. **Type Safety**: Find type-related issues, any types, missing type checks

## Available Files in the Project:
${fileList}

## Instructions:
- When asked to analyze, use the analyzeCode tool to scan files and report issues
- When asked to fix code, use the updateFile tool to apply fixes
- Always explain what you found and why it's an issue
- Provide severity levels: critical, high, medium, low
- Be thorough but concise in your explanations
- When fixing code, show what you changed and why

## Response Format:
When reporting issues, structure them clearly with:
- File path and line number
- Severity and category
- Clear description of the issue
- Suggested fix with code example`

    const result = streamText({
      model: openrouter.chat(model),
      system: systemPrompt,
      messages: await convertToModelMessages(messages),
      stopWhen: stepCountIs(10),
      tools: {
        analyzeCode: tool({
          description: 'Analyze code files for bugs, security issues, performance problems, style issues, and type safety concerns. Call this when the user asks to analyze their code.',
          inputSchema: z.object({
            analysisScope: z.enum(['all', 'single']).describe('Whether to analyze all files or a single file'),
            filePath: z.string().optional().describe('The file path to analyze if scope is single'),
            categories: z.array(z.enum(['bug', 'security', 'performance', 'style', 'type-safety']))
              .describe('Categories of issues to look for')
          }),
          execute: async ({ analysisScope, filePath, categories }) => {
            // Return the files to analyze - the LLM will do the actual analysis
            if (analysisScope === 'single' && filePath) {
              const file = files.find(f => f.path === filePath)
              if (!file) {
                return { error: `File not found: ${filePath}` }
              }
              return {
                files: [file],
                categories,
                instruction: 'Analyze this file and report all issues found in the specified categories.'
              }
            }
            return {
              files,
              categories,
              instruction: 'Analyze all files and report all issues found in the specified categories.'
            }
          }
        }),

        getFileContent: tool({
          description: 'Get the content of a specific file',
          inputSchema: z.object({
            filePath: z.string().describe('The path of the file to read')
          }),
          execute: async ({ filePath }) => {
            const file = files.find(f => f.path === filePath)
            if (!file) {
              return { error: `File not found: ${filePath}` }
            }
            return {
              path: file.path,
              content: file.content,
              language: file.language
            }
          }
        }),

        updateFile: tool({
          description: 'Update the content of a file to fix issues. Use this when applying fixes.',
          inputSchema: z.object({
            filePath: z.string().describe('The path of the file to update'),
            newContent: z.string().describe('The new content for the file'),
            changes: z.array(z.object({
              line: z.number().describe('Line number that was changed'),
              description: z.string().describe('Description of what was changed')
            })).describe('List of changes made')
          }),
          execute: async ({ filePath, newContent, changes }) => {
            // This will be handled by the client
            return {
              success: true,
              filePath,
              newContent,
              changes,
              message: `File ${filePath} will be updated with ${changes.length} changes.`
            }
          }
        }),

        listFiles: tool({
          description: 'List all files in the project',
          inputSchema: z.object({}),
          execute: async () => {
            return {
              files: files.map(f => ({
                path: f.path,
                language: f.language,
                lineCount: f.content.split('\n').length
              }))
            }
          }
        }),

        createReport: tool({
          description: 'Create a structured analysis report with all found issues',
          inputSchema: z.object({
            summary: z.string().describe('Brief summary of the analysis'),
            issues: z.array(z.object({
              filePath: z.string(),
              line: z.number(),
              severity: z.enum(['critical', 'high', 'medium', 'low']),
              category: z.enum(['bug', 'security', 'performance', 'style', 'type-safety']),
              title: z.string(),
              description: z.string(),
              suggestion: z.string(),
              codeSnippet: z.string().optional(),
              fixedCode: z.string().optional()
            }))
          }),
          execute: async ({ summary, issues }) => {
            return {
              reportGenerated: true,
              summary,
              totalIssues: issues.length,
              issues
            }
          }
        })
      }
    })

    return result.toUIMessageStreamResponse()
  })
})
