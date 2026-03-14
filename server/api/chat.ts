// AI Chat endpoint for code analysis
import { createOllama } from 'ai-sdk-ollama'
import { createGoogleGenerativeAI } from '@ai-sdk/google'
import { streamText, tool, convertToModelMessages, stepCountIs, hasToolCall, consumeStream } from 'ai'
import type { UIMessage } from 'ai'
import { z } from 'zod'

// Models that use Google provider
const GOOGLE_MODELS = new Set([
  'gemini-2.5-flash',
  'gemini-2.5-pro',
  'gemini-2.0-flash',
  'gemini-3-flash-preview',
  'gemma-3-27b-it',
])

export default defineEventHandler(async (event) => {
  const requestStart = Date.now()
  console.log('\n==========================================')
  console.log('[Server] NEW CHAT REQUEST at', new Date().toISOString())
  console.log('==========================================')

  const runtimeConfig = useRuntimeConfig()
  const ollamaApiKey = runtimeConfig.ollamaApiKey as string
  const googleApiKey = runtimeConfig.googleApiKey as string

  const body = await readBody(event)
  console.log('[Server] Request body keys:', Object.keys(body))
  console.log('[Server] Messages count:', body.messages?.length || 0)
  console.log('[Server] Files count:', body.files?.length || 0)
  console.log('[Server] Model from client:', body.model || '(not sent)')

  const {
    messages = [],
    files = [],
    model = 'gemini-3-flash-preview',
    mode = 'chat',
    instruction = '',
    batchSize = 3,
  } = body as {
    messages?: UIMessage[]
    files?: { path: string; content: string; language: string }[]
    model?: string
    mode?: 'chat' | 'quick-analysis' | 'batch-analysis' | 'batch-fix' | 'fix'
    instruction?: string
    batchSize?: number
  }

  if (!messages || messages.length === 0) {
    console.error('[Server] ERROR: No messages provided!')
    throw createError({ statusCode: 400, message: 'Messages array is required' })
  }

  const isGoogleModel = GOOGLE_MODELS.has(model) || model.startsWith('gemini') || model.startsWith('gemma-')

  console.log('[Server] Using model:', model)
  console.log('[Server] Provider:', isGoogleModel ? 'Google' : 'Ollama')
  console.log('[Server] Ollama key present:', !!ollamaApiKey)
  console.log('[Server] Google key present:', !!googleApiKey)

  if (isGoogleModel && !googleApiKey) {
    throw createError({ statusCode: 401, message: 'NUXT_GOOGLE_API_KEY is not set. Add it to your .env file.' })
  }
  if (!isGoogleModel && !ollamaApiKey) {
    throw createError({ statusCode: 401, message: 'NUXT_OLLAMA_API_KEY is not set. Add it to your .env file.' })
  }

  console.log('[Server] Mode:', mode)
  console.log('[Server] Files to analyze:', files.length)
  files.forEach(f => console.log(`  - ${f.path} (${f.language}, ${f.content.split('\n').length} lines)`))

  // Pick provider based on model
  let aiModel: any
  if (isGoogleModel) {
    console.log('[Server] Creating Google Generative AI client...')
    const google = createGoogleGenerativeAI({ apiKey: googleApiKey })
    aiModel = google(model)
  } else {
    console.log('[Server] Creating Ollama client for https://ollama.com...')
    const ollamaClient = createOllama({ baseURL: 'https://ollama.com', apiKey: ollamaApiKey })
    aiModel = ollamaClient(model)
  }

  const fileList = files.length > 0
    ? files.map((f, index) => `${index + 1}. ${f.path} (${f.language}, ${f.content.split('\n').length} lines)`).join('\n')
    : 'No files loaded yet.'

  const estimatedFileTokens = Math.ceil(files.reduce((total, file) => total + file.content.length, 0) / 4)
  const includeFullContext = mode !== 'batch-analysis' && mode !== 'batch-fix' && estimatedFileTokens <= 25000
  const fileContents = includeFullContext && files.length > 0
    ? files.map(f => `### File: ${f.path}\n\`\`\`${f.language}\n${f.content}\n\`\`\``).join('\n\n')
    : ''

  const systemPrompt = `You are CodeRoko, an expert AI code analysis assistant. You work step by step and keep the user informed at every stage.

## TOKEN-EFFICIENT AGENT WORKFLOW
Optimize for speed and low tool count. Use batch tools whenever possible.

For analysis:
1. For quick-analysis mode, call quickAnalysis exactly once with all confirmed issues and a summary.
2. For batch-analysis mode, call listFiles once, startReport once, then readFiles in batches of ${batchSize} file paths at a time. After each readFiles call, call submitIssues for that batch. Call finishReport once after all files are analyzed.
3. For normal analysis mode, call startReport with the number of files you will analyze.
4. If full file contents are present in this prompt, analyze them directly. Do not call listFiles/readFile/readFiles.
5. If full file contents are not present, call listFiles once, then readFiles with batches of relevant file paths.
6. Report issues with submitIssues once for the whole analysis, or once per large batch. Do not call addIssue repeatedly unless submitIssues cannot be used.
7. Call finishReport exactly once when normal analysis is complete.

For fixes:
1. For batch-fix mode, process files in batches of ${batchSize}. Use readFiles with ${batchSize} file paths at a time, then updateFile for each file that needs changes, verifyFix after each updateFile, and completeTask once all batches are done.
2. For normal fix mode, call getFileContent/readFile for the file before changing it.
3. Return complete replacement content with updateFile.
4. Include fixedIssueIds when known.
5. Call verifyFix after each updateFile.
6. Call completeTask when the fix workflow is complete.

For general chat:
Answer from provided context when possible. Use listFiles/readFiles only when you need missing code. Call completeTask when a tool-driven task is done.

${instruction ? `## REQUEST INSTRUCTION\n${instruction}\n` : ''}

## TOOL BUDGET
- Quick analysis: quickAnalysis only. Maximum 1 tool call.
- Batch analysis: listFiles -> startReport -> readFiles(${batchSize} files) -> submitIssues -> repeat batches -> finishReport.
- Batch fix: readFiles(${batchSize} files) -> updateFile per changed file -> verifyFix per changed file -> repeat batches -> completeTask.
- Prefer readFiles over readFile.
- Prefer submitIssues over addIssue.

## AVAILABLE FILES
${fileList}

${fileContents ? `## FULL FILE CONTENTS\n${fileContents}\n` : '## FULL FILE CONTENTS\nNot included because the project is too large. Use readFiles for relevant batches.\n'}

## ANALYSIS CATEGORIES
- **bug**: Logic errors, null/undefined access, off-by-one, unhandled errors
- **security**: SQL injection, XSS, hardcoded secrets, insecure auth
- **performance**: O(n²) loops, memory leaks, N+1 queries
- **style**: Bad naming, duplication, magic numbers
- **type-safety**: Missing null checks, implicit coercion, any types

## IMPORTANT
- Keep tool calls minimal
- In quick-analysis mode, do not call startReport, submitIssues, or finishReport. Call quickAnalysis only.
- submitIssues can include many issues at once
- Keep codeSnippet and fixedCode SHORT (1-3 lines max)
- If a file has no issues, skip it silently
- Do not call the removed createReport tool
- finishReport is mandatory for analysis even if zero issues are found`

  console.log('[Server] System prompt size:', systemPrompt.length, 'chars')

  let convertedMessages: any[]
  try {
    convertedMessages = await convertToModelMessages(messages)
    console.log('[Server] Converted messages:', convertedMessages.length)
  } catch (err: any) {
    console.error('[Server] ERROR converting messages:', err.message)
    throw createError({ statusCode: 400, message: 'Failed to convert messages: ' + err.message })
  }

  const streamStart = Date.now()
  console.log('[Server] Calling streamText...')

  try {
    const result = streamText({
      model: aiModel,
      system: systemPrompt,
      messages: convertedMessages,
      stopWhen: [
        stepCountIs(mode === 'quick-analysis' ? 6 : mode === 'batch-analysis' ? 18 : mode === 'batch-fix' ? 30 : 20),
        hasToolCall('quickAnalysis'),
        hasToolCall('finishReport'),
        hasToolCall('completeTask')
      ],
      prepareStep: ({ stepNumber }: any) => {
        if (mode !== 'quick-analysis') return {}

        return {
          activeTools: ['quickAnalysis'],
          toolChoice: { type: 'tool', toolName: 'quickAnalysis' }
        }
      },
      onStepFinish: ({ toolCalls, toolResults, finishReason }: any) => {
        console.log(`[Server] Step done (${Date.now() - streamStart}ms) finishReason=${finishReason}`)
        if (toolCalls?.length) toolCalls.forEach((tc: any) => console.log(`  Tool: ${tc.toolName}`))
        if (toolResults?.length) toolResults.forEach((tr: any) => console.log(`  Result: ${tr.toolName} ok=${tr.result?.success}`))
      },
      tools: {
        quickAnalysis: tool({
          description: 'Submit a complete quick analysis report in one call. Use this as the only tool in quick-analysis mode.',
          inputSchema: z.object({
            summary: z.string().describe('Concise summary of the analysis result'),
            issues: z.array(z.object({
              filePath: z.string(),
              line: z.number(),
              severity: z.enum(['critical', 'high', 'medium', 'low']),
              category: z.enum(['bug', 'security', 'performance', 'style', 'type-safety']),
              title: z.string().describe('Max 50 chars'),
              description: z.string().describe('Why this is a problem'),
              suggestion: z.string().describe('How to fix it'),
              codeSnippet: z.string().optional().describe('1-3 lines of problematic code'),
              fixedCode: z.string().optional().describe('1-3 lines of fixed code')
            }))
          }),
          execute: async ({ summary, issues }) => {
            console.log(`[Tool:quickAnalysis] ${issues.length} issues`)
            return {
              success: true,
              summary,
              totalIssues: issues.length,
              issues,
              message: `Quick analysis complete. ${issues.length} issue${issues.length === 1 ? '' : 's'} found.`
            }
          }
        }),
        getFileContent: tool({
          description: 'Get the current content of a file before fixing.',
          inputSchema: z.object({ filePath: z.string() }),
          execute: async ({ filePath }) => {
            console.log(`[Tool:getFileContent] ${filePath}`)
            const file = files.find(f => f.path === filePath)
            if (!file) return { error: `Not found: ${filePath}`, availableFiles: files.map(f => f.path) }
            return { success: true, path: file.path, content: file.content, language: file.language, lineCount: file.content.split('\n').length }
          }
        }),
        readFile: tool({
          description: 'Read a file before analyzing or answering code questions. Use this instead of guessing from file names.',
          inputSchema: z.object({ filePath: z.string() }),
          execute: async ({ filePath }) => {
            console.log(`[Tool:readFile] ${filePath}`)
            const file = files.find(f => f.path === filePath)
            if (!file) return { success: false, error: `Not found: ${filePath}`, availableFiles: files.map(f => f.path) }
            return {
              success: true,
              path: file.path,
              content: file.content,
              language: file.language,
              lineCount: file.content.split('\n').length
            }
          }
        }),
        readFiles: tool({
          description: 'Read multiple files in one call. Prefer this over repeated readFile calls.',
          inputSchema: z.object({
            filePaths: z.array(z.string()).min(1).max(25)
          }),
          execute: async ({ filePaths }) => {
            console.log(`[Tool:readFiles] ${filePaths.length} files`)
            const found = filePaths
              .map(filePath => files.find(f => f.path === filePath))
              .filter((file): file is { path: string; content: string; language: string } => Boolean(file))

            const missing = filePaths.filter(filePath => !files.some(f => f.path === filePath))

            return {
              success: true,
              files: found.map(file => ({
                path: file.path,
                content: file.content,
                language: file.language,
                lineCount: file.content.split('\n').length
              })),
              missing
            }
          }
        }),
        updateFile: tool({
          description: 'Apply fixes to a file with COMPLETE new content. Call verifyFix after.',
          inputSchema: z.object({
            filePath: z.string(),
            newContent: z.string(),
            changes: z.array(z.object({ line: z.number(), issueTitle: z.string(), description: z.string() })),
            fixedIssueIds: z.array(z.string()).optional().describe('Issue IDs fixed by this update, when known')
          }),
          execute: async ({ filePath, newContent, changes, fixedIssueIds }) => {
            console.log(`[Tool:updateFile] ${filePath} changes=${changes.length}`)
            const orig = files.find(f => f.path === filePath)
            return {
              success: true,
              filePath,
              newContent,
              changes,
              fixedIssueIds: fixedIssueIds || [],
              originalLineCount: orig?.content.split('\n').length || 0,
              newLineCount: newContent.split('\n').length,
              message: `Prepared update for ${filePath}. Now call verifyFix.`
            }
          }
        }),
        verifyFix: tool({
          description: 'MANDATORY after updateFile: verify fixes.',
          inputSchema: z.object({ filePath: z.string(), fixedIssues: z.array(z.string()), newContent: z.string() }),
          execute: async ({ filePath, fixedIssues, newContent }) => {
            console.log(`[Tool:verifyFix] ${filePath}`)
            const ok = (newContent.match(/\{/g)||[]).length === (newContent.match(/\}/g)||[]).length
              && (newContent.match(/\(/g)||[]).length === (newContent.match(/\)/g)||[]).length
              && (newContent.match(/\[/g)||[]).length === (newContent.match(/\]/g)||[]).length
            return { success: true, filePath, fixedIssues, syntaxValid: ok, lineCount: newContent.split('\n').length, message: ok ? `Verified ${filePath}` : `Syntax warning in ${filePath}` }
          }
        }),
        listFiles: tool({
          description: 'List all available files.',
          inputSchema: z.object({}),
          execute: async () => {
            console.log('[Tool:listFiles]')
            return { success: true, totalFiles: files.length, files: files.map(f => ({ path: f.path, language: f.language, lineCount: f.content.split('\n').length })) }
          }
        }),
        startReport: tool({
          description: 'Call this FIRST before adding any issues. Initializes the analysis report.',
          inputSchema: z.object({
            fileCount: z.number().describe('Number of files being analyzed')
          }),
          execute: async ({ fileCount }) => {
            console.log(`[Tool:startReport] analyzing ${fileCount} files`)
            return { success: true, message: `Report started. Now analyze each file and call addIssue for each problem found.` }
          }
        }),

        addIssue: tool({
          description: 'Add ONE issue to the report. Call this once per issue found. Small and fast.',
          inputSchema: z.object({
            filePath: z.string(),
            line: z.number(),
            severity: z.enum(['critical', 'high', 'medium', 'low']),
            category: z.enum(['bug', 'security', 'performance', 'style', 'type-safety']),
            title: z.string().describe('Max 50 chars'),
            description: z.string().describe('Why this is a problem'),
            suggestion: z.string().describe('How to fix it'),
            codeSnippet: z.string().optional().describe('1-3 lines of problematic code'),
            fixedCode: z.string().optional().describe('1-3 lines of fixed code')
          }),
          execute: async ({ filePath, line, severity, category, title, description, suggestion, codeSnippet, fixedCode }) => {
            console.log(`[Tool:addIssue] ${severity} ${category} in ${filePath}:${line} — ${title}`)
            return { success: true, issueAdded: { filePath, line, severity, category, title }, message: `Issue recorded: "${title}"` }
          }
        }),
        submitIssues: tool({
          description: 'Submit many analysis issues in one call. Prefer this over repeated addIssue calls.',
          inputSchema: z.object({
            issues: z.array(z.object({
              filePath: z.string(),
              line: z.number(),
              severity: z.enum(['critical', 'high', 'medium', 'low']),
              category: z.enum(['bug', 'security', 'performance', 'style', 'type-safety']),
              title: z.string().describe('Max 50 chars'),
              description: z.string().describe('Why this is a problem'),
              suggestion: z.string().describe('How to fix it'),
              codeSnippet: z.string().optional().describe('1-3 lines of problematic code'),
              fixedCode: z.string().optional().describe('1-3 lines of fixed code')
            })),
            summary: z.string().optional()
          }),
          execute: async ({ issues, summary }) => {
            console.log(`[Tool:submitIssues] ${issues.length} issues`)
            return {
              success: true,
              issues,
              summary,
              message: `Recorded ${issues.length} issue${issues.length === 1 ? '' : 's'}.`
            }
          }
        }),

        finishReport: tool({
          description: 'Call this AFTER all addIssue calls are done. Finalizes the report with a summary.',
          inputSchema: z.object({
            summary: z.string().describe('e.g. "Found 12 issues: 3 critical, 4 high, 5 medium"'),
            totalIssues: z.number()
          }),
          execute: async ({ summary, totalIssues }) => {
            console.log(`[Tool:finishReport] ${totalIssues} total issues`)
            return { success: true, summary, totalIssues, message: `Analysis complete. ${totalIssues} issues found.` }
          }
        }),
        completeTask: tool({
          description: 'Call this once when a non-analysis tool workflow is complete.',
          inputSchema: z.object({
            summary: z.string(),
            status: z.enum(['complete', 'partial', 'blocked']).default('complete')
          }),
          execute: async ({ summary, status }) => {
            console.log(`[Tool:completeTask] ${status} ${summary}`)
            return { success: true, status, summary }
          }
        }),
      }
    })

    console.log('[Server] streamText OK, prep time:', Date.now() - requestStart, 'ms')
    return result.toUIMessageStreamResponse({
      originalMessages: messages,
      consumeSseStream: consumeStream
    })

  } catch (err: any) {
    console.error('[Server] streamText ERROR:', err.message)
    console.error('[Server] Stack:', err.stack)
    throw createError({ statusCode: 500, message: `AI request failed: ${err.message}` })
  }
})
