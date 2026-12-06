import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { fileURLToPath } from 'node:url'

// 网页预览版的构建配置：只打包渲染层，输出到 webpreview/
export default defineConfig({
  root: fileURLToPath(new URL('./src/renderer', import.meta.url)),
  base: './',
  plugins: [react(), tailwindcss()],
  build: {
    outDir: fileURLToPath(new URL('./webpreview', import.meta.url)),
    emptyOutDir: true
  },
  server: {
    port: 5174
  }
})
