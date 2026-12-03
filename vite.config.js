import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Su GitHub Pages il sito viene servito da /scacchi-react/; in locale da /.
// https://vite.dev/config/
export default defineConfig({
  base: process.env.GITHUB_ACTIONS ? '/scacchi-react/' : '/',
  plugins: [react()],
})
