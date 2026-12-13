import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import tailwindcss from '@tailwindcss/vite'
import dts from 'vite-plugin-dts'
import { createKanmonWebComponentConfig } from '@kanmon-hq/kanmon-ui/vite'

export default defineConfig(
  createKanmonWebComponentConfig({
    rootDir: import.meta.dirname,
    libName: 'PorticoUI',
    fileNameBase: 'portico-ui',
    port: 5173,
    proxyTarget: 'http://localhost:8001',
    proxyPaths: ['/v1', '/livez', '/readyz'],
    plugins: { vue, tailwindcss, dts }
  })
)
