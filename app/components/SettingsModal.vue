<script setup lang="ts">
import { config } from '../config.js'

const { settings, isSettingsOpen, closeSettings, hasUserApiKey } = useSettings()

const apiKeyInput = ref(settings.value.openrouterApiKey)
const showApiKey = ref(false)

// Sync input with settings when modal opens
watch(isSettingsOpen, (open) => {
  if (open) {
    apiKeyInput.value = settings.value.openrouterApiKey
  }
})

function saveAndClose() {
  settings.value.openrouterApiKey = apiKeyInput.value.trim()
  closeSettings()
}

function clearKey() {
  apiKeyInput.value = ''
  settings.value.openrouterApiKey = ''
}

// Mask API key for display
const maskedApiKey = computed(() => {
  const key = apiKeyInput.value
  if (!key || key.length < 10) return key
  return key.substring(0, 6) + '...' + key.substring(key.length - 4)
})
</script>

<template>
  <UModal v-model:open="isSettingsOpen">
    <template #content>
      <div class="p-6 bg-zinc-900 rounded-xl max-w-lg w-full">
        <!-- Header -->
        <div class="flex items-center justify-between mb-6">
          <div class="flex items-center gap-3">
            <div class="w-10 h-10 rounded-lg bg-emerald-500/10 flex items-center justify-center">
              <UIcon name="i-heroicons-cog-6-tooth" class="w-5 h-5 text-emerald-400" />
            </div>
            <div>
              <h2 class="text-lg font-semibold text-zinc-100">Settings</h2>
              <p class="text-sm text-zinc-500">Configure your API key and preferences</p>
            </div>
          </div>
          <UButton
            icon="i-heroicons-x-mark"
            color="neutral"
            variant="ghost"
            size="sm"
            @click="closeSettings"
          />
        </div>

        <!-- API Key Section -->
        <div class="space-y-4">
          <div>
            <label class="block text-sm font-medium text-zinc-300 mb-2">
              OpenRouter API Key
            </label>
            <div class="relative">
              <input
                v-model="apiKeyInput"
                :type="showApiKey ? 'text' : 'password'"
                placeholder="sk-or-v1-..."
                class="w-full bg-zinc-950 text-zinc-200 text-sm rounded-lg px-4 py-3 pr-20 border border-zinc-700 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500/50 transition-all font-mono"
              />
              <div class="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
                <UButton
                  :icon="showApiKey ? 'i-heroicons-eye-slash' : 'i-heroicons-eye'"
                  color="neutral"
                  variant="ghost"
                  size="xs"
                  @click="showApiKey = !showApiKey"
                />
                <UButton
                  v-if="apiKeyInput"
                  icon="i-heroicons-x-mark"
                  color="neutral"
                  variant="ghost"
                  size="xs"
                  @click="clearKey"
                />
              </div>
            </div>
            <p class="mt-2 text-xs text-zinc-500">
              Get your API key from 
              <a 
                href="https://openrouter.ai/keys" 
                target="_blank" 
                class="text-emerald-400 hover:text-emerald-300 underline"
              >
                openrouter.ai/keys
              </a>
            </p>
          </div>

          <!-- Status Indicator -->
          <div class="flex items-center gap-2 p-3 rounded-lg" :class="hasUserApiKey ? 'bg-emerald-500/10' : 'bg-zinc-800'">
            <UIcon 
              :name="hasUserApiKey ? 'i-heroicons-check-circle' : 'i-heroicons-information-circle'" 
              class="w-5 h-5"
              :class="hasUserApiKey ? 'text-emerald-400' : 'text-zinc-400'"
            />
            <span class="text-sm" :class="hasUserApiKey ? 'text-emerald-300' : 'text-zinc-400'">
              {{ hasUserApiKey ? 'Using your API key' : 'Using server API key (if available)' }}
            </span>
          </div>

          <!-- Model Selection -->
          <div>
            <label class="block text-sm font-medium text-zinc-300 mb-2">
              AI Model
            </label>
            <select
              v-model="settings.selectedModel"
              class="w-full bg-zinc-950 text-zinc-200 text-sm rounded-lg px-4 py-3 border border-zinc-700 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500/50 transition-all"
            >
              <option
                v-for="model in config.ai.availableModels"
                :key="model.id"
                :value="model.id"
              >
                {{ model.name }} {{ model.free ? '(Free)' : '' }}
              </option>
            </select>
            <p class="mt-2 text-xs text-zinc-500">
              {{ config.ai.availableModels.find(m => m.id === settings.selectedModel)?.description }}
            </p>
          </div>
        </div>

        <!-- Footer -->
        <div class="flex items-center justify-end gap-3 mt-6 pt-4 border-t border-zinc-800">
          <UButton
            color="neutral"
            variant="ghost"
            @click="closeSettings"
          >
            Cancel
          </UButton>
          <UButton
            color="primary"
            @click="saveAndClose"
          >
            Save Settings
          </UButton>
        </div>
      </div>
    </template>
  </UModal>
</template>
