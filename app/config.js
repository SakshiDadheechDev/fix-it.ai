// CodeRoko Configuration
// This file contains all configurable settings for the application

export const config = {
  // Application Info
  app: {
    name: 'CodeRoko',
    version: '1.0.0',
    description: 'AI-Powered Code Analysis Tool'
  },

  // AI Model Configuration
  ai: {
    // Available models for OpenRouter
    availableModels: [

      {
        id: 'google/gemini-2.5-flash',
        name: 'Gemini 2.5 Flash',
        provider: 'Google',
        description: 'Powerful Gemini flash model',
        free: false,
        supportsTools: true
      },
      {
        id: 'stepfun/step-3.5-flash:free',
        name: 'StepFun Step 3.5 Flash (Free)',
        provider: 'StepFun',
        description: 'Fast free model with tool support',
        free: true,
        supportsTools: true
      },
      {
        id: 'arcee-ai/trinity-large-preview:free',
        name: 'Arcee Trinity Large (Free)',
        provider: 'Arcee AI',
        description: 'Large free model with tool support',
        free: true,
        supportsTools: true
      }
    ],

    // Default model to use
    defaultModel: 'arcee-ai/trinity-large-preview:free',

    // Maximum tokens for responses
    maxTokens: 4096,

    // Stop conditions
    maxSteps: 10
  },

  // Storage Configuration
  storage: {
    type: 'in-memory', // Options: 'in-memory', 'local-storage'
    persistFiles: false // Whether to persist files between sessions
  },

  // UI Configuration
  ui: {
    theme: 'dark', // Options: 'dark', 'light', 'auto'

    // Layout
    layout: {
      explorerWidth: 240,  // Width of file explorer in pixels
      chatPanelWidth: 320, // Width of chat panel in pixels
      reportHeight: 256    // Height of analysis report in pixels
    },

    // Editor
    editor: {
      fontSize: 14,
      fontFamily: "'JetBrains Mono', 'Fira Code', 'SF Mono', Consolas, monospace",
      tabSize: 2,
      lineNumbers: true
    },

    // Color scheme
    colors: {
      primary: 'emerald', // Nuxt UI color
      neutral: 'zinc'
    }
  },

  // Analysis Configuration
  analysis: {
    // Categories to check by default
    defaultCategories: ['bug', 'security', 'performance', 'style', 'type-safety'],

    // Auto-analyze on file change
    autoAnalyze: false
  },

  // Developer Options
  dev: {
    showDevTools: true,
    debugMode: false
  }
}

// Helper function to get current model
export function getCurrentModel() {
  // Check localStorage first
  if (typeof window !== 'undefined') {
    const stored = localStorage.getItem('coderoko:model')
    if (stored) {
      return stored
    }
  }
  return config.ai.defaultModel
}

// Helper function to set current model
export function setCurrentModel(modelId) {
  if (typeof window !== 'undefined') {
    localStorage.setItem('coderoko:model', modelId)
  }
}

// Helper function to get model info
export function getModelInfo(modelId) {
  return config.ai.availableModels.find(m => m.id === modelId)
}
