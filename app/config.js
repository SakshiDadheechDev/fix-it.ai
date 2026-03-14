// FixItAI Configuration
// This file contains all configurable settings for the application

export const config = {
  // Application Info
  app: {
    name: 'FixItAI',
    version: '1.0.0',
    description: 'AI-Powered Code Analysis Tool'
  },

  // AI Model Configuration
  ai: {
    // Available models via Ollama (ollama.com cloud)
    availableModels: [

      {
        id: 'qwen3-coder:480b-cloud',
        name: 'Qwen3 Coder 480B',
        provider: 'Ollama Cloud',
        description: 'Best for code analysis — large cloud model',
        free: false,
        supportsTools: true
      },
      {
        id: 'gpt-oss:120b-cloud',
        name: 'GPT OSS 120B',
        provider: 'Ollama Cloud',
        description: 'Complex reasoning and code analysis',
        free: false,
        supportsTools: true
      },
            {
        id: 'gemini-3-flash-preview',
        name: 'Gemini 3 Flash',
        provider: 'Google',
        description: 'Fast Google model — great for code analysis',
        free: false,
        supportsTools: true
      },

    ],

    // Default model to use
    defaultModel: 'qwen3-coder:480b-cloud',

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
      primary: 'neutral', // Nuxt UI color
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
    const stored = localStorage.getItem('fixitai:model')
    if (stored) {
      return stored
    }
  }
  return config.ai.defaultModel
}

// Helper function to set current model
export function setCurrentModel(modelId) {
  if (typeof window !== 'undefined') {
    localStorage.setItem('fixitai:model', modelId)
  }
}

// Helper function to get model info
export function getModelInfo(modelId) {
  return config.ai.availableModels.find(m => m.id === modelId)
}
