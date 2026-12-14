import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  // Relative base so the app works on any GitHub Pages repo URL (user.github.io/repo/)
  base: './',
  plugins: [react(), tailwindcss()],
})
