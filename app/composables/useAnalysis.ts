// Analysis state composable for CodeRoko
import type { AnalysisReport, AnalysisIssue, IssueCategory, IssueSeverity } from '../types'
import { generateId } from '../types'

// Global analysis state
const isAnalyzing = ref(false)
const currentReport = ref<AnalysisReport | null>(null)
const analysisHistory = ref<AnalysisReport[]>([])

export function useAnalysis() {
  // Start analysis
  function startAnalysis() {
    isAnalyzing.value = true
  }

  // Complete analysis with report
  function completeAnalysis(issues: AnalysisIssue[], summary: string) {
    const issuesByCategory: Record<IssueCategory, number> = {
      'bug': 0,
      'security': 0,
      'performance': 0,
      'style': 0,
      'type-safety': 0
    }

    const issuesBySeverity: Record<IssueSeverity, number> = {
      'critical': 0,
      'high': 0,
      'medium': 0,
      'low': 0
    }

    issues.forEach(issue => {
      issuesByCategory[issue.category]++
      issuesBySeverity[issue.severity]++
    })

    const report: AnalysisReport = {
      id: generateId(),
      timestamp: new Date(),
      totalIssues: issues.length,
      issuesByCategory,
      issuesBySeverity,
      issues,
      summary
    }

    currentReport.value = report
    analysisHistory.value.unshift(report)
    isAnalyzing.value = false

    return report
  }

  // Cancel analysis
  function cancelAnalysis() {
    isAnalyzing.value = false
  }

  // Mark issue as fixed
  function markIssueFixed(issueId: string) {
    if (currentReport.value) {
      const issue = currentReport.value.issues.find(i => i.id === issueId)
      if (issue) {
        issue.isFixed = true
        // Trigger reactivity by creating a new report object
        currentReport.value = { ...currentReport.value }
      }
    }
  }

  // Clear current report
  function clearReport() {
    currentReport.value = null
  }

  // Get issues by file
  function getIssuesByFile(filePath: string): AnalysisIssue[] {
    if (!currentReport.value) return []
    return currentReport.value.issues.filter(i => i.filePath === filePath)
  }

  // Get unfixed issues
  const unfixedIssues = computed(() => {
    if (!currentReport.value) return []
    return currentReport.value.issues.filter(i => !i.isFixed)
  })

  // Get fixed issues count
  const fixedCount = computed(() => {
    if (!currentReport.value) return 0
    return currentReport.value.issues.filter(i => i.isFixed).length
  })

  return {
    isAnalyzing: readonly(isAnalyzing),
    currentReport: readonly(currentReport),
    analysisHistory: readonly(analysisHistory),
    unfixedIssues,
    fixedCount,
    startAnalysis,
    completeAnalysis,
    cancelAnalysis,
    markIssueFixed,
    clearReport,
    getIssuesByFile
  }
}
