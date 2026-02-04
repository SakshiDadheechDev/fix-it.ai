<script setup lang="ts">
import { Chat } from '@ai-sdk/vue'
import { DefaultChatTransport } from 'ai'
import { config } from '../config.js'

const { getAllFiles, updateFileByPath } = useFileSystem()
const { isAnalyzing, startAnalysis, completeAnalysis, markIssueFixed } = useAnalysis()
const { settings, getApiKey, openSettings, hasUserApiKey } = useSettings()

const chatInput = ref('')
const messagesContainer = ref<HTMLElement | null>(null)

// Model selection now uses settings
const showModelSelector = ref(false)

// Get current model info for display
const currentModelInfo = computed(() => 
  config.ai.availableModels.find((m: any) => m.id === settings.value.selectedModel)
)

// Initialize chat - must be done client-side only
let chat: Chat<any> | null = null

// Use regular ref for proper template reactivity
const messages = ref<any[]>([])
const status = ref<string>('ready')
const chatError = ref<Error | null>(null)
const expandedTools = ref<Set<string>>(new Set())
const expandedTexts = ref<Set<string>>(new Set())

onMounted(() => {
  // Create transport with API endpoint and body
  const transport = new DefaultChatTransport({
    api: '/api/chat',
    body: () => {
      const files = getAllFiles()
      const model = settings.value.selectedModel
      const apiKey = getApiKey()
      console.log('[ChatPanel] Preparing body:', { 
        filesCount: files.length, 
        model,
        hasApiKey: !!apiKey
      })
      return { files, model, apiKey }
    }
  })

  chat = new Chat({
    transport,
    maxSteps: 15, // Allow multiple tool call round trips (increased for verification)
    onToolCall: async (params: any) => {
      console.log('[ChatPanel] onToolCall triggered:', params)
      
      const toolCall = params.toolCall || params
      const toolName = toolCall.toolName || toolCall.name || ''
      const args = toolCall.input || toolCall.args || toolCall.arguments || {}
      
      console.log('[ChatPanel] Parsed tool call:', { toolName, args })
      
      // Handle updateFile - apply changes and mark issues as fixed
      if (toolName === 'updateFile') {
        if (args.filePath && args.newContent) {
          console.log('[ChatPanel] Updating file:', args.filePath)
          updateFileByPath(args.filePath, args.newContent)
          
          // Mark all issues for this file as fixed
          const { currentReport } = useAnalysis()
          if (currentReport.value) {
            const issuesForFile = currentReport.value.issues.filter(
              (issue: any) => issue.filePath === args.filePath && !issue.isFixed
            )
            issuesForFile.forEach((issue: any) => {
              console.log('[ChatPanel] Marking issue as fixed:', issue.id)
              markIssueFixed(issue.id)
            })
          }
        }
      }
      
      // Handle createReport - populate the Report tab
      if (toolName === 'createReport') {
        if (args.issues && Array.isArray(args.issues)) {
          console.log('[ChatPanel] Creating report with', args.issues.length, 'issues')
          completeAnalysis(args.issues.map((issue: any, idx: number) => ({
            id: `issue-${idx}`,
            ...issue
          })), args.summary || 'Analysis complete')
        }
      }
    },
    onError: (error) => {
      console.error('[ChatPanel] Chat error:', error)
      chatError.value = error
    },
    onFinish: (message) => {
      console.log('[ChatPanel] Stream finished:', message)
      // Scan for any tool results we might have missed
      scanMessagesForToolResults()
    }
  })
  
  // Poll for state updates (Chat class doesn't have reactive state)
  let lastUpdateHash = ''
  const updateState = () => {
    if (chat) {
      const newMessages = chat.messages
      const newStatus = chat.status
      
      // Create a hash of the current state to detect ANY changes (including streaming text)
      const lastMessage = newMessages[newMessages.length - 1]
      const lastMessageText = lastMessage?.parts?.find((p: any) => p.type === 'text')?.text || ''
      const currentHash = `${newMessages.length}-${newStatus}-${lastMessageText.length}`
      
      // Update when anything changes
      if (currentHash !== lastUpdateHash) {
        lastUpdateHash = currentHash
        
        // Update reactive state - create new array to trigger reactivity
        messages.value = JSON.parse(JSON.stringify(newMessages)) // Deep clone for reactivity
        status.value = newStatus
        
        // Scan for tool results that need processing
        scanMessagesForToolResults()
      }
    }
  }
  
  // Update state frequently for smooth streaming (every 50ms)
  const interval = setInterval(updateState, 50)
  onUnmounted(() => clearInterval(interval))
})

// Track which tool calls we've already processed
const processedToolCalls = ref<Set<string>>(new Set())

// Scan all messages for tool results and update analysis
function scanMessagesForToolResults() {
  for (const message of messages.value) {
    if (message.parts && Array.isArray(message.parts)) {
      for (const part of message.parts) {
        // Skip if not a tool part or already processed
        if (!isToolPart(part)) continue
        const toolCallId = part.toolCallId
        if (!toolCallId || processedToolCalls.value.has(toolCallId)) continue
        
        // Only process completed tools
        if (part.state !== 'output-available') continue
        
        const toolName = getToolName(part)
        
        // Handle createReport tool
        if (toolName === 'createReport' && part.output) {
          const result = part.output
          if (result?.issues && Array.isArray(result.issues)) {
            console.log('[ChatPanel] Found createReport result:', result.issues.length, 'issues')
            processedToolCalls.value.add(toolCallId)
            completeAnalysis(
              result.issues.map((issue: any, idx: number) => ({
                id: `issue-${idx}`,
                ...issue
              })),
              result.summary || 'Analysis complete'
            )
          }
        }
        
        // Handle updateFile tool - mark issues as fixed
        if (toolName === 'updateFile' && part.output) {
          const result = part.output
          if (result?.success && result?.filePath) {
            console.log('[ChatPanel] Found updateFile result for:', result.filePath)
            processedToolCalls.value.add(toolCallId)
            
            // Update the file content
            if (result.newContent) {
              updateFileByPath(result.filePath, result.newContent)
            }
            
            // Mark all issues for this file as fixed
            const { currentReport } = useAnalysis()
            if (currentReport.value) {
              const issuesForFile = currentReport.value.issues.filter(
                (issue: any) => issue.filePath === result.filePath && !issue.isFixed
              )
              issuesForFile.forEach((issue: any) => {
                console.log('[ChatPanel] Marking issue as fixed:', issue.id)
                markIssueFixed(issue.id)
              })
            }
          }
        }
      }
    }
  }
}

// Computed states
const isLoading = computed(() => status.value === 'streaming' || status.value === 'submitted')

// Track if user is near bottom of scroll
const isNearBottom = ref(true)

function checkScrollPosition() {
  if (messagesContainer.value) {
    const { scrollTop, scrollHeight, clientHeight } = messagesContainer.value
    isNearBottom.value = scrollHeight - scrollTop - clientHeight < 100
  }
}

// Only auto-scroll if user is near the bottom
watch(messages, () => {
  nextTick(() => {
    if (messagesContainer.value && isNearBottom.value) {
      messagesContainer.value.scrollTop = messagesContainer.value.scrollHeight
    }
  })
}, { deep: true })

// Also scroll to bottom when loading starts
watch(isLoading, (loading) => {
  if (loading) {
    nextTick(() => {
      if (messagesContainer.value) {
        messagesContainer.value.scrollTop = messagesContainer.value.scrollHeight
        isNearBottom.value = true
      }
    })
  }
})

// Send message
function sendMessage() {
  if (!chatInput.value.trim() || !chat) return
  
  const message = chatInput.value.trim()
  chatInput.value = ''
  
  if (message.toLowerCase().includes('analyze') || message.toLowerCase().includes('scan')) {
    startAnalysis()
  }
  
  chat.sendMessage({ text: message })
}

// Quick actions
function analyzeAll() {
  if (!chat) {
    console.error('[ChatPanel] Chat not initialized!')
    return
  }
  console.log('[ChatPanel] analyzeAll clicked, current messages:', messages.value.length)
  startAnalysis()
  chat.sendMessage({ 
    text: 'Please analyze all files in the project for bugs, security issues, performance problems, code style issues, and type safety concerns. Use the analyzeCode tool first, then create a detailed report using the createReport tool with all issues found.' 
  })
  console.log('[ChatPanel] sendMessage called')
}

function fixAllIssues() {
  if (!chat) return
  chat.sendMessage({ 
    text: 'Please fix all the issues you found in the analysis. Use the updateFile tool to apply fixes to each file and explain what you changed.' 
  })
}

// Clear chat
function clearChat() {
  if (chat) {
    chat.messages = []
    messages.value = []
  }
  chatError.value = null
}

// Extract text content from message (from parts array)
function getMessageText(message: any): string {
  if (Array.isArray(message.parts)) {
    return message.parts
      .filter((part: any) => part.type === 'text')
      .map((part: any) => part.text)
      .join('')
  }
  // Fallback to content if available
  if (typeof message.content === 'string') {
    return message.content
  }
  return ''
}

// Check if a part is a tool part (starts with 'tool-' or is 'dynamic-tool')
function isToolPart(part: any): boolean {
  return part.type?.startsWith('tool-') || part.type === 'dynamic-tool'
}

// Get tool name from part
function getToolName(part: any): string {
  if (part.type === 'dynamic-tool') {
    return part.toolName || 'Unknown Tool'
  }
  // Extract tool name from 'tool-toolName' format
  if (part.type?.startsWith('tool-')) {
    return part.type.replace('tool-', '')
  }
  return 'Unknown Tool'
}

// Get tool state color
function getToolStateColor(state: string): string {
  switch (state) {
    case 'output-available': return 'text-emerald-400'
    case 'output-error': return 'text-red-400'
    case 'input-streaming': 
    case 'input-available': return 'text-blue-400'
    default: return 'text-zinc-400'
  }
}

// Get tool state icon
function getToolStateIcon(state: string): string {
  switch (state) {
    case 'output-available': return 'i-heroicons-check-circle'
    case 'output-error': return 'i-heroicons-x-circle'
    case 'input-streaming': return 'i-heroicons-arrow-path'
    case 'input-available': return 'i-heroicons-cog-6-tooth'
    default: return 'i-heroicons-arrow-path'
  }
}

// Get tool state label
function getToolStateLabel(state: string): string {
  switch (state) {
    case 'output-available': return 'Complete'
    case 'output-error': return 'Error'
    case 'input-streaming': return 'Streaming...'
    case 'input-available': return 'Running...'
    default: return 'Processing...'
  }
}

// Check if tool is still running
function isToolRunning(state: string): boolean {
  return state === 'input-streaming' || state === 'input-available'
}

// Toggle tool expansion
function toggleToolExpand(toolCallId: string) {
  if (expandedTools.value.has(toolCallId)) {
    expandedTools.value.delete(toolCallId)
  } else {
    expandedTools.value.add(toolCallId)
  }
  // Trigger reactivity
  expandedTools.value = new Set(expandedTools.value)
}

// Check if tool is expanded
function isToolExpanded(toolCallId: string): boolean {
  return expandedTools.value.has(toolCallId)
}

// Toggle text expansion
function toggleTextExpand(textId: string) {
  if (expandedTexts.value.has(textId)) {
    expandedTexts.value.delete(textId)
  } else {
    expandedTexts.value.add(textId)
  }
  expandedTexts.value = new Set(expandedTexts.value)
}

// Check if text is expanded
function isTextExpanded(textId: string): boolean {
  return expandedTexts.value.has(textId)
}

// Check if text is long (needs collapse)
function isLongText(text: string): boolean {
  return text.length > 150 || text.split('\n').length > 3
}

// Get preview text (first line or truncated)
function getTextPreview(text: string): string {
  const firstLine = text.split('\n')[0]
  if (firstLine.length > 80) {
    return firstLine.substring(0, 80) + '...'
  }
  return firstLine + (text.split('\n').length > 1 ? '...' : '')
}

// Check if tool invocation is complete (has result) - kept for backwards compatibility
function isToolComplete(toolInvocation: any): boolean {
  return 'result' in toolInvocation
}

// Get tool icon
function getToolIcon(toolName: string): string {
  const icons: Record<string, string> = {
    'analyzeCode': 'i-heroicons-magnifying-glass',
    'getFileContent': 'i-heroicons-document-text',
    'updateFile': 'i-heroicons-pencil-square',
    'listFiles': 'i-heroicons-folder-open',
    'createReport': 'i-heroicons-document-chart-bar',
    'verifyFix': 'i-heroicons-check-badge'
  }
  return icons[toolName] || 'i-heroicons-wrench-screwdriver'
}

// Format tool result for display
function formatToolResult(result: any): string {
  if (!result) return 'No result'
  try {
    return JSON.stringify(result, null, 2)
  } catch {
    return String(result)
  }
}
</script>

<template>
  <div class="h-full flex flex-col bg-zinc-900">
    <!-- Quick Actions & Model -->
    <div class="flex-shrink-0 p-3 border-b border-zinc-800 space-y-3">
      <!-- Model Selector Toggle -->
      <div class="flex items-center justify-between">
        <span class="text-xs text-zinc-500">Model</span>
        <button
          @click="showModelSelector = !showModelSelector"
          class="flex items-center gap-1 text-xs text-zinc-400 hover:text-zinc-200 transition-colors"
        >
          <span class="truncate max-w-40">{{ currentModelInfo?.name || 'Select Model' }}</span>
          <UIcon 
            name="i-heroicons-chevron-down" 
            class="w-3 h-3 transition-transform"
            :class="showModelSelector ? 'rotate-180' : ''"
          />
        </button>
      </div>

      <!-- Model Selector Dropdown -->
      <div v-if="showModelSelector" class="p-2 bg-zinc-950 rounded-lg border border-zinc-800">
        <select
          v-model="settings.selectedModel"
          class="w-full bg-zinc-900 text-zinc-200 text-sm rounded px-2 py-1.5 border border-zinc-700 focus:border-emerald-500 focus:outline-none"
        >
          <option
            v-for="model in config.ai.availableModels"
            :key="model.id"
            :value="model.id"
          >
            {{ model.name }} {{ model.free ? '(Free)' : '' }}
          </option>
        </select>
        <div v-if="currentModelInfo" class="mt-2 text-xs text-zinc-500">
          <div class="flex items-center gap-1">
            <UIcon name="i-heroicons-building-library" class="w-3 h-3" />
            <span>{{ currentModelInfo.provider }}</span>
          </div>
        </div>
      </div>

      <!-- Quick Actions -->
      <div class="flex gap-2">
        <UButton
          icon="i-heroicons-magnifying-glass"
          size="sm"
          color="primary"
          @click="analyzeAll"
          :disabled="isLoading || isAnalyzing"
          class="flex-1"
        >
          Analyze All
        </UButton>
        <UButton
          icon="i-heroicons-wrench"
          size="sm"
          color="primary"
          variant="soft"
          @click="fixAllIssues"
          :disabled="isLoading"
          class="flex-1"
        >
          Fix All
        </UButton>
      </div>
    </div>

    <!-- Messages -->
    <div 
      ref="messagesContainer" 
      class="flex-1 overflow-y-auto p-4 space-y-4"
      @scroll="checkScrollPosition"
    >
      <!-- Welcome Message -->
      <div v-if="messages.length === 0" class="text-center py-12">
        <UIcon name="i-heroicons-code-bracket-square" class="w-16 h-16 mx-auto mb-4 text-zinc-700" />
        <p class="text-base text-zinc-400 mb-2">AI Code Analysis Assistant</p>
        <p class="text-sm text-zinc-500 mb-6">Click "Analyze All" to scan your code for issues</p>
        <div class="text-xs text-zinc-600 space-y-1">
          <p>I can help you find:</p>
          <div class="flex flex-wrap justify-center gap-2 mt-2">
            <UBadge label="Bugs" color="error" variant="subtle" size="xs" />
            <UBadge label="Security Issues" color="warning" variant="subtle" size="xs" />
            <UBadge label="Performance" color="info" variant="subtle" size="xs" />
            <UBadge label="Code Style" color="primary" variant="subtle" size="xs" />
          </div>
        </div>
      </div>
      
      <!-- Chat Messages - Using parts-based rendering per AI SDK v5 -->
      <template v-for="(message, index) in messages" :key="message.id || index">
        <!-- User Message - Compact with truncation for long messages -->
        <div v-if="message.role === 'user'" class="flex justify-end">
          <div class="max-w-[90%] bg-emerald-600 text-white rounded-xl rounded-tr-sm overflow-hidden">
            <!-- Short message -->
            <p v-if="!isLongText(getMessageText(message))" class="px-3 py-1.5 text-sm">
              {{ getMessageText(message) }}
            </p>
            <!-- Long message: collapsible -->
            <template v-else>
              <button
                @click="toggleTextExpand(`user-${index}`)"
                class="w-full px-3 py-1.5 flex items-center gap-2 hover:bg-emerald-500 transition-colors text-left"
              >
                <span class="text-xs truncate flex-1">{{ getTextPreview(getMessageText(message)) }}</span>
                <UIcon 
                  name="i-heroicons-chevron-down" 
                  class="w-3 h-3 opacity-70 transition-transform flex-shrink-0"
                  :class="isTextExpanded(`user-${index}`) ? 'rotate-180' : ''"
                />
              </button>
              <p v-if="isTextExpanded(`user-${index}`)" class="px-3 py-2 text-sm border-t border-emerald-500/30">
                {{ getMessageText(message) }}
              </p>
            </template>
          </div>
        </div>

        <!-- Assistant Message - Render each part -->
        <div v-else-if="message.role === 'assistant'" class="space-y-3">
          <template v-for="(part, partIndex) in (message.parts || [])" :key="partIndex">
            <!-- Text Part - Collapsible for long messages -->
            <div v-if="part.type === 'text' && part.text" class="bg-zinc-800 rounded-xl rounded-tl-sm overflow-hidden">
              <!-- Short text: show directly -->
              <div v-if="!isLongText(part.text)" class="px-3 py-2">
                <MarkdownContent :content="part.text" class="text-sm" />
              </div>
              
              <!-- Long text: collapsible -->
              <template v-else>
                <button
                  @click="toggleTextExpand(`${index}-${partIndex}`)"
                  class="w-full px-3 py-1.5 flex items-center gap-2 hover:bg-zinc-700/30 transition-colors text-left"
                >
                  <UIcon name="i-heroicons-chat-bubble-left" class="w-3.5 h-3.5 text-zinc-500 flex-shrink-0" />
                  <span class="text-xs text-zinc-400 truncate flex-1">{{ getTextPreview(part.text) }}</span>
                  <UIcon 
                    name="i-heroicons-chevron-down" 
                    class="w-3 h-3 text-zinc-500 transition-transform flex-shrink-0"
                    :class="isTextExpanded(`${index}-${partIndex}`) ? 'rotate-180' : ''"
                  />
                </button>
                <div v-if="isTextExpanded(`${index}-${partIndex}`)" class="px-3 py-2 border-t border-zinc-700/30">
                  <MarkdownContent :content="part.text" class="text-sm" />
                </div>
              </template>
            </div>
            
            <!-- Step Start Part (visual separator for multi-step) -->
            <div v-else-if="part.type === 'step-start' && partIndex > 0" class="border-t border-zinc-700/50 my-2"></div>
            
            <!-- Tool Parts (dynamic-tool or tool-*) - Compact collapsible design -->
            <div v-else-if="isToolPart(part)" class="bg-zinc-800/30 border border-zinc-700/30 rounded-lg overflow-hidden">
              <!-- Compact Tool Header (always visible) -->
              <button
                @click="toggleToolExpand(part.toolCallId || `${index}-${partIndex}`)"
                class="w-full px-3 py-1.5 flex items-center gap-2 hover:bg-zinc-800/50 transition-colors text-left"
              >
                <UIcon 
                  :name="getToolStateIcon(part.state)" 
                  class="w-3.5 h-3.5 flex-shrink-0"
                  :class="[getToolStateColor(part.state), isToolRunning(part.state) ? 'animate-spin' : '']"
                />
                <span class="text-xs text-zinc-400 truncate flex-1">
                  <span class="text-zinc-300">{{ getToolName(part) }}</span>
                  <span class="text-zinc-500 ml-1">{{ getToolStateLabel(part.state) }}</span>
                </span>
                <UIcon 
                  name="i-heroicons-chevron-down" 
                  class="w-3 h-3 text-zinc-500 transition-transform flex-shrink-0"
                  :class="isToolExpanded(part.toolCallId || `${index}-${partIndex}`) ? 'rotate-180' : ''"
                />
              </button>
              
              <!-- Expandable Content -->
              <div v-if="isToolExpanded(part.toolCallId || `${index}-${partIndex}`)" class="border-t border-zinc-700/30">
                <!-- Tool Input -->
                <div v-if="part.input" class="p-2">
                  <div class="text-xs font-medium text-zinc-500 mb-1">Input:</div>
                  <pre class="text-xs text-zinc-400 font-mono bg-zinc-900/50 p-2 rounded overflow-x-auto max-h-24 overflow-y-auto">{{ JSON.stringify(part.input, null, 2) }}</pre>
                </div>
                
                <!-- Tool Output -->
                <div v-if="part.state === 'output-available' && part.output" class="p-2 border-t border-zinc-700/20">
                  <div class="text-xs font-medium text-zinc-500 mb-1">Result:</div>
                  <pre class="text-xs text-zinc-400 font-mono bg-zinc-900/50 p-2 rounded overflow-x-auto max-h-32 overflow-y-auto">{{ formatToolResult(part.output) }}</pre>
                </div>
                
                <!-- Tool Error -->
                <div v-if="part.state === 'output-error'" class="p-2 bg-red-900/10">
                  <p class="text-xs text-red-400">{{ part.errorText || 'Unknown error' }}</p>
                </div>
              </div>
            </div>
          </template>
          
          <!-- Fallback: Show processing indicator if no parts yet -->
          <div v-if="!message.parts || message.parts.length === 0" class="bg-zinc-800/50 rounded-lg px-4 py-3">
            <p class="text-xs text-zinc-500 italic">Processing...</p>
          </div>
        </div>
      </template>

      <!-- Error Message -->
      <div v-if="chatError" class="p-4 bg-red-900/30 border border-red-800 rounded-lg">
        <div class="flex items-start gap-3">
          <UIcon name="i-heroicons-exclamation-triangle" class="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" />
          <div class="flex-1">
            <p class="text-sm font-medium text-red-300">Error</p>
            <p class="text-sm text-red-400 mt-1">{{ chatError.message }}</p>
          </div>
          <UButton
            icon="i-heroicons-x-mark"
            size="xs"
            color="neutral"
            variant="ghost"
            @click="chatError = null"
          />
        </div>
      </div>

      <!-- Streaming Indicator -->
      <div v-if="isLoading" class="flex items-center gap-3 text-zinc-400">
        <div class="flex gap-1">
          <span class="w-2 h-2 bg-emerald-400 rounded-full animate-bounce" style="animation-delay: 0ms"></span>
          <span class="w-2 h-2 bg-emerald-400 rounded-full animate-bounce" style="animation-delay: 150ms"></span>
          <span class="w-2 h-2 bg-emerald-400 rounded-full animate-bounce" style="animation-delay: 300ms"></span>
        </div>
        <span class="text-sm">Analyzing...</span>
      </div>
    </div>

    <!-- Input Area -->
    <div class="flex-shrink-0 p-3 border-t border-zinc-800 bg-zinc-900">
      <!-- Clear button when there are messages -->
      <div v-if="messages.length > 0" class="flex justify-end mb-2">
        <UButton
          icon="i-heroicons-trash"
          size="xs"
          color="neutral"
          variant="ghost"
          @click="clearChat"
        >
          Clear
        </UButton>
      </div>
      
      <form @submit.prevent="sendMessage" class="flex gap-2">
        <input
          v-model="chatInput"
          type="text"
          placeholder="Ask about code issues..."
          class="flex-1 bg-zinc-950 text-zinc-200 text-sm rounded-xl px-4 py-2.5 border border-zinc-800 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500/50 transition-all"
          :disabled="isLoading"
        />
        <UButton
          icon="i-heroicons-paper-airplane"
          type="submit"
          color="primary"
          size="md"
          :disabled="!chatInput.trim() || isLoading"
          class="rounded-xl"
        />
      </form>
    </div>
  </div>
</template>
