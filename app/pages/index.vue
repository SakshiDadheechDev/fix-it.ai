<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import { config } from '../config.js'

// Dot matrix background
const canvasRef = ref<HTMLCanvasElement | null>(null)
let animationId: number | null = null

onMounted(() => {
  const canvas = canvasRef.value
  if (!canvas) return
  
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  
  // Set canvas size
  const resizeCanvas = () => {
    canvas.width = window.innerWidth
    canvas.height = window.innerHeight
  }
  resizeCanvas()
  window.addEventListener('resize', resizeCanvas)
  
  // Dot configuration
  const dotSpacing = 30
  const baseDotSize = 1
  const maxDotSize = 2.5
  
  // Create dots array with random phases
  interface Dot {
    x: number
    y: number
    phase: number
    speed: number
  }
  
  const dots: Dot[] = []
  
  const initDots = () => {
    dots.length = 0
    const cols = Math.ceil(canvas.width / dotSpacing) + 1
    const rows = Math.ceil(canvas.height / dotSpacing) + 1
    
    for (let i = 0; i < cols; i++) {
      for (let j = 0; j < rows; j++) {
        dots.push({
          x: i * dotSpacing,
          y: j * dotSpacing,
          phase: Math.random() * Math.PI * 2,
          speed: 0.02 + Math.random() * 0.02
        })
      }
    }
  }
  
  initDots()
  window.addEventListener('resize', initDots)
  
  // Animation loop
  let time = 0
  const animate = () => {
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    
    dots.forEach(dot => {
      // Calculate pulsing effect
      const pulse = Math.sin(time * dot.speed + dot.phase)
      const size = baseDotSize + (pulse + 1) * 0.5 * (maxDotSize - baseDotSize)
      const alpha = 0.15 + (pulse + 1) * 0.15
      
      // Draw dot with emerald glow
      ctx.beginPath()
      ctx.arc(dot.x, dot.y, size, 0, Math.PI * 2)
      ctx.fillStyle = `rgba(52, 211, 153, ${alpha})` // emerald-400
      ctx.fill()
    })
    
    time += 1
    animationId = requestAnimationFrame(animate)
  }
  
  animate()
  
  onUnmounted(() => {
    if (animationId) cancelAnimationFrame(animationId)
    window.removeEventListener('resize', resizeCanvas)
    window.removeEventListener('resize', initDots)
  })
})

// Features list
const features = [
  {
    icon: 'i-heroicons-bug-ant',
    title: 'Bug Detection',
    description: 'Find logic errors, null pointers, race conditions, and off-by-one errors before they hit production.',
    color: 'text-red-400'
  },
  {
    icon: 'i-heroicons-shield-check',
    title: 'Security Analysis',
    description: 'Identify XSS, SQL injection, sensitive data exposure, and insecure coding practices.',
    color: 'text-yellow-400'
  },
  {
    icon: 'i-heroicons-bolt',
    title: 'Performance Issues',
    description: 'Detect inefficient algorithms, memory leaks, N+1 queries, and unnecessary operations.',
    color: 'text-blue-400'
  },
  {
    icon: 'i-heroicons-code-bracket',
    title: 'Code Style',
    description: 'Check naming conventions, code organization, and best practices for cleaner code.',
    color: 'text-purple-400'
  },
  {
    icon: 'i-heroicons-check-badge',
    title: 'Type Safety',
    description: 'Find type-related issues, any types, and missing type checks in TypeScript code.',
    color: 'text-cyan-400'
  },
  {
    icon: 'i-heroicons-wrench-screwdriver',
    title: 'Auto-Fix',
    description: 'Let AI automatically fix issues with one click. Review changes before applying.',
    color: 'text-emerald-400'
  }
]

// How it works steps
const steps = [
  { number: '01', title: 'Add Your Code', description: 'Create or paste your code files into the virtual file system' },
  { number: '02', title: 'Analyze', description: 'Click "Analyze All" to scan for bugs, security issues, and more' },
  { number: '03', title: 'Review Issues', description: 'See detailed reports with severity levels and suggestions' },
  { number: '04', title: 'Apply Fixes', description: 'Let AI fix issues automatically or apply changes manually' }
]
</script>

<template>
  <div class="min-h-screen bg-zinc-950 text-zinc-100 relative">
    <!-- Dot Matrix Background -->
    <canvas
      ref="canvasRef"
      class="fixed inset-0 pointer-events-none z-0"
    />
    
    <!-- Content wrapper with z-index above canvas -->
    <div class="relative z-10">
    <!-- Navigation -->
    <nav class="fixed top-0 left-0 right-0 z-50 bg-zinc-950/80 backdrop-blur-lg border-b border-zinc-800/50">
      <div class="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
        <div class="flex items-center gap-2">
          <UIcon name="i-heroicons-code-bracket-square" class="w-7 h-7 text-emerald-400" />
          <span class="text-xl font-bold">CodeRoko</span>
        </div>
        <div class="flex items-center gap-4">
          <UButton
            to="https://github.com"
            target="_blank"
            icon="i-simple-icons-github"
            color="neutral"
            variant="ghost"
            size="sm"
          />
          <UButton
            to="/app"
            color="primary"
            size="sm"
          >
            Launch App
          </UButton>
        </div>
      </div>
    </nav>

    <!-- Hero Section -->
    <section class="pt-32 pb-20 px-6">
      <div class="max-w-4xl mx-auto text-center">
        <!-- Badge -->
        <div class="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 mb-8">
          <span class="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
          <span class="text-sm text-emerald-400">Powered by AI</span>
        </div>

        <!-- Headline -->
        <h1 class="text-5xl md:text-6xl font-bold leading-tight mb-6">
          Find bugs before
          <br />
          <span class="text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 to-cyan-400">
            your users do
          </span>
        </h1>

        <!-- Subheadline -->
        <p class="text-xl text-zinc-400 max-w-2xl mx-auto mb-10">
          AI-powered code analysis that catches bugs, security vulnerabilities, and performance issues in seconds. No setup required.
        </p>

        <!-- CTA Buttons -->
        <div class="flex flex-col sm:flex-row items-center justify-center gap-4">
          <UButton
            to="/app"
            size="xl"
            color="primary"
            class="px-8"
          >
            <UIcon name="i-heroicons-play" class="w-5 h-5 mr-2" />
            Start Analyzing
          </UButton>
          <UButton
            to="#features"
            size="xl"
            color="neutral"
            variant="outline"
            class="px-8"
          >
            Learn More
          </UButton>
        </div>

        <!-- Stats -->
        <div class="flex items-center justify-center gap-8 mt-16 text-sm">
          <div class="text-center">
            <div class="text-2xl font-bold text-zinc-100">5+</div>
            <div class="text-zinc-500">Issue Categories</div>
          </div>
          <div class="w-px h-10 bg-zinc-800"></div>
          <div class="text-center">
            <div class="text-2xl font-bold text-zinc-100">Free</div>
            <div class="text-zinc-500">AI Models</div>
          </div>
          <div class="w-px h-10 bg-zinc-800"></div>
          <div class="text-center">
            <div class="text-2xl font-bold text-zinc-100">Instant</div>
            <div class="text-zinc-500">Results</div>
          </div>
        </div>
      </div>
    </section>

    <!-- Code Preview Section -->
    <section class="py-16 px-6">
      <div class="max-w-5xl mx-auto">
        <div class="relative rounded-2xl overflow-hidden border border-zinc-800 bg-zinc-900 shadow-2xl shadow-emerald-500/5">
          <!-- Window Header -->
          <div class="h-10 bg-zinc-800 flex items-center px-4 gap-2">
            <div class="w-3 h-3 rounded-full bg-red-500"></div>
            <div class="w-3 h-3 rounded-full bg-yellow-500"></div>
            <div class="w-3 h-3 rounded-full bg-green-500"></div>
            <span class="ml-4 text-sm text-zinc-500">CodeRoko - AI Code Analysis</span>
          </div>
          <!-- Mock App Preview -->
          <div class="h-80 md:h-96 flex">
            <!-- Sidebar Mock -->
            <div class="w-48 bg-zinc-900 border-r border-zinc-800 p-3">
              <div class="text-xs text-zinc-500 mb-2">FILES</div>
              <div class="space-y-1">
                <div class="flex items-center gap-2 px-2 py-1 rounded bg-zinc-800 text-sm text-zinc-300">
                  <UIcon name="i-heroicons-document-text" class="w-4 h-4 text-yellow-400" />
                  index.js
                </div>
                <div class="flex items-center gap-2 px-2 py-1 rounded text-sm text-zinc-500">
                  <UIcon name="i-heroicons-document-text" class="w-4 h-4 text-blue-400" />
                  api.ts
                </div>
                <div class="flex items-center gap-2 px-2 py-1 rounded text-sm text-zinc-500">
                  <UIcon name="i-heroicons-document-text" class="w-4 h-4 text-green-400" />
                  utils.js
                </div>
              </div>
            </div>
            <!-- Editor Mock -->
            <div class="flex-1 bg-zinc-950 p-4 font-mono text-sm overflow-hidden">
              <div class="text-zinc-600">1</div>
              <div class="flex">
                <span class="text-zinc-600 w-6">2</span>
                <span class="text-purple-400">function</span>
                <span class="text-blue-400 ml-2">fetchUser</span>
                <span class="text-zinc-300">(id) {</span>
              </div>
              <div class="flex items-center">
                <span class="text-zinc-600 w-6">3</span>
                <span class="text-zinc-300 ml-4">const user = </span>
                <span class="text-purple-400">await</span>
                <span class="text-zinc-300"> api.get(</span>
                <span class="text-emerald-400">'/users/'</span>
                <span class="text-zinc-300"> + id)</span>
                <span class="ml-2 px-1.5 py-0.5 text-xs bg-red-500/20 text-red-400 rounded">SQL Injection Risk</span>
              </div>
              <div class="flex">
                <span class="text-zinc-600 w-6">4</span>
                <span class="text-zinc-300 ml-4">return user.data</span>
                <span class="ml-2 px-1.5 py-0.5 text-xs bg-yellow-500/20 text-yellow-400 rounded">Missing null check</span>
              </div>
              <div class="flex">
                <span class="text-zinc-600 w-6">5</span>
                <span class="text-zinc-300">}</span>
              </div>
            </div>
            <!-- Chat Mock -->
            <div class="w-64 bg-zinc-900 border-l border-zinc-800 p-3 flex flex-col">
              <div class="text-xs text-zinc-500 mb-3">AI ANALYSIS</div>
              <div class="flex-1 space-y-2 overflow-hidden">
                <div class="bg-zinc-800 rounded-lg px-3 py-2 text-xs">
                  <div class="flex items-center gap-1 text-red-400 mb-1">
                    <UIcon name="i-heroicons-exclamation-triangle" class="w-3 h-3" />
                    Critical
                  </div>
                  <p class="text-zinc-400">SQL injection vulnerability on line 3</p>
                </div>
                <div class="bg-zinc-800 rounded-lg px-3 py-2 text-xs">
                  <div class="flex items-center gap-1 text-yellow-400 mb-1">
                    <UIcon name="i-heroicons-exclamation-circle" class="w-3 h-3" />
                    Warning
                  </div>
                  <p class="text-zinc-400">user.data may be undefined</p>
                </div>
              </div>
              <UButton color="primary" size="xs" class="mt-3">
                <UIcon name="i-heroicons-wrench" class="w-3 h-3 mr-1" />
                Fix All Issues
              </UButton>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- Features Section -->
    <section id="features" class="py-20 px-6">
      <div class="max-w-6xl mx-auto">
        <div class="text-center mb-16">
          <h2 class="text-3xl md:text-4xl font-bold mb-4">
            Everything you need to ship
            <span class="text-emerald-400">quality code</span>
          </h2>
          <p class="text-zinc-400 max-w-2xl mx-auto">
            Comprehensive analysis across multiple categories to catch issues before they become problems.
          </p>
        </div>

        <div class="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          <div
            v-for="feature in features"
            :key="feature.title"
            class="p-6 rounded-2xl bg-zinc-900/50 border border-zinc-800 hover:border-zinc-700 transition-colors"
          >
            <div class="w-12 h-12 rounded-xl bg-zinc-800 flex items-center justify-center mb-4">
              <UIcon :name="feature.icon" class="w-6 h-6" :class="feature.color" />
            </div>
            <h3 class="text-lg font-semibold mb-2">{{ feature.title }}</h3>
            <p class="text-sm text-zinc-400">{{ feature.description }}</p>
          </div>
        </div>
      </div>
    </section>

    <!-- How It Works -->
    <section class="py-20 px-6 bg-zinc-900/30">
      <div class="max-w-4xl mx-auto">
        <div class="text-center mb-16">
          <h2 class="text-3xl md:text-4xl font-bold mb-4">
            How it works
          </h2>
          <p class="text-zinc-400">
            Get started in seconds. No account required.
          </p>
        </div>

        <div class="grid md:grid-cols-2 gap-8">
          <div
            v-for="step in steps"
            :key="step.number"
            class="flex gap-4"
          >
            <div class="text-4xl font-bold text-emerald-400/20">{{ step.number }}</div>
            <div>
              <h3 class="text-lg font-semibold mb-1">{{ step.title }}</h3>
              <p class="text-sm text-zinc-400">{{ step.description }}</p>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- CTA Section -->
    <section class="py-20 px-6">
      <div class="max-w-3xl mx-auto text-center">
        <h2 class="text-3xl md:text-4xl font-bold mb-4">
          Ready to write better code?
        </h2>
        <p class="text-zinc-400 mb-8">
          Start analyzing your code for free. No signup, no credit card.
        </p>
        <UButton
          to="/app"
          size="xl"
          color="primary"
          class="px-10"
        >
          <UIcon name="i-heroicons-rocket-launch" class="w-5 h-5 mr-2" />
          Launch CodeRoko
        </UButton>
      </div>
    </section>

    <!-- Footer -->
    <footer class="py-8 px-6 border-t border-zinc-800">
      <div class="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
        <div class="flex items-center gap-2 text-zinc-500">
          <UIcon name="i-heroicons-code-bracket-square" class="w-5 h-5" />
          <span>CodeRoko v{{ config.app.version }}</span>
        </div>
        <div class="flex items-center gap-6 text-sm text-zinc-500">
          <a href="https://github.com" target="_blank" class="hover:text-zinc-300 transition-colors">GitHub</a>
          <span>Built with Nuxt & AI</span>
        </div>
      </div>
    </footer>
    </div>
  </div>
</template>
