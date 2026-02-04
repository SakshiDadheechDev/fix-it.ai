<script setup lang="ts">
import type { FileNode } from '../types'

const props = defineProps<{
  node: FileNode
  depth: number
  activeId: string | null
  getIcon: (node: FileNode) => string
  isExpanded: (id: string) => boolean
}>()

const emit = defineEmits<{
  click: [node: FileNode]
  delete: [node: FileNode]
  create: [type: 'file' | 'folder', parentId: string | null]
}>()

const showContextMenu = ref(false)
const contextMenuPosition = ref({ x: 0, y: 0 })

const isActive = computed(() => props.node.id === props.activeId)
const isFolder = computed(() => props.node.type === 'folder')
const expanded = computed(() => isFolder.value && props.isExpanded(props.node.id))

function handleContextMenu(e: MouseEvent) {
  e.preventDefault()
  showContextMenu.value = true
  contextMenuPosition.value = { x: e.clientX, y: e.clientY }
}

function closeContextMenu() {
  showContextMenu.value = false
}
</script>

<template>
  <div>
    <!-- Node Item -->
    <div
      class="flex items-center gap-2 px-2 py-1 rounded cursor-pointer group text-sm transition-colors"
      :class="[
        isActive ? 'bg-emerald-600/20 text-emerald-400' : 'text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200'
      ]"
      :style="{ paddingLeft: `${depth * 12 + 8}px` }"
      @click="emit('click', node)"
      @contextmenu="handleContextMenu"
    >
      <!-- Expand/Collapse Arrow for Folders -->
      <UIcon
        v-if="isFolder"
        :name="expanded ? 'i-heroicons-chevron-down' : 'i-heroicons-chevron-right'"
        class="w-3 h-3 text-zinc-500"
      />
      <span v-else class="w-3" />

      <!-- File/Folder Icon -->
      <UIcon
        :name="getIcon(node)"
        class="w-4 h-4"
        :class="isFolder ? 'text-amber-500' : 'text-zinc-400'"
      />

      <!-- Name -->
      <span class="truncate flex-1">{{ node.name }}</span>

      <!-- Actions (visible on hover) -->
      <div class="hidden group-hover:flex gap-1">
        <UButton
          v-if="isFolder"
          icon="i-heroicons-document-plus"
          size="xs"
          color="neutral"
          variant="ghost"
          class="!p-0.5"
          @click.stop="emit('create', 'file', node.id)"
        />
        <UButton
          icon="i-heroicons-trash"
          size="xs"
          color="neutral"
          variant="ghost"
          class="!p-0.5 hover:text-red-400"
          @click.stop="emit('delete', node)"
        />
      </div>
    </div>

    <!-- Children (for folders) -->
    <div v-if="isFolder && expanded && node.children">
      <FileTreeItem
        v-for="child in node.children"
        :key="child.id"
        :node="child"
        :depth="depth + 1"
        :active-id="activeId"
        :get-icon="getIcon"
        :is-expanded="isExpanded"
        @click="emit('click', $event)"
        @delete="emit('delete', $event)"
        @create="emit('create', $event, node.id)"
      />
    </div>
  </div>
</template>
