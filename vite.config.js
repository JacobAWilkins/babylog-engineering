import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  // Keep the pre-migration browser targets instead of raising the Vite 7 default.
  build: { target: ["es2020", "edge88", "firefox78", "chrome87", "safari14"] },
})
