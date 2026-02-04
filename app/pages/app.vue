<script setup lang="ts">
import { config } from '../config.js'

// Main page component for CodeRoko
const { currentReport } = useAnalysis()
const { settings, openSettings, hasUserApiKey } = useSettings()

// Get current model for status bar
const currentModel = computed(() => {
  const modelId = settings.value.selectedModel
  const modelInfo = config.ai.availableModels.find((m: any) => m.id === modelId)
  return modelInfo?.name?.split('(')[0]?.trim() || 'AI Model'
})
</script>

<template>
  <div class="h-screen flex flex-col bg-zinc-950 text-zinc-100 overflow-hidden">
    <!-- Settings Modal -->
    <SettingsModal />
    
    <!-- Top Bar -->
    <header class="h-12 bg-zinc-900 border-b border-zinc-800 flex items-center justify-between px-4 flex-shrink-0">
      <div class="flex items-center gap-3">
        <div class="flex items-center gap-2">
          <UIcon name="i-heroicons-code-bracket-square" class="w-6 h-6 text-emerald-400" />
          <h1 class="text-lg font-bold text-zinc-100">CodeRoko</h1>
        </div>
        <UBadge label="AI Code Analysis" color="primary" variant="subtle" size="xs" />
      </div>

      <div class="flex items-center gap-2">
        <!-- Settings Button -->
        <UButton
          icon="i-heroicons-cog-6-tooth"
          size="sm"
          :color="hasUserApiKey ? 'primary' : 'warning'"
          :variant="hasUserApiKey ? 'ghost' : 'soft'"
          title="Settings"
          @click="openSettings"
        >
          <template v-if="!hasUserApiKey">
            <span class="text-xs ml-1">Add API Key</span>
          </template>
        </UButton>
        
        <!-- GitHub Link -->
        <UButton
          icon="i-simple-icons-github"
          size="sm"
          color="neutral"
          variant="ghost"
          title="GitHub"
          to="https://github.com"
          target="_blank"
        />
        
        <!-- Help -->
        <UButton
          icon="i-heroicons-question-mark-circle"
          size="sm"
          color="neutral"
          variant="ghost"
          title="Help"
        />
      </div>
    </header>

    <!-- Main Content -->
    <div class="flex-1 flex overflow-hidden min-h-0">
      <!-- File Explorer -->
      <aside class="w-56 flex-shrink-0 overflow-hidden border-r border-zinc-800">
        <FileExplorer />
      </aside>

      <!-- Editor Area (Full Height) -->
      <main class="flex-1 min-w-0 overflow-hidden">
        <CodeEditor />
      </main>

      <!-- Resizable AI Sidebar (Right) -->
      <ResizableSidebar
        :min-width="320"
        :max-width="600"
        :default-width="420"
        storage-key="coderoko-sidebar-width"
        position="right"
      >
        <SidebarPanel />
      </ResizableSidebar>
    </div>

    <!-- Status Bar -->
    <footer class="h-6 bg-zinc-900 border-t border-zinc-800 flex items-center justify-between px-4 text-xs text-zinc-500 flex-shrink-0">
      <div class="flex items-center gap-4">
        <span class="flex items-center gap-1">
          <UIcon name="i-heroicons-circle-stack" class="w-3 h-3" />
          In-Memory Storage
        </span>
        <span class="flex items-center gap-1">
          <UIcon name="i-heroicons-cpu-chip" class="w-3 h-3" />
          {{ currentModel }}
        </span>
      </div>
      <div class="flex items-center gap-4">
        <span v-if="currentReport" class="flex items-center gap-1">
          <UIcon name="i-heroicons-exclamation-triangle" class="w-3 h-3 text-yellow-500" />
          {{ currentReport.totalIssues }} issues found
        </span>
        <span>CodeRoko v{{ config.app.version }}</span>
      </div>
    </footer>
  </div>
</template>
