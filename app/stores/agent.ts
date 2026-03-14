import { defineStore } from 'pinia'

export type AgentRunState = 'idle' | 'submitted' | 'streaming' | 'stopping' | 'stopped' | 'completed' | 'error'
export type AgentToolState = 'input-streaming' | 'input-available' | 'output-available' | 'output-error'

export interface AgentToolEvent {
  id: string
  name: string
  state: AgentToolState
  input?: any
  output?: any
  errorText?: string
  startedAt: number
  completedAt?: number
}

export const useAgentStore = defineStore('agent', {
  state: () => ({
    runState: 'idle' as AgentRunState,
    currentActivity: 'Ready' as string,
    activeToolId: null as string | null,
    tools: [] as AgentToolEvent[],
    processedToolOutputs: [] as string[],
    lastError: null as string | null
  }),

  getters: {
    isRunning: (state) => state.runState === 'submitted' || state.runState === 'streaming' || state.runState === 'stopping',
    activeTool: (state) => state.tools.find(tool => tool.id === state.activeToolId) ?? null,
    completedToolCount: (state) => state.tools.filter(tool => tool.state === 'output-available').length
  },

  actions: {
    startRun(activity = 'Starting agent run...') {
      this.runState = 'submitted'
      this.currentActivity = activity
      this.activeToolId = null
      this.tools = []
      this.processedToolOutputs = []
      this.lastError = null
    },

    setStreaming(activity = 'Agent is working...') {
      if (this.runState !== 'stopping') {
        this.runState = 'streaming'
      }
      this.currentActivity = activity
    },

    requestStop() {
      if (this.isRunning) {
        this.runState = 'stopping'
        this.currentActivity = 'Stopping agent...'
      }
    },

    stopRun() {
      this.runState = 'stopped'
      this.currentActivity = 'Stopped'
      this.activeToolId = null
    },

    completeRun(activity = 'Completed') {
      this.runState = 'completed'
      this.currentActivity = activity
      this.activeToolId = null
    },

    failRun(message: string) {
      this.runState = 'error'
      this.currentActivity = 'Agent failed'
      this.lastError = message
      this.activeToolId = null
    },

    clearRun() {
      this.runState = 'idle'
      this.currentActivity = 'Ready'
      this.activeToolId = null
      this.tools = []
      this.processedToolOutputs = []
      this.lastError = null
    },

    upsertTool(tool: Omit<AgentToolEvent, 'startedAt'> & { startedAt?: number }) {
      const existing = this.tools.find(item => item.id === tool.id)
      const now = Date.now()

      if (existing) {
        existing.name = tool.name || existing.name
        existing.state = tool.state
        existing.input = tool.input ?? existing.input
        existing.output = tool.output ?? existing.output
        existing.errorText = tool.errorText ?? existing.errorText
        if (tool.state === 'output-available' || tool.state === 'output-error') {
          existing.completedAt = existing.completedAt ?? now
        }
      } else {
        this.tools.push({
          ...tool,
          startedAt: tool.startedAt ?? now,
          completedAt: tool.state === 'output-available' || tool.state === 'output-error' ? now : undefined
        })
      }

      if (tool.state === 'input-streaming' || tool.state === 'input-available') {
        this.activeToolId = tool.id
      }

      this.currentActivity = describeToolActivity(tool.name, tool.state, tool.input)
    },

    markProcessed(toolCallId: string) {
      if (!this.processedToolOutputs.includes(toolCallId)) {
        this.processedToolOutputs.push(toolCallId)
      }
    },

    hasProcessed(toolCallId: string) {
      return this.processedToolOutputs.includes(toolCallId)
    }
  }
})

function describeToolActivity(name: string, state: AgentToolState, input?: any) {
  const filePath = input?.filePath || input?.path
  const labels: Record<string, string> = {
    quickAnalysis: 'Running quick analysis',
    startReport: 'Starting report',
    addIssue: filePath ? `Recording issue in ${filePath}` : 'Recording issue',
    submitIssues: 'Recording issues',
    finishReport: 'Finalizing report',
    listFiles: 'Listing project files',
    readFile: filePath ? `Reading ${filePath}` : 'Reading file',
    readFiles: 'Reading files',
    getFileContent: filePath ? `Reading ${filePath}` : 'Reading file',
    updateFile: filePath ? `Preparing fix for ${filePath}` : 'Preparing fix',
    verifyFix: filePath ? `Verifying ${filePath}` : 'Verifying fix',
    completeTask: 'Completing workflow'
  }

  const base = labels[name] || name
  if (state === 'output-available') return `${base} done`
  if (state === 'output-error') return `${base} failed`
  return `${base}...`
}
