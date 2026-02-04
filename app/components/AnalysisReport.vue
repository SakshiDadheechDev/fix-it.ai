<script setup lang="ts">
import type { AnalysisIssue } from '../types'

const { currentReport, unfixedIssues, fixedCount, markIssueFixed } = useAnalysis()
const { setActiveFile, findFileByPath } = useFileSystem()

const selectedCategory = ref<string | null>(null)
const selectedSeverity = ref<string | null>(null)

// Filter issues
const filteredIssues = computed(() => {
  if (!currentReport.value) return []
  
  let issues = currentReport.value.issues
  
  if (selectedCategory.value) {
    issues = issues.filter(i => i.category === selectedCategory.value)
  }
  
  if (selectedSeverity.value) {
    issues = issues.filter(i => i.severity === selectedSeverity.value)
  }
  
  return issues
})

// Navigate to issue file
function goToIssue(issue: AnalysisIssue) {
  const file = findFileByPath(issue.filePath)
  if (file) {
    setActiveFile(file.id)
  }
}

// Get severity badge color
function getSeverityColor(severity: string): "error" | "warning" | "info" | "neutral" | "primary" | "secondary" | "success" {
  const colors: Record<string, "error" | "warning" | "info" | "neutral" | "primary" | "secondary" | "success"> = {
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

// Clear filters
function clearFilters() {
  selectedCategory.value = null
  selectedSeverity.value = null
}

const categories = ['bug', 'security', 'performance', 'style', 'type-safety']
const severities = ['critical', 'high', 'medium', 'low']
</script>

<template>
  <div class="h-full overflow-hidden flex flex-col bg-zinc-900">
    <!-- Header -->
    <div class="flex-shrink-0 p-4 border-b border-zinc-800 space-y-4">
      <!-- Title and Stats -->
      <div class="flex items-center justify-between">
        <h2 class="text-sm font-semibold text-zinc-300">Analysis Report</h2>
        <div v-if="currentReport" class="flex items-center gap-2">
          <UBadge 
            :label="`${fixedCount}/${currentReport.totalIssues} fixed`"
            color="success"
            variant="subtle"
            size="xs"
          />
        </div>
      </div>

      <!-- Category Stats Grid -->
      <div v-if="currentReport" class="grid grid-cols-5 gap-1.5">
        <button
          v-for="cat in categories"
          :key="cat"
          @click="selectedCategory = selectedCategory === cat ? null : cat"
          class="p-2 rounded-lg text-center transition-all"
          :class="selectedCategory === cat 
            ? 'bg-zinc-700 ring-1 ring-emerald-500/50' 
            : 'bg-zinc-800/50 hover:bg-zinc-800'"
        >
          <UIcon 
            :name="getCategoryIcon(cat)" 
            class="w-5 h-5 mx-auto mb-1"
            :class="getCategoryColor(cat)"
          />
          <div class="text-xs text-zinc-500 capitalize truncate">{{ cat.split('-')[0] }}</div>
          <div class="text-sm font-semibold text-zinc-200">
            {{ currentReport.issuesByCategory[cat as keyof typeof currentReport.issuesByCategory] || 0 }}
          </div>
        </button>
      </div>

      <!-- Severity Filter -->
      <div v-if="currentReport" class="flex flex-wrap gap-2">
        <UButton
          v-for="sev in severities"
          :key="sev"
          size="xs"
          :color="getSeverityColor(sev)"
          :variant="selectedSeverity === sev ? 'solid' : 'soft'"
          @click="selectedSeverity = selectedSeverity === sev ? null : sev"
        >
          {{ sev }} ({{ currentReport.issuesBySeverity[sev as keyof typeof currentReport.issuesBySeverity] || 0 }})
        </UButton>
        
        <!-- Clear Filters -->
        <UButton
          v-if="selectedCategory || selectedSeverity"
          size="xs"
          color="neutral"
          variant="ghost"
          icon="i-heroicons-x-mark"
          @click="clearFilters"
        >
          Clear
        </UButton>
      </div>
    </div>

    <!-- Issues List -->
    <div class="flex-1 overflow-y-auto p-4 space-y-3">
      <!-- No Report -->
      <div v-if="!currentReport" class="text-center py-16">
        <UIcon name="i-heroicons-clipboard-document-check" class="w-20 h-20 mx-auto mb-4 text-zinc-700" />
        <p class="text-base text-zinc-400 mb-2">No analysis report yet</p>
        <p class="text-sm text-zinc-500">Run an analysis from the Chat tab to see results here</p>
      </div>

      <!-- Summary -->
      <div v-else-if="currentReport.summary" class="p-4 bg-zinc-800/50 rounded-lg border border-zinc-700/50">
        <p class="text-sm text-zinc-300 leading-relaxed">{{ currentReport.summary }}</p>
      </div>

      <!-- Issues -->
      <ReportItem
        v-for="issue in filteredIssues"
        :key="issue.id"
        :issue="issue"
        @click="goToIssue(issue)"
        @mark-fixed="markIssueFixed(issue.id)"
      />

      <!-- No Issues Match Filter -->
      <div v-if="currentReport && filteredIssues.length === 0" class="text-center py-12">
        <UIcon name="i-heroicons-funnel" class="w-12 h-12 mx-auto mb-3 text-zinc-600" />
        <p class="text-sm text-zinc-400">No issues match the current filter</p>
        <UButton
          size="xs"
          color="neutral"
          variant="soft"
          class="mt-3"
          @click="clearFilters"
        >
          Clear Filters
        </UButton>
      </div>
    </div>
  </div>
</template>
