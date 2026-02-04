<script setup lang="ts">
import { marked } from 'marked'

interface Props {
  content: string
}

const props = defineProps<Props>()

// Configure marked for better code block handling
marked.setOptions({
  gfm: true,
  breaks: true
})

// Render markdown to HTML
const renderedHtml = computed(() => {
  if (!props.content) return ''
  try {
    return marked.parse(props.content) as string
  } catch (e) {
    console.error('Markdown parse error:', e)
    return props.content
  }
})
</script>

<template>
  <div class="markdown-content" v-html="renderedHtml" />
</template>

<style scoped>
.markdown-content {
  color: #e4e4e7;
  line-height: 1.6;
  font-size: 0.875rem;
}

.markdown-content :deep(h1),
.markdown-content :deep(h2),
.markdown-content :deep(h3),
.markdown-content :deep(h4) {
  color: #f4f4f5;
  font-weight: 600;
  margin-top: 1rem;
  margin-bottom: 0.5rem;
}

.markdown-content :deep(h1) { font-size: 1.25rem; }
.markdown-content :deep(h2) { font-size: 1.125rem; }
.markdown-content :deep(h3) { font-size: 1rem; }

.markdown-content :deep(p) {
  margin: 0.5rem 0;
}

.markdown-content :deep(ul),
.markdown-content :deep(ol) {
  margin: 0.5rem 0;
  padding-left: 1.25rem;
}

.markdown-content :deep(li) {
  margin: 0.25rem 0;
}

.markdown-content :deep(ul) {
  list-style-type: disc;
}

.markdown-content :deep(ol) {
  list-style-type: decimal;
}

.markdown-content :deep(code) {
  background-color: #27272a;
  color: #34d399;
  padding: 0.125rem 0.375rem;
  border-radius: 0.25rem;
  font-size: 0.75rem;
  font-family: ui-monospace, monospace;
}

.markdown-content :deep(pre) {
  background-color: #09090b;
  border: 1px solid #27272a;
  border-radius: 0.5rem;
  padding: 0.75rem;
  margin: 0.75rem 0;
  overflow-x: auto;
}

.markdown-content :deep(pre code) {
  background-color: transparent;
  padding: 0;
  color: #d4d4d8;
}

.markdown-content :deep(blockquote) {
  border-left: 2px solid #10b981;
  padding-left: 0.75rem;
  margin: 0.5rem 0;
  color: #a1a1aa;
  font-style: italic;
}

.markdown-content :deep(a) {
  color: #34d399;
  text-decoration: underline;
}

.markdown-content :deep(a:hover) {
  color: #6ee7b7;
}

.markdown-content :deep(strong) {
  font-weight: 600;
  color: #f4f4f5;
}

.markdown-content :deep(em) {
  font-style: italic;
}

.markdown-content :deep(hr) {
  border-color: #3f3f46;
  margin: 1rem 0;
}

.markdown-content :deep(table) {
  width: 100%;
  margin: 0.75rem 0;
  border-collapse: collapse;
}

.markdown-content :deep(th),
.markdown-content :deep(td) {
  border: 1px solid #3f3f46;
  padding: 0.5rem;
  text-align: left;
}

.markdown-content :deep(th) {
  background-color: #27272a;
  font-weight: 600;
}

.markdown-content :deep(img) {
  max-width: 100%;
  border-radius: 0.25rem;
}
</style>
