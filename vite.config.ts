import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// Host allowlist for the cloud preview comes from
// __VITE_ADDITIONAL_SERVER_ALLOWED_HOSTS at start time, not from this file.
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    host: '0.0.0.0',
    port: 3000,
    strictPort: true,
  },
})
