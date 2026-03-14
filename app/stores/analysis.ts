import { defineStore } from 'pinia'
import type { AnalysisIssue, AnalysisReport, IssueCategory, IssueSeverity } from '../types'
import { generateId } from '../types'

const emptyCategoryCounts = (): Record<IssueCategory, number> => ({
  bug: 0,
  security: 0,
  performance: 0,
  style: 0,
  'type-safety': 0
})

const emptySeverityCounts = (): Record<IssueSeverity, number> => ({
  critical: 0,
  high: 0,
  medium: 0,
  low: 0
})

export const useAnalysisStore = defineStore('analysis', {
  state: () => ({
    isAnalyzing: false,
    currentReport: null as AnalysisReport | null,
    analysisHistory: [] as AnalysisReport[]
  }),

  getters: {
    unfixedIssues: (state) => state.currentReport?.issues.filter(issue => !issue.isFixed) ?? [],
    fixedCount: (state) => state.currentReport?.issues.filter(issue => issue.isFixed).length ?? 0
  },

  actions: {
    startAnalysis() {
      this.isAnalyzing = true
    },

    completeAnalysis(issues: AnalysisIssue[], summary: string) {
      const report: AnalysisReport = {
        id: generateId(),
        timestamp: new Date(),
        totalIssues: issues.length,
        issuesByCategory: emptyCategoryCounts(),
        issuesBySeverity: emptySeverityCounts(),
        issues,
        summary
      }

      for (const issue of issues) {
        report.issuesByCategory[issue.category]++
        report.issuesBySeverity[issue.severity]++
      }

      this.currentReport = report
      this.analysisHistory.unshift(report)
      this.isAnalyzing = false
      return report
    },

    initReport() {
      const report: AnalysisReport = {
        id: generateId(),
        timestamp: new Date(),
        totalIssues: 0,
        issuesByCategory: emptyCategoryCounts(),
        issuesBySeverity: emptySeverityCounts(),
        issues: [],
        summary: 'Analysis in progress...'
      }

      this.currentReport = report
      this.analysisHistory.unshift(report)
      this.isAnalyzing = true
    },

    addIssueToReport(issue: AnalysisIssue) {
      if (!this.currentReport) {
        this.initReport()
      }

      const report = this.currentReport!
      if (report.issues.some(existing => existing.id === issue.id)) return

      report.issues.push(issue)
      report.issuesByCategory[issue.category]++
      report.issuesBySeverity[issue.severity]++
      report.totalIssues++
    },

    finalizeReport(summary: string) {
      if (this.currentReport) {
        this.currentReport.summary = summary
      }
      this.isAnalyzing = false
    },

    cancelAnalysis() {
      this.isAnalyzing = false
      if (this.currentReport?.summary === 'Analysis in progress...') {
        this.currentReport.summary = 'Analysis stopped before completion.'
      }
    },

    markIssueFixed(issueId: string): boolean {
      const issue = this.currentReport?.issues.find(item => item.id === issueId)
      if (!issue) return false
      issue.isFixed = true
      return true
    },

    markIssuesFixed(issueIds: string[]): number {
      let fixed = 0
      for (const issueId of issueIds) {
        if (this.markIssueFixed(issueId)) fixed++
      }
      return fixed
    },

    markIssuesFixedForFile(filePath: string): number {
      if (!this.currentReport) return 0
      let fixed = 0
      for (const issue of this.currentReport.issues) {
        if (issue.filePath === filePath && !issue.isFixed) {
          issue.isFixed = true
          fixed++
        }
      }
      return fixed
    },

    clearReport() {
      this.currentReport = null
      this.isAnalyzing = false
    },

    getIssuesByFile(filePath: string): AnalysisIssue[] {
      return this.currentReport?.issues.filter(issue => issue.filePath === filePath) ?? []
    }
  }
})
