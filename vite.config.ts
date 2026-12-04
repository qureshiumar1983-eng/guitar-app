/// <reference types="vitest/config" />
import { defineConfig, type PluginOption, type ServerOptions } from 'vite'
import react from '@vitejs/plugin-react'
import basicSsl from '@vitejs/plugin-basic-ssl'
import { VitePWA } from 'vite-plugin-pwa'
import fs from 'node:fs'
import path from 'node:path'

const certFile = path.resolve('certs/dev.pem')
const keyFile = path.resolve('certs/dev-key.pem')

export default defineConfig(({ mode }) => {
  const plugins: PluginOption[] = [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      devOptions: { enabled: mode === 'https' },
      includeAssets: ['favicon.svg', 'apple-touch-icon.png'],
      manifest: {
        name: 'Guitar App',
        short_name: 'Guitar',
        description: 'Learn guitar with lessons, a tuner, chords and play-along songs.',
        theme_color: '#1c1613',
        background_color: '#1c1613',
        display: 'standalone',
        orientation: 'portrait',
        start_url: '/',
        icons: [
          { src: 'pwa-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512.png', sizes: '512x512', type: 'image/png' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
        navigateFallback: '/index.html',
        navigateFallbackDenylist: [/^\/api\//],
      },
    }),
  ]

  let https: ServerOptions['https'] = undefined
  if (mode === 'https') {
    if (fs.existsSync(certFile) && fs.existsSync(keyFile)) {
      // Trusted mkcert certificate (see README). Needed for PWA install on iPhone.
      https = { cert: fs.readFileSync(certFile), key: fs.readFileSync(keyFile) }
    } else {
      // Fallback: self-signed. The mic works after accepting the warning,
      // but iOS will not install the PWA or run the service worker.
      console.warn('[guitar-app] certs/dev.pem not found, using a self-signed certificate.')
      plugins.push(basicSsl())
    }
  }

  // The sync API (ASP.NET Core). Same origin for the app, so it works over the phone's HTTPS too.
  const apiProxy = { '/api': { target: process.env.API_URL ?? 'http://localhost:5080', changeOrigin: true } }

  return {
    plugins,
    // allowedHosts: lets the optional Cloudflare quick tunnel reach the dev server.
    server: { https, port: 5173, allowedHosts: ['.trycloudflare.com'], proxy: apiProxy },
    preview: { port: 4173, proxy: apiProxy },
    test: {
      environment: 'jsdom',
      setupFiles: ['src/test/setup.ts'],
    },
  }
})
