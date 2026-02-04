<script setup lang="ts">
import type { FileNode } from '../types'

const { 
  files, 
  activeFileId, 
  setActiveFile, 
  toggleFolder, 
  isFolderExpanded,
  createFile,
  createFolder,
  deleteNode,
  importFiles
} = useFileSystem()

const showCreateModal = ref(false)
const createType = ref<'file' | 'folder'>('file')
const createParentId = ref<string | null>(null)
const newItemName = ref('')

// GitHub import state
const showImportModal = ref(false)
const repoUrl = ref('')
const isImporting = ref(false)
const importError = ref<string | null>(null)
const importProgress = ref('')

function openCreateModal(type: 'file' | 'folder', parentId: string | null = null) {
  createType.value = type
  createParentId.value = parentId
  newItemName.value = ''
  showCreateModal.value = true
}

function handleCreate() {
  if (!newItemName.value.trim()) return
  
  if (createType.value === 'file') {
    const newFile = createFile(newItemName.value.trim(), createParentId.value)
    setActiveFile(newFile.id)
  } else {
    createFolder(newItemName.value.trim(), createParentId.value)
  }
  
  showCreateModal.value = false
  newItemName.value = ''
}

// GitHub import functions
function openImportModal() {
  repoUrl.value = ''
  importError.value = null
  importProgress.value = ''
  showImportModal.value = true
}

async function handleImport() {
  if (!repoUrl.value.trim()) return
  
  isImporting.value = true
  importError.value = null
  importProgress.value = 'Cloning repository...'
  
  try {
    const response = await fetch('/api/import-repo', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ 
        repoUrl: repoUrl.value.trim(),
        maxFiles: 50
      })
    })
    
    if (!response.ok) {
      const error = await response.json()
      throw new Error(error.message || 'Failed to import repository')
    }
    
    importProgress.value = 'Processing files...'
    
    const data = await response.json()
    
    if (data.files && data.files.length > 0) {
      importFiles(data.files)
      importProgress.value = `Imported ${data.files.length} files`
      
      // Close modal after a short delay
      setTimeout(() => {
        showImportModal.value = false
        isImporting.value = false
      }, 1000)
    } else {
      throw new Error('No files found in repository')
    }
  } catch (error: any) {
    console.error('Import error:', error)
    importError.value = error.message || 'Failed to import repository'
    isImporting.value = false
    importProgress.value = ''
  }
}

function getFileIcon(node: FileNode): string {
  if (node.type === 'folder') {
    return isFolderExpanded(node.id) ? 'i-heroicons-folder-open' : 'i-heroicons-folder'
  }
  
  const ext = node.name.split('.').pop()?.toLowerCase()
  const iconMap: Record<string, string> = {
    'js': 'i-heroicons-code-bracket',
    'jsx': 'i-heroicons-code-bracket',
    'ts': 'i-heroicons-code-bracket-square',
    'tsx': 'i-heroicons-code-bracket-square',
    'vue': 'i-heroicons-puzzle-piece',
    'json': 'i-heroicons-document-text',
    'md': 'i-heroicons-document',
    'css': 'i-heroicons-paint-brush',
    'html': 'i-heroicons-globe-alt'
  }
  
  return iconMap[ext || ''] || 'i-heroicons-document'
}

function handleNodeClick(node: FileNode) {
  if (node.type === 'folder') {
    toggleFolder(node.id)
  } else {
    setActiveFile(node.id)
  }
}

function handleDelete(node: FileNode) {
  if (confirm(`Delete ${node.type} "${node.name}"?`)) {
    deleteNode(node.id)
  }
}

// Recursive component for tree rendering
</script>

<template>
  <div class="h-full flex flex-col bg-zinc-900 border-r border-zinc-800">
    <!-- Header -->
    <div class="p-3 border-b border-zinc-800 flex items-center justify-between">
      <h2 class="text-sm font-semibold text-zinc-300">Explorer</h2>
      <div class="flex gap-1">
        <UButton
          icon="i-heroicons-document-plus"
          size="xs"
          color="neutral"
          variant="ghost"
          @click="openCreateModal('file')"
          title="New File"
        />
        <UButton
          icon="i-heroicons-folder-plus"
          size="xs"
          color="neutral"
          variant="ghost"
          @click="openCreateModal('folder')"
          title="New Folder"
        />
      </div>
    </div>

    <!-- Import from GitHub Button -->
    <div class="p-2 border-b border-zinc-800">
      <button
        @click="openImportModal"
        class="w-full flex items-center gap-2 px-3 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 hover:border-zinc-600 transition-all group"
      >
        <UIcon name="i-simple-icons-github" class="w-4 h-4 text-zinc-400 group-hover:text-white transition-colors" />
        <span class="text-xs text-zinc-400 group-hover:text-zinc-200 transition-colors">Import from GitHub</span>
        <UIcon name="i-heroicons-arrow-down-tray" class="w-3 h-3 text-zinc-500 ml-auto" />
      </button>
    </div>

    <!-- File Tree -->
    <div class="flex-1 overflow-y-auto p-2">
      <div v-for="node in files" :key="node.id">
        <FileTreeItem
          :node="node"
          :depth="0"
          :active-id="activeFileId"
          :get-icon="getFileIcon"
          :is-expanded="isFolderExpanded"
          @click="handleNodeClick"
          @delete="handleDelete"
          @create="openCreateModal"
        />
      </div>
    </div>

    <!-- Create Modal -->
    <UModal v-model:open="showCreateModal">
      <template #content>
        <div class="p-4">
          <h3 class="text-lg font-semibold mb-4">
            Create New {{ createType === 'file' ? 'File' : 'Folder' }}
          </h3>
          <UInput
            v-model="newItemName"
            :placeholder="createType === 'file' ? 'filename.js' : 'folder-name'"
            autofocus
            class="mb-4"
            @keyup.enter="handleCreate"
          />
          <div class="flex justify-end gap-2">
            <UButton
              color="neutral"
              variant="ghost"
              @click="showCreateModal = false"
            >
              Cancel
            </UButton>
            <UButton
              color="primary"
              @click="handleCreate"
              :disabled="!newItemName.trim()"
            >
              Create
            </UButton>
          </div>
        </div>
      </template>
    </UModal>

    <!-- Import GitHub Repo Modal -->
    <UModal v-model:open="showImportModal">
      <template #content>
        <div class="p-4 min-w-80">
          <div class="flex items-center gap-2 mb-4">
            <UIcon name="i-simple-icons-github" class="w-5 h-5" />
            <h3 class="text-lg font-semibold">Import from GitHub</h3>
          </div>
          
          <p class="text-sm text-zinc-400 mb-4">
            Enter a GitHub repository URL to import its code files for analysis.
          </p>
          
          <UInput
            v-model="repoUrl"
            placeholder="https://github.com/owner/repo"
            :disabled="isImporting"
            autofocus
            class="mb-3"
            @keyup.enter="handleImport"
          />
          
          <!-- Error message -->
          <div v-if="importError" class="mb-3 p-2 bg-red-900/30 border border-red-800 rounded text-sm text-red-400">
            {{ importError }}
          </div>
          
          <!-- Progress -->
          <div v-if="isImporting" class="mb-3 flex items-center gap-2 text-sm text-zinc-400">
            <UIcon name="i-heroicons-arrow-path" class="w-4 h-4 animate-spin" />
            {{ importProgress }}
          </div>
          
          <div class="flex justify-end gap-2">
            <UButton
              color="neutral"
              variant="ghost"
              @click="showImportModal = false"
              :disabled="isImporting"
            >
              Cancel
            </UButton>
            <UButton
              color="primary"
              @click="handleImport"
              :disabled="!repoUrl.trim() || isImporting"
              :loading="isImporting"
            >
              <UIcon name="i-heroicons-arrow-down-tray" class="w-4 h-4 mr-1" />
              Import
            </UButton>
          </div>
          
          <p class="text-xs text-zinc-500 mt-4">
            Note: Only code files will be imported. Large files, lock files, and node_modules are excluded.
          </p>
        </div>
      </template>
    </UModal>
  </div>
</template>
