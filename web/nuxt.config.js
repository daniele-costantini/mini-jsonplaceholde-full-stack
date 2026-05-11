export default defineNuxtConfig({
  ssr: false,

  future: {
      compatibilityVersion: 4
  },

  css: ['~/assets/stile.css'],

  vite: {
      server: {
          proxy: {
              '/api': {
                  target: 'http://127.0.0.1:3000',
                  changeOrigin: true
              }
          }
      }
  },

  compatibilityDate: '2026-05-11'
})