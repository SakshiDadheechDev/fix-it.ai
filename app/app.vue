<template>
  <div>
    <NuxtRouteAnnouncer />
    <UApp>
      <NuxtPage />
    </UApp>
  </div>
</template>

<script setup lang="ts">
// Force dark mode
useColorMode().preference = 'dark'
</script>

<style>
/* Global styles for CodeRoko */
html, body, #__nuxt {
  height: 100%;
  margin: 0;
  padding: 0;
  background-color: #09090b; /* zinc-950 */
}

/* Custom scrollbar styles */
::-webkit-scrollbar {
  width: 8px;
  height: 8px;
}

::-webkit-scrollbar-track {
  background: #18181b; /* zinc-900 */
}

::-webkit-scrollbar-thumb {
  background: #3f3f46; /* zinc-700 */
  border-radius: 4px;
}

::-webkit-scrollbar-thumb:hover {
  background: #52525b; /* zinc-600 */
}

/* Code editor font */
.font-mono {
  font-family: 'JetBrains Mono', 'Fira Code', 'SF Mono', Consolas, monospace;
}
</style>
