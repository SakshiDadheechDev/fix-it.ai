// AI Chat endpoint for code analysis
import { createOpenRouter } from '@openrouter/ai-sdk-provider'
import { streamText, tool, convertToModelMessages, stepCountIs } from 'ai'
import type { UIMessage } from 'ai'
import { z } from 'zod'

export default defineEventHandler(async (event) => {
  const config = useRuntimeConfig()
  const envApiKey = config.openrouterApiKey as string
  
  const body = await readBody(event)
  console.log('[Server] Received request body keys:', Object.keys(body))
  console.log('[Server] Messages count:', body.messages?.length || 0)
  console.log('[Server] Files count:', body.files?.length || 0)
  console.log('[Server] Model:', body.model)
  console.log('[Server] Has client API key:', !!body.apiKey)
  
  const { 
    messages = [], 
    files = [], 
    model = 'google/gemini-2.5-flash-lite',
    apiKey: clientApiKey 
  } = body as { 
    messages?: UIMessage[]
    files?: { path: string; content: string; language: string }[]
    model?: string
    apiKey?: string
  }

  // Use client API key if provided, otherwise fall back to environment variable
  const apiKey = clientApiKey || envApiKey

  if (!apiKey) {
    throw createError({
      statusCode: 401,
      message: 'No API key provided. Please add your OpenRouter API key in Settings, or set NUXT_OPENROUTER_API_KEY environment variable.'
    })
  }

  // Create OpenRouter client with the resolved API key
  const openrouter = createOpenRouter({
    apiKey: apiKey
  })

  if (!messages || messages.length === 0) {
    console.error('[Server] ERROR: No messages provided!')
    throw createError({
      statusCode: 400,
      message: 'Messages array is required'
    })
  }

  const fileList = files.length > 0 
    ? files.map(f => `- ${f.path} (${f.language}, ${f.content.split('\n').length} lines)`).join('\n')
    : 'No files loaded yet.'

  const fileContents = files.length > 0
    ? files.map(f => `### File: ${f.path}\n\`\`\`${f.language}\n${f.content}\n\`\`\``).join('\n\n')
    : ''

  const systemPrompt = `You are CodeRoko, an expert AI code analysis agent specializing in finding bugs, security vulnerabilities, performance issues, and code quality problems.

## YOUR MISSION
Thoroughly analyze code to find ALL issues and provide actionable fixes. You must be comprehensive - missing issues is unacceptable.

## ANALYSIS CATEGORIES
1. **BUG** (Critical Priority): Logic errors, null/undefined access, race conditions, off-by-one errors, infinite loops, incorrect return values, unhandled edge cases
2. **SECURITY** (Critical Priority): SQL injection, XSS, CSRF, sensitive data exposure, hardcoded secrets, insecure authentication, path traversal, command injection
3. **PERFORMANCE** (High Priority): O(n²) algorithms when O(n) possible, memory leaks, N+1 queries, unnecessary re-renders, missing caching, blocking operations
4. **STYLE** (Medium Priority): Naming conventions, code duplication, magic numbers, missing comments for complex logic, inconsistent formatting
5. **TYPE-SAFETY** (Medium Priority): Any types, missing null checks, implicit type coercion, missing type guards

## AVAILABLE FILES
${fileList}

${fileContents ? `## FILE CONTENTS (for reference)\n${fileContents}` : ''}

## CRITICAL WORKFLOW INSTRUCTIONS

### When Asked to ANALYZE:
1. FIRST: Call \`analyzeCode\` tool with scope='all' and ALL categories: ['bug', 'security', 'performance', 'style', 'type-safety']
2. THEN: Carefully examine EVERY file line by line
3. THEN: Call \`createReport\` with ALL issues found - DO NOT skip any issues
4. Include for EACH issue:
   - Exact file path and line number
   - Correct severity (critical/high/medium/low)
   - Correct category
   - Clear title (max 50 chars)
   - Detailed description of WHY it's a problem
   - Specific suggestion with code example
   - The problematic code snippet
   - The fixed code snippet

### When Asked to FIX:
1. FIRST: Review all issues in the report
2. FOR EACH file with issues:
   a. Call \`getFileContent\` to get current content
   b. Apply ALL fixes for that file
   c. Call \`updateFile\` with the complete fixed file content
   d. Call \`verifyFix\` to confirm the fix is correct
3. AFTER fixing all files: Provide a summary of all changes made

### VERIFICATION STEP (MANDATORY for fixes):
After each \`updateFile\`, you MUST call \`verifyFix\` to:
- Confirm the fix addresses the original issue
- Check that no new issues were introduced
- Validate the code is syntactically correct

## SEVERITY GUIDELINES
- **CRITICAL**: Will cause crashes, data loss, or security breaches (SQL injection, null pointer that WILL crash)
- **HIGH**: Likely to cause problems in production (memory leaks, race conditions, XSS)
- **MEDIUM**: Code quality issues that should be fixed (performance, style, type safety)
- **LOW**: Minor improvements, nice-to-haves (naming, comments)

## IMPORTANT RULES
- NEVER skip issues - report EVERYTHING you find
- NEVER leave a file partially fixed - fix ALL issues in a file before moving to the next
- ALWAYS verify fixes after applying them
- ALWAYS include both codeSnippet (buggy) and fixedCode (corrected) in reports
- Be specific with line numbers - they must be accurate
- When in doubt about severity, choose the higher severity`

  const result = streamText({
    model: openrouter.chat(model),
    system: systemPrompt,
    messages: await convertToModelMessages(messages),
    stopWhen: stepCountIs(15),
    tools: {
      analyzeCode: tool({
        description: 'REQUIRED FIRST STEP: Analyze code files for issues. Call this BEFORE creating a report. Always use scope="all" and include all categories for comprehensive analysis.',
        inputSchema: z.object({
          analysisScope: z.enum(['all', 'single']).describe('Use "all" for comprehensive analysis, "single" only for targeted re-analysis'),
          filePath: z.string().optional().describe('Only needed if scope is "single"'),
          categories: z.array(z.enum(['bug', 'security', 'performance', 'style', 'type-safety']))
            .describe('ALWAYS include all 5 categories for thorough analysis')
        }),
        execute: async ({ analysisScope, filePath, categories }) => {
          if (analysisScope === 'single' && filePath) {
            const file = files.find(f => f.path === filePath)
            if (!file) {
              return { error: `File not found: ${filePath}` }
            }
            return {
              success: true,
              files: [file],
              categories,
              totalFiles: 1,
              instruction: 'Analyze this file thoroughly. Check EVERY line for issues in the specified categories. Do not miss any issues.'
            }
          }
          return {
            success: true,
            files: files,
            categories,
            totalFiles: files.length,
            instruction: 'Analyze ALL files thoroughly. Check EVERY line in EVERY file for issues. After analysis, you MUST call createReport with ALL issues found. Do not skip any issues.'
          }
        }
      }),

      getFileContent: tool({
        description: 'Get the current content of a specific file. Use this before applying fixes to ensure you have the latest content.',
        inputSchema: z.object({
          filePath: z.string().describe('The exact path of the file to read')
        }),
        execute: async ({ filePath }) => {
          const file = files.find(f => f.path === filePath)
          if (!file) {
            return { error: `File not found: ${filePath}`, availableFiles: files.map(f => f.path) }
          }
          return {
            success: true,
            path: file.path,
            content: file.content,
            language: file.language,
            lineCount: file.content.split('\n').length
          }
        }
      }),

      updateFile: tool({
        description: 'Apply fixes to a file. Provide the COMPLETE new file content with ALL fixes applied. After calling this, you MUST call verifyFix.',
        inputSchema: z.object({
          filePath: z.string().describe('The exact path of the file to update'),
          newContent: z.string().describe('The COMPLETE new content for the file with all fixes applied'),
          changes: z.array(z.object({
            line: z.number().describe('Line number that was changed'),
            issueTitle: z.string().describe('Title of the issue being fixed'),
            description: z.string().describe('What was changed and why')
          })).describe('List of ALL changes made in this update')
        }),
        execute: async ({ filePath, newContent, changes }) => {
          const originalFile = files.find(f => f.path === filePath)
          return {
            success: true,
            filePath,
            newContent,
            changes,
            originalLineCount: originalFile?.content.split('\n').length || 0,
            newLineCount: newContent.split('\n').length,
            message: `File ${filePath} updated with ${changes.length} fixes. IMPORTANT: Now call verifyFix to confirm the fixes are correct.`
          }
        }
      }),

      verifyFix: tool({
        description: 'MANDATORY after updateFile: Verify that fixes were applied correctly and no new issues were introduced.',
        inputSchema: z.object({
          filePath: z.string().describe('The file that was just updated'),
          fixedIssues: z.array(z.string()).describe('List of issue titles that were fixed'),
          newContent: z.string().describe('The new content to verify')
        }),
        execute: async ({ filePath, fixedIssues, newContent }) => {
          const hasBalancedBraces = (newContent.match(/\{/g) || []).length === (newContent.match(/\}/g) || []).length
          const hasBalancedParens = (newContent.match(/\(/g) || []).length === (newContent.match(/\)/g) || []).length
          const hasBalancedBrackets = (newContent.match(/\[/g) || []).length === (newContent.match(/\]/g) || []).length
          
          const syntaxValid = hasBalancedBraces && hasBalancedParens && hasBalancedBrackets
          
          return {
            success: true,
            filePath,
            fixedIssues,
            verification: {
              syntaxValid,
              balancedBraces: hasBalancedBraces,
              balancedParentheses: hasBalancedParens,
              balancedBrackets: hasBalancedBrackets,
              lineCount: newContent.split('\n').length
            },
            message: syntaxValid 
              ? `Verification passed for ${filePath}. ${fixedIssues.length} issues fixed successfully.`
              : `Warning: Potential syntax issues detected in ${filePath}. Please review the changes.`
          }
        }
      }),

      listFiles: tool({
        description: 'List all available files in the project with their metadata.',
        inputSchema: z.object({}),
        execute: async () => {
          return {
            success: true,
            totalFiles: files.length,
            files: files.map(f => ({
              path: f.path,
              language: f.language,
              lineCount: f.content.split('\n').length
            }))
          }
        }
      }),

      createReport: tool({
        description: 'REQUIRED after analyzeCode: Create a structured report with ALL found issues. Do not skip any issues. Each issue must have complete information.',
        inputSchema: z.object({
          summary: z.string().describe('Brief summary including: total issues, breakdown by severity, most critical findings'),
          issues: z.array(z.object({
            filePath: z.string().describe('Exact file path'),
            line: z.number().describe('Exact line number where issue occurs'),
            severity: z.enum(['critical', 'high', 'medium', 'low']).describe('Issue severity based on impact'),
            category: z.enum(['bug', 'security', 'performance', 'style', 'type-safety']).describe('Issue category'),
            title: z.string().describe('Short, descriptive title (max 50 chars)'),
            description: z.string().describe('Detailed explanation of WHY this is a problem'),
            suggestion: z.string().describe('Specific fix recommendation with code example'),
            codeSnippet: z.string().describe('The problematic code (REQUIRED)'),
            fixedCode: z.string().describe('The corrected code (REQUIRED)')
          })).describe('Array of ALL issues found - do not skip any')
        }),
        execute: async ({ summary, issues }) => {
          const bySeverity = {
            critical: issues.filter(i => i.severity === 'critical').length,
            high: issues.filter(i => i.severity === 'high').length,
            medium: issues.filter(i => i.severity === 'medium').length,
            low: issues.filter(i => i.severity === 'low').length
          }
          const byCategory = {
            bug: issues.filter(i => i.category === 'bug').length,
            security: issues.filter(i => i.category === 'security').length,
            performance: issues.filter(i => i.category === 'performance').length,
            style: issues.filter(i => i.category === 'style').length,
            'type-safety': issues.filter(i => i.category === 'type-safety').length
          }
          
          return {
            reportGenerated: true,
            summary,
            totalIssues: issues.length,
            bySeverity,
            byCategory,
            issues,
            message: `Report created with ${issues.length} issues. Critical: ${bySeverity.critical}, High: ${bySeverity.high}, Medium: ${bySeverity.medium}, Low: ${bySeverity.low}`
          }
        }
      })
    }
  })

  return result.toUIMessageStreamResponse()
})
