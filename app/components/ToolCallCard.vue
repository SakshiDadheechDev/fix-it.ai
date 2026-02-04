<script setup lang="ts">
interface Props {
  toolCall: any
}

const props = defineProps<Props>()

// Log the raw tool call for debugging
onMounted(() => {
  console.log('[ToolCallCard] Raw toolCall:', JSON.stringify(props.toolCall, null, 2))
})

// Normalize tool call data - handle multiple AI SDK formats
const toolName = computed(() => {
  const tc = props.toolCall
  return tc.toolName || tc.name || tc.toolCallId?.split('-')[0] || 'Unknown Tool'
})

const toolArgs = computed(() => {
  const tc = props.toolCall
  // Try various property names used by AI SDK
  return tc.args || tc.input || tc.toolInput || tc.arguments || {}
})

const toolResult = computed(() => {
  const tc = props.toolCall
  return tc.result || tc.output || tc.toolOutput || null
})

const toolState = computed(() => {
  const tc = props.toolCall
  // AI SDK uses 'state' property with values like 'call', 'result', 'partial-call'
  const state = tc.state || tc.status || 'pending'
  // Normalize states
  if (state === 'call' || state === 'partial-call') return 'running'
  if (state === 'result') return 'complete'
  return state
})

// Expand/collapse state - default to expanded to show what's happening
const isExpanded = ref(true)

// Tool icon mapping
const toolIcon = computed(() => {
  const icons: Record<string, string> = {
    'analyzeCode': 'i-heroicons-magnifying-glass',
    'getFileContent': 'i-heroicons-document-text',
    'updateFile': 'i-heroicons-pencil-square',
    'listFiles': 'i-heroicons-folder-open',
    'createReport': 'i-heroicons-document-chart-bar'
  }
  return icons[toolName.value] || 'i-heroicons-wrench-screwdriver'
})

// Status colors
const statusColor = computed(() => {
  switch (toolState.value) {
    case 'running':
    case 'streaming':
    case 'partial-call':
    case 'call':
      return 'text-blue-400'
    case 'complete':
    case 'result':
      return 'text-emerald-400'
    case 'error':
      return 'text-red-400'
    default:
      return 'text-zinc-400'
  }
})

const statusIcon = computed(() => {
  switch (toolState.value) {
    case 'running':
    case 'streaming':
    case 'partial-call':
    case 'call':
      return 'i-heroicons-arrow-path'
    case 'complete':
    case 'result':
      return 'i-heroicons-check-circle'
    case 'error':
      return 'i-heroicons-x-circle'
    default:
      return 'i-heroicons-clock'
  }
})

const isRunning = computed(() => ['running', 'streaming', 'partial-call', 'call'].includes(toolState.value))

// Format JSON for display
function formatJson(obj: any): string {
  try {
    return JSON.stringify(obj, null, 2)
  } catch {
    return String(obj)
  }
}

// Truncate long values
function truncate(str: string, maxLength: number = 150): string {
  if (str.length <= maxLength) return str
  return str.slice(0, maxLength) + '...'
}

// Get a summary of the result for collapsed view
const resultSummary = computed(() => {
  if (!toolResult.value) return null
  const result = toolResult.value
  
  if (result.error) return `Error: ${result.error}`
  if (result.success) return 'Success'
  if (result.files && Array.isArray(result.files)) return `${result.files.length} files`
  if (result.issues && Array.isArray(result.issues)) return `${result.issues.length} issues found`
  if (result.totalIssues) return `${result.totalIssues} issues`
  
  return 'Completed'
})
</script>

<template>
  <div class="bg-zinc-800/50 border border-zinc-700/50 rounded-lg overflow-hidden">
    <!-- Header - always visible -->
    <button
      @click="isExpanded = !isExpanded"
      class="w-full px-3 py-2 flex items-center gap-2 hover:bg-zinc-700/30 transition-colors text-left"
    >
      <!-- Tool Icon -->
      <UIcon :name="toolIcon" class="w-4 h-4 text-zinc-400 flex-shrink-0" />
      
      <!-- Tool Name -->
      <span class="font-medium text-sm text-zinc-300 flex-1 truncate">
        {{ toolName }}
      </span>
      
      <!-- Result Summary (when collapsed) -->
      <span v-if="!isExpanded && resultSummary" class="text-xs text-zinc-500 truncate max-w-24">
        {{ resultSummary }}
      </span>
      
      <!-- Status -->
      <span class="flex items-center gap-1" :class="statusColor">
        <UIcon 
          :name="statusIcon" 
          class="w-3.5 h-3.5"
          :class="isRunning ? 'animate-spin' : ''"
        />
        <span class="text-xs capitalize">{{ toolState }}</span>
      </span>
      
      <!-- Expand/Collapse -->
      <UIcon 
        name="i-heroicons-chevron-down" 
        class="w-4 h-4 text-zinc-500 transition-transform flex-shrink-0"
        :class="isExpanded ? 'rotate-180' : ''"
      />
    </button>
    
    <!-- Expanded Content -->
    <div v-if="isExpanded" class="border-t border-zinc-700/50">
      <!-- Arguments -->
      <div v-if="toolArgs && Object.keys(toolArgs).length > 0" class="p-3 border-b border-zinc-700/30">
        <div class="text-xs font-medium text-zinc-500 mb-2 flex items-center gap-1">
          <UIcon name="i-heroicons-arrow-right" class="w-3 h-3" />
          Input
        </div>
        <pre class="text-xs text-zinc-300 font-mono bg-zinc-900 p-2 rounded overflow-x-auto max-h-40 overflow-y-auto">{{ formatJson(toolArgs) }}</pre>
      </div>
      
      <!-- Result -->
      <div v-if="toolResult" class="p-3">
        <div class="text-xs font-medium text-zinc-500 mb-2 flex items-center gap-1">
          <UIcon name="i-heroicons-arrow-left" class="w-3 h-3" />
          Output
        </div>
        <pre class="text-xs text-zinc-300 font-mono bg-zinc-900 p-2 rounded overflow-x-auto max-h-48 overflow-y-auto">{{ formatJson(toolResult) }}</pre>
      </div>
      
      <!-- No data message -->
      <div v-if="(!toolArgs || Object.keys(toolArgs).length === 0) && !toolResult" class="p-3 text-xs text-zinc-500 italic">
        Waiting for data...
      </div>
    </div>
  </div>
</template>
