import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import plateApi from './server/vitePlateApi.js'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  return {
    plugins: [react(), plateApi(env)],
    server: { port: 5173 },
  }
})
