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
  deleteNode
} = useFileSystem()

const showCreateModal = ref(false)
const createType = ref<'file' | 'folder'>('file')
const createParentId = ref<string | null>(null)
const newItemName = ref('')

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
  </div>
</template>
