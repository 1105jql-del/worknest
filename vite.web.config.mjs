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
    // 直接构建进 docs/preview，GitHub Pages 设为 main 的 /docs 即可上线
    outDir: fileURLToPath(new URL('./docs/preview', import.meta.url)),
    emptyOutDir: true
  },
  server: {
    port: 5174
  }
})
