<script setup lang="ts">
import { config } from '../config.js'

const { settings, isSettingsOpen, closeSettings, setModel } = useSettings()
</script>

<template>
  <UModal v-model:open="isSettingsOpen">
    <template #content>
      <div class="p-6 bg-zinc-900 rounded-xl max-w-lg w-full">
        <!-- Header -->
        <div class="flex items-center justify-between mb-6">
          <div class="flex items-center gap-3">
            <div class="w-10 h-10 rounded-lg bg-zinc-800 flex items-center justify-center">
              <UIcon name="i-heroicons-cog-6-tooth" class="w-5 h-5 text-zinc-400" />
            </div>
            <div>
              <h2 class="text-lg font-semibold text-zinc-100">Settings</h2>
              <p class="text-sm text-zinc-500">Model preferences</p>
            </div>
          </div>
          <UButton icon="i-heroicons-x-mark" color="neutral" variant="ghost" size="sm" @click="closeSettings" />
        </div>

        <!-- Model Selection -->
        <div class="space-y-3">
          <label class="block text-sm font-medium text-zinc-300">AI Model</label>
          <div class="space-y-2">
            <button
              v-for="m in config.ai.availableModels"
              :key="m.id"
              @click="setModel(m.id)"
              class="w-full text-left px-4 py-3 rounded-lg border transition-colors"
              :class="settings.selectedModel === m.id
                ? 'border-zinc-500 bg-zinc-800 text-zinc-100'
                : 'border-zinc-700 bg-zinc-950 text-zinc-400 hover:border-zinc-600'"
            >
              <div class="flex items-center justify-between">
                <span class="text-sm font-medium">{{ m.name }}</span>
                <UIcon v-if="settings.selectedModel === m.id" name="i-heroicons-check" class="w-4 h-4 text-zinc-300" />
              </div>
              <p class="text-xs text-zinc-500 mt-0.5">{{ m.description }}</p>
            </button>
          </div>

          <p class="text-xs text-zinc-600 pt-2">
            API key is configured server-side via environment variable.
          </p>
        </div>

        <!-- Footer -->
        <div class="flex justify-end mt-6 pt-4 border-t border-zinc-800">
          <UButton color="primary" @click="closeSettings">Done</UButton>
        </div>
      </div>
    </template>
  </UModal>
</template>
