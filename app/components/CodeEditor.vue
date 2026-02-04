<script setup lang="ts">
import { Codemirror } from 'vue-codemirror'
import { javascript } from '@codemirror/lang-javascript'
import { json } from '@codemirror/lang-json'
import { html } from '@codemirror/lang-html'
import { css } from '@codemirror/lang-css'
import { oneDark } from '@codemirror/theme-one-dark'

const { activeFile, updateFileContent } = useFileSystem()
const { getIssuesByFile } = useAnalysis()

// Get language extension based on file type
function getLanguageExtension(filename: string) {
  const ext = filename.split('.').pop()?.toLowerCase()
  
  switch (ext) {
    case 'js':
    case 'jsx':
      return javascript()
    case 'ts':
    case 'tsx':
      return javascript({ typescript: true })
    case 'json':
      return json()
    case 'html':
    case 'vue':
      return html()
    case 'css':
      return css()
    default:
      return javascript()
  }
}

// Build extensions array based on active file
const extensions = computed(() => {
  if (!activeFile.value) return [oneDark]
  
  const langExt = getLanguageExtension(activeFile.value.name)
  return [langExt, oneDark]
})

// Local content ref for v-model - use a computed key to force re-render
const editorKey = computed(() => activeFile.value?.id || 'no-file')

// Local content ref for v-model
const editorContent = ref('')

// Watch for file changes and update content
watch(() => activeFile.value?.id, () => {
  if (activeFile.value) {
    editorContent.value = activeFile.value.content || ''
  }
}, { immediate: true })

// Handle content change
function handleChange(value: string) {
  if (activeFile.value && value !== activeFile.value.content) {
    updateFileContent(activeFile.value.id, value)
  }
}

// Get issues for current file
const currentFileIssues = computed(() => {
  if (!activeFile.value) return []
  const { getFilePath } = useFileSystem()
  const path = getFilePath(activeFile.value.id)
  if (!path) return []
  return getIssuesByFile(path)
})
</script>

<template>
  <div class="h-full flex flex-col bg-zinc-950 overflow-hidden">
    <!-- File Header -->
    <div v-if="activeFile" class="px-4 py-2 border-b border-zinc-800 flex items-center gap-2 flex-shrink-0">
      <UIcon name="i-heroicons-document" class="w-4 h-4 text-zinc-500" />
      <span class="text-sm text-zinc-300">{{ activeFile.name }}</span>
      <UBadge
        v-if="currentFileIssues.length > 0"
        :label="`${currentFileIssues.length} issues`"
        color="warning"
        size="xs"
      />
    </div>

    <!-- Editor Content -->
    <div v-if="activeFile" class="flex-1 min-h-0 overflow-hidden editor-wrapper">
      <ClientOnly>
        <Codemirror
          :key="editorKey"
          v-model="editorContent"
          placeholder="Code goes here..."
          :autofocus="true"
          :indent-with-tab="true"
          :tab-size="2"
          :extensions="extensions"
          @change="handleChange"
        />
        <template #fallback>
          <div class="flex items-center justify-center h-full">
            <UIcon name="i-heroicons-arrow-path" class="w-6 h-6 animate-spin text-zinc-500" />
          </div>
        </template>
      </ClientOnly>
    </div>

    <!-- No File Selected -->
    <div v-else class="flex-1 flex items-center justify-center">
      <div class="text-center text-zinc-500">
        <UIcon name="i-heroicons-document" class="w-16 h-16 mx-auto mb-4 opacity-50" />
        <p class="text-lg">No file selected</p>
        <p class="text-sm mt-1">Select a file from the explorer to start editing</p>
      </div>
    </div>
  </div>
</template>

<style scoped>
.editor-wrapper {
  display: flex;
  flex-direction: column;
}

.editor-wrapper :deep(.v-codemirror) {
  height: 100%;
  flex: 1;
  min-height: 0;
}

.editor-wrapper :deep(.cm-editor) {
  height: 100%;
  font-size: 14px;
}

.editor-wrapper :deep(.cm-scroller) {
  font-family: 'JetBrains Mono', 'Fira Code', 'SF Mono', Consolas, monospace;
  overflow: auto;
}

.editor-wrapper :deep(.cm-gutters) {
  background-color: #18181b;
  border-right: 1px solid #27272a;
}
</style>
