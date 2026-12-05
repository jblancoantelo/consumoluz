// SPDX-License-Identifier: AGPL-3.0-only
// Copyright (C) 2026 Juan Blanco Antelo — Consumo Luz

import { readFileSync } from 'node:fs'
import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'

// En local la app se sirve en la raíz. En GitHub Pages, en /consumoluz/.
const base = process.env.VITE_BASE ?? '/'

const pkg = JSON.parse(
  readFileSync(new URL('./package.json', import.meta.url), 'utf8'),
) as { version: string }

/** Fecha de compilación en formato ordenable: 20261204-213045. */
function buildStamp(date = new Date()): string {
  const pad = (value: number) => String(value).padStart(2, '0')
  return (
    `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}` +
    `-${pad(date.getHours())}${pad(date.getMinutes())}${pad(date.getSeconds())}`
  )
}

const BUILD_TIME = buildStamp()

/**
 * Publica `version.json` junto al bundle. No se precachea: la app lo pide a la
 * red para saber si hay una compilación más nueva que la instalada.
 */
function versionFile(): Plugin {
  return {
    name: 'consumoluz-version-file',
    generateBundle() {
      this.emitFile({
        type: 'asset',
        fileName: 'version.json',
        source: JSON.stringify({ version: pkg.version, buildTime: BUILD_TIME }, null, 2),
      })
    },
  }
}

export default defineConfig({
  base,
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version),
    __BUILD_TIME__: JSON.stringify(BUILD_TIME),
  },
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      // El usuario decide cuándo descargar la versión nueva (Configuración o aviso).
      registerType: 'prompt',
      // El registro lo hace src/pwa/update.ts con `registerSW`.
      injectRegister: null,
      includeAssets: ['favicon.svg', 'apple-touch-icon.png'],
      manifest: {
        name: 'Consumo Luz',
        short_name: 'Consumo Luz',
        description: 'Analiza tus consumos eléctricos de UFD en local',
        theme_color: '#0b1120',
        background_color: '#0b1120',
        display: 'standalone',
        lang: 'es',
        // Rutas relativas al propio manifest, así funciona en cualquier base.
        start_url: './',
        scope: './',
        icons: [
          { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,ico,webmanifest}'],
        cleanupOutdatedCaches: true,
        navigateFallback: 'index.html',
      },
      devOptions: {
        enabled: false,
      },
    }),
    versionFile(),
  ],
  server: {
    port: 5173,
    host: true,
  },
  build: {
    // ECharts se carga como chunk compartido por todas las vistas con gráficas.
    chunkSizeWarningLimit: 800,
  },
})
