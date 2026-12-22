import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  // The API only accepts this origin, so a busy port must be an error rather than a silent change.
  server: { port: 5173, strictPort: true },
})
