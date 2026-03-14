// Analysis state composable for CodeRoko.
// Kept as a compatibility layer while the source of truth lives in Pinia.
import { storeToRefs } from 'pinia'

export function useAnalysis() {
  const store = useAnalysisStore()
  const { isAnalyzing, currentReport, analysisHistory, unfixedIssues, fixedCount } = storeToRefs(store)

  return {
    isAnalyzing,
    currentReport,
    analysisHistory,
    unfixedIssues,
    fixedCount,
    startAnalysis: store.startAnalysis,
    completeAnalysis: store.completeAnalysis,
    initReport: store.initReport,
    addIssueToReport: store.addIssueToReport,
    finalizeReport: store.finalizeReport,
    cancelAnalysis: store.cancelAnalysis,
    markIssueFixed: store.markIssueFixed,
    markIssuesFixed: store.markIssuesFixed,
    markIssuesFixedForFile: store.markIssuesFixedForFile,
    clearReport: store.clearReport,
    getIssuesByFile: store.getIssuesByFile
  }
}
