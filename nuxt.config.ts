// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: true },
  modules: ['@nuxt/ui'],
  
  // Disable SSR - this app is primarily client-side with 
  // localStorage, CodeMirror, and AI chat that don't need SSR
  ssr: false,
  
  // Include Tailwind CSS
  css: ['~/assets/css/main.css'],
  
  // Runtime config for API keys
  // Nuxt automatically maps NUXT_OPENROUTER_API_KEY env var to this
  runtimeConfig: {
    openrouterApiKey: ''
  },

  // Enable dark mode by default
  colorMode: {
    preference: 'dark'
  }
})