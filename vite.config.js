import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import fanartHandler from './api/fanart.js'

// Serverless function yang sama (api/fanart.js) disajikan di /api/fanart saat `npm run dev`,
// jadi alur kirim fan art bisa dites lokal tanpa Vercel.
function fanartApiDev() {
  return {
    name: 'fanart-api-dev',
    configureServer(server) {
      server.middlewares.use('/api/fanart', (req, res) => {
        Promise.resolve(fanartHandler(req, res)).catch((err) => {
          console.error('[fanart] unhandled:', err)
          if (!res.headersSent) {
            res.statusCode = 500
            res.setHeader('Content-Type', 'application/json')
          }
          res.end(JSON.stringify({ error: 'Kesalahan server.' }))
        })
      })
    },
  }
}

export default defineConfig(({ mode }) => {
  // Env server (tanpa prefix VITE_) dibaca dari .env.local saat dev.
  const env = loadEnv(mode, process.cwd(), '')
  process.env.SUPABASE_URL ||= env.SUPABASE_URL || env.VITE_SUPABASE_URL
  process.env.SUPABASE_SERVICE_ROLE_KEY ||= env.SUPABASE_SERVICE_ROLE_KEY

  return {
    plugins: [react(), fanartApiDev()],
    build: {
      rollupOptions: {
        output: {
          manualChunks: {
            supabase: ['@supabase/supabase-js'],
            vendor: ['react', 'react-dom', 'react-router-dom', 'framer-motion'],
          },
        },
      },
    },
  }
})