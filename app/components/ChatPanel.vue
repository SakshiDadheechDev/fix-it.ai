<script setup lang="ts">
import { Chat } from '@ai-sdk/vue'
import { DefaultChatTransport } from 'ai'
import { storeToRefs } from 'pinia'
import { config } from '../config.js'
import type { AnalysisIssue } from '../types'

const { getAllFiles, updateFileByPath } = useFileSystem()
const analysis = useAnalysisStore()
const agent = useAgentStore()
const { settings } = useSettings()
const { isAnalyzing } = storeToRefs(analysis)
const { isRunning, activeTool, completedToolCount } = storeToRefs(agent)

const chatInput = ref('')
const messagesContainer = ref<HTMLElement | null>(null)
const messages = ref<any[]>([])
const status = ref<'submitted' | 'streaming' | 'ready' | 'error'>('ready')
const chatError = ref<Error | null>(null)
const expandedTools = ref<Set<string>>(new Set())
const expandedTexts = ref<Set<string>>(new Set())
const isNearBottom = ref(true)
const elapsedSeconds = ref(0)

let chat: Chat<any> | null = null
let syncInterval: ReturnType<typeof setInterval> | null = null
let elapsedInterval: ReturnType<typeof setInterval> | null = null

const currentModelInfo = computed(() =>
  config.ai.availableModels.find((m: any) => m.id === settings.value.selectedModel)
)

const canSubmit = computed(() => chatInput.value.trim().length > 0 && !isRunning.value)
const runStatusLabel = computed(() => {
  if (agent.runState === 'submitted') return 'Starting'
  if (agent.runState === 'streaming') return 'In progress'
  if (agent.runState === 'stopping') return 'Stopping'
  if (agent.runState === 'stopped') return 'Stopped'
  if (agent.runState === 'error') return 'Failed'
  if (agent.runState === 'completed') return 'Completed'
  return 'Ready'
})
const liveAgentText = computed(() => {
  if (!isRunning.value) return ''
  if (agent.runState === 'submitted') return 'Preparing the analysis request...'
  if (agent.runState === 'stopping') return 'Stopping the current run...'
  if (activeTool.value?.name === 'quickAnalysis') return 'Analyzing the loaded files and preparing the issue report...'
  if (activeTool.value?.name === 'readFiles') return 'Reading the next batch of files for AI analysis...'
  if (activeTool.value?.name === 'submitIssues') return 'Recording findings from the current batch...'
  if (activeTool.value?.name === 'updateFile') return 'Applying fixes for the current batch...'
  if (activeTool.value?.name === 'verifyFix') return 'Verifying the current batch of fixes...'
  if (activeTool.value) return agent.currentActivity
  return agent.currentActivity || 'Working on the request...'
})

watch(() => agent.runState, (state) => {
  if (state === 'submitted' || state === 'streaming') {
    elapsedSeconds.value = 0
    if (elapsedInterval) clearInterval(elapsedInterval)
    const startedAt = Date.now()
    elapsedInterval = setInterval(() => {
      elapsedSeconds.value = Math.floor((Date.now() - startedAt) / 1000)
    }, 1000)
  } else if (elapsedInterval) {
    clearInterval(elapsedInterval)
    elapsedInterval = null
  }
})

onMounted(() => {
  const transport = new DefaultChatTransport({
    api: '/api/chat',
    body: () => ({
      files: getAllFiles(),
      model: settings.value.selectedModel
    })
  })

  chat = new Chat({
    transport,
    onToolCall: ({ toolCall }: any) => {
      const name = normalizeToolName(toolCall)
      agent.upsertTool({
        id: toolCall.toolCallId || toolCall.id || `${name}-${Date.now()}`,
        name,
        state: 'input-available',
        input: toolCall.input || toolCall.args || {}
      })
    },
    onError: (error) => {
      chatError.value = error
      agent.failRun(error.message)
      analysis.cancelAnalysis()
    },
    onFinish: ({ isAbort, isError, finishReason }) => {
      syncChatState()
      processToolOutputs()

      if (isAbort) {
        agent.stopRun()
        analysis.cancelAnalysis()
        return
      }

      if (!isError) {
        if (analysis.isAnalyzing && analysis.currentReport?.summary === 'Analysis in progress...') {
          analysis.finalizeReport(`Agent stopped before finishReport. Finish reason: ${finishReason || 'unknown'}.`)
        }
        agent.completeRun(finishReason ? `Completed (${finishReason})` : 'Completed')
      }
    }
  })

  syncInterval = setInterval(syncChatState, 100)
})

onUnmounted(() => {
  if (syncInterval) clearInterval(syncInterval)
  if (elapsedInterval) clearInterval(elapsedInterval)
})

function syncChatState() {
  if (!chat) return

  messages.value = [...chat.messages]
  status.value = chat.status
  if (chat.status === 'submitted') agent.setStreaming('Waiting for model response...')
  if (chat.status === 'streaming') agent.setStreaming(agent.currentActivity || 'Agent is working...')

  processVisibleToolStates()
  processToolOutputs()
}

function processVisibleToolStates() {
  for (const message of messages.value) {
    for (const part of message.parts || []) {
      if (!isToolPart(part)) continue

      const name = normalizeToolName(part)
      agent.upsertTool({
        id: part.toolCallId || `${name}-${agent.tools.length}`,
        name,
        state: part.state || 'input-available',
        input: part.input,
        output: part.output,
        errorText: part.errorText
      })
    }
  }
}

function processToolOutputs() {
  for (const message of messages.value) {
    for (const part of message.parts || []) {
      if (!isToolPart(part)) continue
      const toolCallId = part.toolCallId
      if (!toolCallId || agent.hasProcessed(toolCallId) || part.state !== 'output-available') continue

      const name = normalizeToolName(part)
      const result = part.output

      if (name === 'quickAnalysis' && Array.isArray(result?.issues)) {
        analysis.initReport()
        for (const issue of result.issues) {
          analysis.addIssueToReport({
            id: stableIssueId(toolCallId, issue),
            filePath: issue.filePath,
            line: issue.line,
            severity: issue.severity,
            category: issue.category,
            title: issue.title,
            description: issue.description || '',
            suggestion: issue.suggestion || '',
            codeSnippet: issue.codeSnippet,
            fixedCode: issue.fixedCode,
            isFixed: false
          } satisfies AnalysisIssue)
        }
        analysis.finalizeReport(result.summary || `Found ${result.issues.length} issue${result.issues.length === 1 ? '' : 's'}.`)
        agent.completeRun(result.summary || 'Quick analysis complete')
      }

      if (name === 'startReport') {
        analysis.initReport()
      }

      if (name === 'addIssue' && result?.issueAdded) {
        const issue = result.issueAdded
        analysis.addIssueToReport({
          id: stableIssueId(toolCallId, issue),
          filePath: issue.filePath,
          line: issue.line,
          severity: issue.severity,
          category: issue.category,
          title: issue.title,
          description: part.input?.description || '',
          suggestion: part.input?.suggestion || '',
          codeSnippet: part.input?.codeSnippet,
          fixedCode: part.input?.fixedCode,
          isFixed: false
        } satisfies AnalysisIssue)
      }

      if (name === 'submitIssues' && Array.isArray(result?.issues)) {
        for (const issue of result.issues) {
          analysis.addIssueToReport({
            id: stableIssueId(toolCallId, issue),
            filePath: issue.filePath,
            line: issue.line,
            severity: issue.severity,
            category: issue.category,
            title: issue.title,
            description: issue.description || '',
            suggestion: issue.suggestion || '',
            codeSnippet: issue.codeSnippet,
            fixedCode: issue.fixedCode,
            isFixed: false
          } satisfies AnalysisIssue)
        }
      }

      if (name === 'finishReport') {
        analysis.finalizeReport(result?.summary || part.input?.summary || 'Analysis complete')
      }

      if (name === 'updateFile' && result?.success && result.filePath && result.newContent) {
        updateFileByPath(result.filePath, result.newContent)
        const fixedIssueIds = Array.isArray(result.fixedIssueIds) ? result.fixedIssueIds : []
        let fixedCount = 0
        if (fixedIssueIds.length > 0) {
          fixedCount = analysis.markIssuesFixed(fixedIssueIds)
        }

        if (fixedCount === 0) {
          analysis.markIssuesFixedForFile(result.filePath)
        }
      }

      if (name === 'completeTask') {
        agent.completeRun(result?.summary || part.input?.summary || 'Workflow complete')
      }

      agent.markProcessed(toolCallId)
    }
  }
}

function stableIssueId(toolCallId: string, issue: any) {
  return `${issue.filePath}:${issue.line}:${toolCallId}`
}

function sendMessage() {
  if (!chat || !canSubmit.value) return

  const text = chatInput.value.trim()
  chatInput.value = ''
  agent.startRun('Sending request...')

  if (isAnalysisPrompt(text)) {
    analysis.startAnalysis()
  }

  chat.sendMessage({ text })
}

function analyzeAll() {
  if (!chat || isRunning.value) return
  analysis.startAnalysis()
  agent.startRun('Starting batched AI analysis...')
  chat.sendMessage(
    {
      text: 'Analyze all files.'
    },
    {
      body: {
        mode: 'batch-analysis',
        batchSize: 3,
        instruction: 'Analyze all files using AI only. Use listFiles once, startReport once, then readFiles in batches of exactly 3 files at a time except the final smaller batch. After each batch, call submitIssues with the confirmed issues from that batch. Call finishReport once after all batches are complete. Keep text short between tools.'
      }
    }
  )
}

function fixAllIssues() {
  if (!chat || isRunning.value) return
  agent.startRun('Starting batched AI fix workflow...')
  chat.sendMessage(
    {
      text: 'Fix reported issues.'
    },
    {
      body: {
        mode: 'batch-fix',
        batchSize: 3,
        instruction: 'Fix reported issues using AI only. Work in batches of 3 files at a time. Use listFiles once if needed, then readFiles with exactly 3 file paths per batch except the final smaller batch. For each file that needs changes, call updateFile with the complete fixed content. Only include fixedIssueIds when exact issue ids are visible in the conversation; otherwise leave fixedIssueIds empty and the UI will mark fixed issues by file. After each updateFile, call verifyFix. After all batches are complete, call completeTask. Keep text short between tools.'
      }
    }
  )
}

async function stopAgent() {
  if (!chat || !isRunning.value) return
  agent.requestStop()
  await chat.stop()
}

function clearChat() {
  if (chat) chat.messages = []
  messages.value = []
  chatError.value = null
  agent.clearRun()
}

function isAnalysisPrompt(text: string) {
  const value = text.toLowerCase()
  return value.includes('analyze') || value.includes('scan') || value.includes('review')
}

function checkScrollPosition() {
  if (!messagesContainer.value) return
  const { scrollTop, scrollHeight, clientHeight } = messagesContainer.value
  isNearBottom.value = scrollHeight - scrollTop - clientHeight < 100
}

watch(messages, () => {
  nextTick(() => {
    if (messagesContainer.value && isNearBottom.value) {
      messagesContainer.value.scrollTop = messagesContainer.value.scrollHeight
    }
  })
}, { deep: true })

function getMessageText(message: any): string {
  if (Array.isArray(message.parts)) {
    return message.parts
      .filter((part: any) => part.type === 'text')
      .map((part: any) => part.text)
      .join('')
  }
  return typeof message.content === 'string' ? message.content : ''
}

function isToolPart(part: any): boolean {
  return part?.type === 'dynamic-tool' || part?.type?.startsWith('tool-')
}

function normalizeToolName(part: any): string {
  if (part.toolName) return part.toolName
  if (part.name) return part.name
  if (part.type?.startsWith('tool-')) return part.type.replace('tool-', '')
  return 'unknownTool'
}

function toolDisplayName(name: string) {
  const labels: Record<string, string> = {
    quickAnalysis: 'Quick analysis',
    startReport: 'Start report',
    addIssue: 'Issue found',
    submitIssues: 'Submit issues',
    finishReport: 'Finish report',
    listFiles: 'List files',
    readFile: 'Read file',
    readFiles: 'Read files',
    getFileContent: 'Read file',
    updateFile: 'Prepare fix',
    verifyFix: 'Verify fix',
    completeTask: 'Complete task'
  }
  return labels[name] || name
}

function toolIcon(name: string) {
  const icons: Record<string, string> = {
    quickAnalysis: 'i-heroicons-bolt',
    startReport: 'i-heroicons-clipboard-document-list',
    addIssue: 'i-heroicons-magnifying-glass-circle',
    submitIssues: 'i-heroicons-clipboard-document-check',
    finishReport: 'i-heroicons-document-check',
    listFiles: 'i-heroicons-folder-open',
    readFile: 'i-heroicons-document-text',
    readFiles: 'i-heroicons-document-duplicate',
    getFileContent: 'i-heroicons-document-text',
    updateFile: 'i-heroicons-pencil-square',
    verifyFix: 'i-heroicons-check-badge',
    completeTask: 'i-heroicons-flag'
  }
  return icons[name] || 'i-heroicons-wrench-screwdriver'
}

function toolStateLabel(state: string) {
  if (state === 'input-streaming') return 'Preparing'
  if (state === 'input-available') return 'Running'
  if (state === 'output-available') return 'Done'
  if (state === 'output-error') return 'Failed'
  return 'Pending'
}

function toolStateIcon(state: string) {
  if (state === 'output-available') return 'i-heroicons-check-circle'
  if (state === 'output-error') return 'i-heroicons-x-circle'
  if (state === 'input-streaming' || state === 'input-available') return 'i-heroicons-arrow-path'
  return 'i-heroicons-clock'
}

function isToolRunning(state: string) {
  return state === 'input-streaming' || state === 'input-available'
}

function toggleToolExpand(toolCallId: string) {
  const next = new Set(expandedTools.value)
  next.has(toolCallId) ? next.delete(toolCallId) : next.add(toolCallId)
  expandedTools.value = next
}

function isToolExpanded(toolCallId: string) {
  return expandedTools.value.has(toolCallId)
}

function toggleTextExpand(textId: string) {
  const next = new Set(expandedTexts.value)
  next.has(textId) ? next.delete(textId) : next.add(textId)
  expandedTexts.value = next
}

function isTextExpanded(textId: string) {
  return expandedTexts.value.has(textId)
}

function isLongText(text: string) {
  return text.length > 180 || text.split('\n').length > 4
}

function textPreview(text: string) {
  const firstLine = text.split('\n').find(line => line.trim()) || ''
  return firstLine.length > 96 ? `${firstLine.slice(0, 96)}...` : firstLine
}

function formatJson(value: any) {
  try {
    return JSON.stringify(value, null, 2)
  } catch {
    return String(value)
  }
}
</script>

<template>
  <div class="h-full flex flex-col bg-zinc-900">
    <div class="flex-shrink-0 p-3 border-b border-zinc-800 space-y-3">
      <div class="flex items-center justify-between">
        <span class="text-xs text-zinc-500">Model</span>
        <span class="text-xs text-zinc-400">{{ currentModelInfo?.name || settings.selectedModel }}</span>
      </div>

      <div class="flex gap-2">
        <UButton
          icon="i-heroicons-magnifying-glass"
          size="sm"
          color="primary"
          :disabled="isRunning || isAnalyzing"
          class="flex-1"
          @click="analyzeAll"
        >
          Analyze All
        </UButton>
        <UButton
          icon="i-heroicons-wrench"
          size="sm"
          color="primary"
          variant="soft"
          :disabled="isRunning"
          class="flex-1"
          @click="fixAllIssues"
        >
          Fix All
        </UButton>
      </div>

      <div class="rounded-lg border border-zinc-800 bg-zinc-950/60 px-3 py-2">
        <div class="flex items-center gap-2">
          <UIcon
            :name="isRunning ? 'i-heroicons-arrow-path' : 'i-heroicons-signal'"
            class="w-4 h-4 text-zinc-400"
            :class="isRunning ? 'animate-spin' : ''"
          />
          <div class="min-w-0 flex-1">
            <div class="flex items-center justify-between gap-3">
              <span class="text-sm font-medium text-zinc-200">{{ runStatusLabel }}</span>
              <span v-if="elapsedSeconds && isRunning" class="text-xs tabular-nums text-zinc-500">{{ elapsedSeconds }}s</span>
            </div>
            <p class="text-xs text-zinc-500 truncate">{{ agent.currentActivity }}</p>
          </div>
        </div>
        <div v-if="activeTool" class="mt-2 flex items-center gap-2 text-xs text-zinc-500">
          <UIcon :name="toolIcon(activeTool.name)" class="w-3.5 h-3.5" />
          <span class="truncate">{{ toolDisplayName(activeTool.name) }}</span>
        </div>
      </div>
    </div>

    <div
      ref="messagesContainer"
      class="flex-1 overflow-y-auto p-4 space-y-4"
      @scroll="checkScrollPosition"
    >
      <div v-if="messages.length === 0" class="text-center py-12">
        <UIcon name="i-heroicons-code-bracket-square" class="w-14 h-14 mx-auto mb-4 text-zinc-700" />
        <p class="text-base text-zinc-300 mb-2">Professional code analysis agent</p>
        <p class="text-sm text-zinc-500">The agent reads files with tools, records issues live, and verifies fix workflows.</p>
      </div>

      <template v-for="(message, index) in messages" :key="message.id || index">
        <div v-if="message.role === 'user'" class="flex justify-end">
          <div class="max-w-[90%] bg-zinc-700 text-white rounded-lg rounded-tr-sm overflow-hidden">
            <p v-if="!isLongText(getMessageText(message))" class="px-3 py-2 text-sm">
              {{ getMessageText(message) }}
            </p>
            <template v-else>
              <button class="w-full px-3 py-2 flex items-center gap-2 hover:bg-zinc-600 text-left" @click="toggleTextExpand(`user-${index}`)">
                <span class="text-xs truncate flex-1">{{ textPreview(getMessageText(message)) }}</span>
                <UIcon name="i-heroicons-chevron-down" class="w-3 h-3" :class="isTextExpanded(`user-${index}`) ? 'rotate-180' : ''" />
              </button>
              <p v-if="isTextExpanded(`user-${index}`)" class="px-3 py-2 text-sm border-t border-zinc-600/40">
                {{ getMessageText(message) }}
              </p>
            </template>
          </div>
        </div>

        <div v-else-if="message.role === 'assistant'" class="space-y-3">
          <template v-for="(part, partIndex) in (message.parts || [])" :key="`${message.id || index}-${partIndex}`">
            <div v-if="part.type === 'text' && part.text" class="bg-zinc-800 rounded-lg rounded-tl-sm overflow-hidden">
              <div v-if="!isLongText(part.text)" class="px-3 py-2">
                <MarkdownContent :content="part.text" class="text-sm" />
              </div>
              <template v-else>
                <button class="w-full px-3 py-2 flex items-center gap-2 hover:bg-zinc-700/40 text-left" @click="toggleTextExpand(`${index}-${partIndex}`)">
                  <UIcon name="i-heroicons-chat-bubble-left" class="w-3.5 h-3.5 text-zinc-500" />
                  <span class="text-xs text-zinc-400 truncate flex-1">{{ textPreview(part.text) }}</span>
                  <UIcon name="i-heroicons-chevron-down" class="w-3 h-3 text-zinc-500" :class="isTextExpanded(`${index}-${partIndex}`) ? 'rotate-180' : ''" />
                </button>
                <div v-if="isTextExpanded(`${index}-${partIndex}`)" class="px-3 py-2 border-t border-zinc-700/40">
                  <MarkdownContent :content="part.text" class="text-sm" />
                </div>
              </template>
            </div>

            <div v-else-if="part.type === 'step-start' && partIndex > 0" class="border-t border-zinc-800" />

            <div
              v-else-if="isToolPart(part)"
              class="rounded-lg overflow-hidden border"
              :class="isToolRunning(part.state) ? 'bg-zinc-800/60 border-zinc-600' : 'bg-zinc-800/30 border-zinc-700/40'"
            >
              <button class="w-full px-3 py-2 flex items-center gap-2 hover:bg-zinc-800/70 text-left" @click="toggleToolExpand(part.toolCallId || `${index}-${partIndex}`)">
                <UIcon
                  :name="toolStateIcon(part.state)"
                  class="w-4 h-4 text-zinc-400"
                  :class="isToolRunning(part.state) ? 'animate-spin' : ''"
                />
                <UIcon :name="toolIcon(normalizeToolName(part))" class="w-4 h-4 text-zinc-500" />
                <span class="text-sm flex-1 min-w-0">
                  <span class="text-zinc-200 font-medium">{{ toolDisplayName(normalizeToolName(part)) }}</span>
                  <span class="text-zinc-500 ml-2">{{ toolStateLabel(part.state) }}</span>
                </span>
                <UIcon name="i-heroicons-chevron-down" class="w-3 h-3 text-zinc-500" :class="isToolExpanded(part.toolCallId || `${index}-${partIndex}`) ? 'rotate-180' : ''" />
              </button>

              <div v-if="isToolExpanded(part.toolCallId || `${index}-${partIndex}`)" class="border-t border-zinc-700/40">
                <div v-if="part.input" class="p-2">
                  <div class="text-xs font-medium text-zinc-500 mb-1">Input</div>
                  <pre class="text-xs text-zinc-400 bg-zinc-950/80 p-2 rounded overflow-auto max-h-36">{{ formatJson(part.input) }}</pre>
                </div>
                <div v-if="part.state === 'output-available' && part.output" class="p-2 border-t border-zinc-700/30">
                  <div class="text-xs font-medium text-zinc-500 mb-1">Output</div>
                  <pre class="text-xs text-zinc-400 bg-zinc-950/80 p-2 rounded overflow-auto max-h-44">{{ formatJson(part.output) }}</pre>
                </div>
                <div v-if="part.state === 'output-error'" class="p-2 bg-red-950/30">
                  <p class="text-xs text-red-300">{{ part.errorText || 'Tool failed' }}</p>
                </div>
              </div>
            </div>
          </template>
        </div>
      </template>

      <div v-if="liveAgentText" class="bg-zinc-800/70 rounded-lg rounded-tl-sm border border-zinc-700/50 px-3 py-2">
        <div class="flex items-start gap-2">
          <UIcon name="i-heroicons-sparkles" class="mt-0.5 h-4 w-4 flex-shrink-0 text-zinc-400 animate-pulse" />
          <div class="min-w-0 flex-1">
            <p class="text-sm text-zinc-300 leading-relaxed">
              {{ liveAgentText }}
              <span class="inline-flex w-5 align-middle">
                <span class="animate-pulse">.</span><span class="animate-pulse [animation-delay:120ms]">.</span><span class="animate-pulse [animation-delay:240ms]">.</span>
              </span>
            </p>
            <p v-if="elapsedSeconds" class="mt-1 text-xs text-zinc-600">{{ elapsedSeconds }}s elapsed</p>
          </div>
        </div>
      </div>

      <div v-if="agent.tools.length > 0" class="border-t border-zinc-800 pt-3">
        <div class="flex items-center justify-between mb-2">
          <span class="text-xs font-medium uppercase tracking-wide text-zinc-500">Agent steps</span>
          <span class="text-xs text-zinc-600">{{ completedToolCount }}/{{ agent.tools.length }} complete</span>
        </div>
        <div class="space-y-1.5">
          <div v-for="tool in agent.tools" :key="tool.id" class="flex items-center gap-2 rounded-md bg-zinc-950/50 px-2 py-1.5">
            <UIcon :name="toolStateIcon(tool.state)" class="w-3.5 h-3.5 text-zinc-500" :class="isToolRunning(tool.state) ? 'animate-spin' : ''" />
            <span class="text-xs text-zinc-300 truncate flex-1">{{ toolDisplayName(tool.name) }}</span>
            <span class="text-xs text-zinc-600">{{ toolStateLabel(tool.state) }}</span>
          </div>
        </div>
      </div>

      <div v-if="chatError || agent.lastError" class="p-3 bg-red-950/40 border border-red-900 rounded-lg">
        <p class="text-sm font-medium text-red-300">Agent error</p>
        <p class="text-sm text-red-400 mt-1">{{ chatError?.message || agent.lastError }}</p>
      </div>
    </div>

    <div class="flex-shrink-0 border-t border-zinc-800 bg-zinc-900 p-3">
      <div class="space-y-2">
        <div class="flex min-h-6 items-center justify-between gap-3">
          <span
            class="inline-flex min-w-0 items-center gap-1.5 rounded-md border px-2 py-1 text-xs font-medium"
            :class="[
              agent.runState === 'error'
                ? 'border-red-900/60 bg-red-950/35 text-red-300'
                : agent.runState === 'stopped'
                  ? 'border-amber-900/60 bg-amber-950/30 text-amber-300'
                  : isRunning
                    ? 'border-emerald-900/50 bg-emerald-950/25 text-emerald-300'
                    : 'border-zinc-800 bg-zinc-900/80 text-zinc-400'
            ]"
          >
            <span
              class="h-1.5 w-1.5 flex-shrink-0 rounded-full"
              :class="[
                agent.runState === 'error'
                  ? 'bg-red-400'
                  : agent.runState === 'stopped'
                    ? 'bg-amber-400'
                    : isRunning
                      ? 'bg-emerald-400'
                      : 'bg-zinc-500'
              ]"
            />
            <span class="truncate">{{ runStatusLabel }}</span>
          </span>

          <UButton
            v-if="messages.length > 0"
            icon="i-heroicons-trash"
            size="xs"
            color="neutral"
            variant="ghost"
            class="h-7 px-2 text-zinc-500 hover:text-zinc-200"
            :disabled="isRunning"
            @click="clearChat"
          >
          Clear
          </UButton>
        </div>

        <form class="flex items-center gap-2" @submit.prevent="sendMessage">
          <div class="flex h-11 min-w-0 flex-1 items-center rounded-[10px] border border-zinc-700/70 bg-zinc-950 transition-colors focus-within:border-zinc-500 focus-within:ring-1 focus-within:ring-zinc-700">
            <input
              v-model="chatInput"
              type="text"
              placeholder="Ask about code issues..."
              class="h-full min-w-0 flex-1 rounded-[10px] bg-transparent px-3.5 text-sm text-zinc-200 placeholder:text-zinc-500 focus:outline-none disabled:cursor-not-allowed disabled:opacity-60"
              :disabled="isRunning"
            />
          </div>
          <UButton
            v-if="isRunning"
            icon="i-heroicons-stop"
            type="button"
            color="error"
            variant="ghost"
            size="md"
            aria-label="Stop agent"
            title="Stop agent"
            class="inline-flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-[10px] border border-red-900/55 bg-red-950/25 p-0 text-red-300 hover:bg-red-950/45 hover:text-red-200 [&>span]:mx-auto [&_span]:items-center [&_span]:justify-center"
            @click="stopAgent"
          />
          <UButton
            v-else
            icon="i-heroicons-paper-airplane"
            type="submit"
            color="neutral"
            variant="ghost"
            size="md"
            :disabled="!canSubmit"
            aria-label="Send message"
            title="Send message"
            class="inline-flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-[10px] border p-0 transition-colors [&>span]:mx-auto [&_span]:items-center [&_span]:justify-center"
            :class="canSubmit
              ? 'border-emerald-900/60 bg-emerald-600 text-zinc-950 hover:bg-emerald-500'
              : 'border-zinc-800 bg-zinc-950 text-zinc-600 opacity-100'"
          />
        </form>
      </div>
    </div>
  </div>
</template>
