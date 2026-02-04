// Settings composable for API key and preferences management
import { ref, watch } from 'vue'

const STORAGE_KEY = 'coderoko:settings'

export interface AppSettings {
  openrouterApiKey: string
  selectedModel: string
}

const defaultSettings: AppSettings = {
  openrouterApiKey: '',
  selectedModel: 'google/gemini-2.5-flash-lite'
}

// Load settings from localStorage
function loadSettings(): AppSettings {
  if (typeof window === 'undefined') {
    return { ...defaultSettings }
  }
  
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    if (stored) {
      const parsed = JSON.parse(stored)
      return { ...defaultSettings, ...parsed }
    }
  } catch (e) {
    console.error('Failed to load settings:', e)
  }
  
  return { ...defaultSettings }
}

// Global state (singleton)
const settings = ref<AppSettings>(loadSettings())
const isSettingsOpen = ref(false)

// Save settings to localStorage
function saveSettings() {
  if (typeof window === 'undefined') return
  
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings.value))
  } catch (e) {
    console.error('Failed to save settings:', e)
  }
}

// Watch for changes and auto-save
watch(settings, saveSettings, { deep: true })

export function useSettings() {
  // Check if user has set their own API key
  const hasUserApiKey = computed(() => !!settings.value.openrouterApiKey)
  
  // Actions
  function setApiKey(apiKey: string) {
    settings.value.openrouterApiKey = apiKey.trim()
  }
  
  function setModel(modelId: string) {
    settings.value.selectedModel = modelId
  }
  
  function openSettings() {
    isSettingsOpen.value = true
  }
  
  function closeSettings() {
    isSettingsOpen.value = false
  }
  
  function clearApiKey() {
    settings.value.openrouterApiKey = ''
  }
  
  function getApiKey() {
    return settings.value.openrouterApiKey
  }
  
  function getModel() {
    return settings.value.selectedModel
  }
  
  return {
    settings,
    isSettingsOpen,
    hasUserApiKey,
    setApiKey,
    setModel,
    openSettings,
    closeSettings,
    clearApiKey,
    getApiKey,
    getModel
  }
}
