<script setup lang="ts">
interface Props {
  minWidth?: number
  maxWidth?: number
  defaultWidth?: number
  storageKey?: string
  position?: 'left' | 'right'
}

const props = withDefaults(defineProps<Props>(), {
  minWidth: 320,
  maxWidth: 600,
  defaultWidth: 400,
  storageKey: 'sidebar-width',
  position: 'left'
})

const width = ref(props.defaultWidth)
const isResizing = ref(false)

// Load saved width from localStorage
onMounted(() => {
  const savedWidth = localStorage.getItem(props.storageKey)
  if (savedWidth) {
    const parsed = parseInt(savedWidth, 10)
    if (!isNaN(parsed) && parsed >= props.minWidth && parsed <= props.maxWidth) {
      width.value = parsed
    }
  }
})

// Save width to localStorage when it changes
watch(width, (newWidth) => {
  localStorage.setItem(props.storageKey, String(newWidth))
})

// Handle resize start
function startResize(e: MouseEvent) {
  e.preventDefault()
  isResizing.value = true
  document.body.style.cursor = 'col-resize'
  document.body.style.userSelect = 'none'
  
  document.addEventListener('mousemove', handleResize)
  document.addEventListener('mouseup', stopResize)
}

// Handle resize move
function handleResize(e: MouseEvent) {
  if (!isResizing.value) return
  
  let newWidth: number
  if (props.position === 'left') {
    newWidth = e.clientX
  } else {
    newWidth = window.innerWidth - e.clientX
  }
  
  // Clamp to min/max
  newWidth = Math.max(props.minWidth, Math.min(props.maxWidth, newWidth))
  width.value = newWidth
}

// Handle resize end
function stopResize() {
  isResizing.value = false
  document.body.style.cursor = ''
  document.body.style.userSelect = ''
  
  document.removeEventListener('mousemove', handleResize)
  document.removeEventListener('mouseup', stopResize)
}

// Cleanup on unmount
onUnmounted(() => {
  document.removeEventListener('mousemove', handleResize)
  document.removeEventListener('mouseup', stopResize)
})
</script>

<template>
  <div
    class="relative h-full flex-shrink-0"
    :style="{ width: `${width}px` }"
  >
    <!-- Content -->
    <div class="h-full overflow-hidden">
      <slot />
    </div>
    
    <!-- Resize Handle -->
    <div
      class="absolute top-0 h-full w-1 cursor-col-resize z-50 group"
      :class="position === 'left' ? 'right-0' : 'left-0'"
      @mousedown="startResize"
    >
      <!-- Visual indicator -->
      <div 
        class="absolute inset-y-0 w-1 transition-colors"
        :class="[
          position === 'left' ? 'right-0' : 'left-0',
          isResizing ? 'bg-emerald-500' : 'bg-transparent group-hover:bg-emerald-500/50'
        ]"
      />
    </div>
    
    <!-- Resize overlay to prevent iframe/content interference -->
    <div
      v-if="isResizing"
      class="fixed inset-0 z-40"
    />
  </div>
</template>
