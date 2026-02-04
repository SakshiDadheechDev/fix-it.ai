<script setup lang="ts">
const features = ['Bugs', 'Security', 'Performance', 'Types']
</script>

<template>
  <div class="min-h-screen bg-zinc-950 text-zinc-100 flex flex-col">
    <!-- Nav -->
    <nav class="px-6 py-5 flex items-center justify-between max-w-5xl mx-auto w-full">
      <span class="text-sm font-medium tracking-tight">FixItAI</span>
      <NuxtLink 
        to="/app" 
        class="text-sm text-zinc-400 hover:text-zinc-100 transition-colors"
      >
        Open App
      </NuxtLink>
    </nav>

    <!-- Main -->
    <main class="flex-1 flex flex-col items-center justify-center px-6 -mt-16">
      <div class="max-w-xl text-center">
        <!-- Headline -->
        <h1 class="text-4xl sm:text-5xl font-medium tracking-tight leading-[1.1] mb-4">
          AI code analysis<br />
          <span class="text-zinc-500">that actually works</span>
        </h1>

        <!-- Subtext -->
        <p class="text-zinc-500 text-lg mb-8">
          Find and fix issues in your code. No setup required.
        </p>

        <!-- CTA -->
        <NuxtLink
          to="/app"
          class="inline-flex items-center gap-2 bg-zinc-100 text-zinc-900 px-5 py-2.5 rounded-full text-sm font-medium hover:bg-white transition-colors"
        >
          Start analyzing
          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 8l4 4m0 0l-4 4m4-4H3" />
          </svg>
        </NuxtLink>

        <!-- Tags -->
        <div class="flex items-center justify-center gap-3 mt-12">
          <span 
            v-for="feature in features" 
            :key="feature"
            class="text-xs text-zinc-600 px-3 py-1 rounded-full border border-zinc-800"
          >
            {{ feature }}
          </span>
        </div>
      </div>
    </main>

    <!-- Footer -->
    <footer class="px-6 py-5 text-center">
      <p class="text-xs text-zinc-600">
        Paste code or import from GitHub. Analysis powered by LLMs.
      </p>
    </footer>
  </div>
</template>
