<script setup lang="ts">
import type { AnalysisIssue } from '../types'

const props = defineProps<{
  issue: AnalysisIssue
}>()

const emit = defineEmits<{
  click: []
  markFixed: []
}>()

const expanded = ref(false)

// Get severity badge color
function getSeverityColor(severity: string): "error" | "warning" | "info" | "neutral" {
  const colors: Record<string, "error" | "warning" | "info" | "neutral"> = {
    'critical': 'error',
    'high': 'warning',
    'medium': 'info',
    'low': 'neutral'
  }
  return colors[severity] || 'neutral'
}

// Get category icon
function getCategoryIcon(category: string): string {
  const icons: Record<string, string> = {
    'bug': 'i-heroicons-bug-ant',
    'security': 'i-heroicons-shield-exclamation',
    'performance': 'i-heroicons-bolt',
    'style': 'i-heroicons-paint-brush',
    'type-safety': 'i-heroicons-code-bracket'
  }
  return icons[category] || 'i-heroicons-exclamation-triangle'
}

// Get category color
function getCategoryColor(category: string): string {
  const colors: Record<string, string> = {
    'bug': 'text-red-400',
    'security': 'text-orange-400',
    'performance': 'text-yellow-400',
    'style': 'text-blue-400',
    'type-safety': 'text-purple-400'
  }
  return colors[category] || 'text-zinc-400'
}
</script>

<template>
  <div 
    class="rounded-lg border transition-all"
    :class="[
      issue.isFixed 
        ? 'bg-zinc-800/30 border-zinc-700/50 opacity-60' 
        : 'bg-zinc-800 border-zinc-700 hover:border-zinc-600'
    ]"
  >
    <!-- Header -->
    <div 
      class="p-3 cursor-pointer flex items-start gap-3"
      @click="expanded = !expanded"
    >
      <!-- Category Icon -->
      <UIcon 
        :name="getCategoryIcon(issue.category)" 
        class="w-5 h-5 mt-0.5 flex-shrink-0"
        :class="getCategoryColor(issue.category)"
      />

      <div class="flex-1 min-w-0">
        <!-- Title -->
        <div class="flex items-center gap-2">
          <span 
            class="font-medium text-sm"
            :class="issue.isFixed ? 'text-zinc-500 line-through' : 'text-zinc-200'"
          >
            {{ issue.title }}
          </span>
          <UBadge
            :label="issue.severity"
            :color="getSeverityColor(issue.severity)"
            size="xs"
          />
          <UBadge
            v-if="issue.isFixed"
            label="Fixed"
            color="success"
            size="xs"
          />
        </div>

        <!-- Location -->
        <button 
          @click.stop="emit('click')"
          class="text-xs text-emerald-400 hover:text-emerald-300 hover:underline mt-1"
        >
          {{ issue.filePath }}:{{ issue.line }}
        </button>
      </div>

      <!-- Expand Icon -->
      <UIcon 
        :name="expanded ? 'i-heroicons-chevron-up' : 'i-heroicons-chevron-down'"
        class="w-4 h-4 text-zinc-500"
      />
    </div>

    <!-- Expanded Content -->
    <div v-if="expanded" class="px-3 pb-3 border-t border-zinc-700/50">
      <!-- Description -->
      <div class="mt-3">
        <div class="text-xs text-zinc-500 uppercase tracking-wide mb-1">Issue</div>
        <p class="text-sm text-zinc-300">{{ issue.description }}</p>
      </div>

      <!-- Code Snippet -->
      <div v-if="issue.codeSnippet" class="mt-3">
        <div class="text-xs text-zinc-500 uppercase tracking-wide mb-1">Code</div>
        <pre class="text-xs bg-zinc-900 rounded p-2 text-red-300 overflow-x-auto">{{ issue.codeSnippet }}</pre>
      </div>

      <!-- Suggestion -->
      <div class="mt-3">
        <div class="text-xs text-zinc-500 uppercase tracking-wide mb-1">Suggestion</div>
        <p class="text-sm text-zinc-300">{{ issue.suggestion }}</p>
      </div>

      <!-- Fixed Code -->
      <div v-if="issue.fixedCode" class="mt-3">
        <div class="text-xs text-zinc-500 uppercase tracking-wide mb-1">Fixed Code</div>
        <pre class="text-xs bg-zinc-900 rounded p-2 text-green-300 overflow-x-auto">{{ issue.fixedCode }}</pre>
      </div>

      <!-- Actions -->
      <div class="mt-4 flex gap-2" v-if="!issue.isFixed">
        <UButton
          size="xs"
          color="success"
          icon="i-heroicons-check"
          @click.stop="emit('markFixed')"
        >
          Mark Fixed
        </UButton>
        <UButton
          size="xs"
          color="primary"
          variant="soft"
          icon="i-heroicons-arrow-top-right-on-square"
          @click.stop="emit('click')"
        >
          Go to File
        </UButton>
      </div>
    </div>
  </div>
</template>
