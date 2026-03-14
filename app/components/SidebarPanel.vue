<script setup lang="ts">
import { config } from '../config.js'

const { currentReport } = useAnalysis()
const { settings } = useSettings()

// Tab state
const activeTab = ref<'chat' | 'report'>('chat')

// Issue count for badge
const issueCount = computed(() => currentReport.value?.totalIssues || 0)

// Get current model name reactively from settings
const currentModel = computed(() => {
  const modelId = settings.value.selectedModel
  const modelInfo = config.ai.availableModels.find((m: any) => m.id === modelId)
  return modelInfo?.name || modelId
})
</script>

<template>
  <div class="h-full flex flex-col bg-zinc-900 border-l border-zinc-800">
    <!-- Header with Tabs -->
    <div class="flex-shrink-0 border-b border-zinc-800">
      <!-- Logo & Model -->
      <div class="px-4 py-3 flex items-center justify-between border-b border-zinc-800/50">
        <div class="flex items-center gap-2">
          <UIcon name="i-heroicons-sparkles" class="w-5 h-5 text-zinc-400" />
          <span class="font-semibold text-zinc-200">AI Assistant</span>
        </div>
        <div class="flex items-center gap-1 text-xs text-zinc-500">
          <UIcon name="i-heroicons-cpu-chip" class="w-3 h-3" />
          <span class="truncate max-w-24">{{ currentModel }}</span>
        </div>
      </div>

      <!-- Tab Buttons -->
      <div class="flex">
        <button
          @click="activeTab = 'chat'"
          class="flex-1 px-4 py-2.5 text-sm font-medium transition-colors relative"
          :class="activeTab === 'chat'
            ? 'text-zinc-100 bg-zinc-800/50'
            : 'text-zinc-400 hover:text-zinc-300 hover:bg-zinc-800/30'"
        >
          <span class="flex items-center justify-center gap-2">
            <UIcon name="i-heroicons-chat-bubble-left-right" class="w-4 h-4" />
            Chat
          </span>
          <div
            v-if="activeTab === 'chat'"
            class="absolute bottom-0 left-0 right-0 h-0.5 bg-zinc-100"
          />
        </button>

        <button
          @click="activeTab = 'report'"
          class="flex-1 px-4 py-2.5 text-sm font-medium transition-colors relative"
          :class="activeTab === 'report'
            ? 'text-zinc-100 bg-zinc-800/50'
            : 'text-zinc-400 hover:text-zinc-300 hover:bg-zinc-800/30'"
        >
          <span class="flex items-center justify-center gap-2">
            <UIcon name="i-heroicons-document-chart-bar" class="w-4 h-4" />
            Report
            <UBadge
              v-if="issueCount > 0"
              :label="String(issueCount)"
              color="neutral"
              size="xs"
            />
          </span>
          <div
            v-if="activeTab === 'report'"
            class="absolute bottom-0 left-0 right-0 h-0.5 bg-zinc-100"
          />
        </button>
      </div>
    </div>

    <!-- Tab Content -->
    <div class="flex-1 min-h-0 overflow-hidden">
      <!-- Chat Tab -->
      <div v-show="activeTab === 'chat'" class="h-full">
        <ChatPanel />
      </div>

      <!-- Report Tab -->
      <div v-show="activeTab === 'report'" class="h-full">
        <AnalysisReport />
      </div>
    </div>
  </div>
</template>
