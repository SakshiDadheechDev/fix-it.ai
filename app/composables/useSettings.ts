// Settings composable - model preference only, API key is server-side via env
import { ref, watch, computed } from 'vue'

const STORAGE_KEY = 'fixitai:settings'

export interface AppSettings {
  selectedModel: string
}

const defaultSettings: AppSettings = {
  selectedModel: 'gemini-3-flash-preview'
}

function loadSettings(): AppSettings {
  if (typeof window === 'undefined') return { ...defaultSettings }
  try {
    // Clear old separate model key if it exists
    localStorage.removeItem('fixitai:model')
    const stored = localStorage.getItem(STORAGE_KEY)
    if (stored) {
      const parsed = JSON.parse(stored)
      // If stored model is an old OpenRouter model, reset to default
      const validIds = ['gemini-3-flash-preview', 'gemini-2.5-flash', 'gemma4:31b-cloud', 'qwen3-coder:480b-cloud', 'gpt-oss:120b-cloud']
      if (parsed.selectedModel && !validIds.includes(parsed.selectedModel)) {
        parsed.selectedModel = defaultSettings.selectedModel
      }
      return { ...defaultSettings, ...parsed }
    }
  } catch (e) {
    console.error('Failed to load settings:', e)
  }
  return { ...defaultSettings }
}

const settings = ref<AppSettings>(loadSettings())
const isSettingsOpen = ref(false)

function saveSettings() {
  if (typeof window === 'undefined') return
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings.value))
  } catch (e) {
    console.error('Failed to save settings:', e)
  }
}

watch(settings, saveSettings, { deep: true })

export function useSettings() {
  function setModel(modelId: string) {
    settings.value.selectedModel = modelId
  }

  function openSettings() {
    isSettingsOpen.value = true
  }

  function closeSettings() {
    isSettingsOpen.value = false
  }

  function getModel() {
    return settings.value.selectedModel
  }

  return {
    settings,
    isSettingsOpen,
    setModel,
    openSettings,
    closeSettings,
    getModel
  }
}
