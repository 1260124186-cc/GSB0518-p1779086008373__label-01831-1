import { defineConfig } from 'vite'
import UnoCSS from 'unocss/vite'
import { resolve } from 'path'

import uniModule from '@dcloudio/vite-plugin-uni'
const uni = (uniModule as any).default || uniModule

export default defineConfig({
  plugins: [
    ...uni(),
    UnoCSS(),
  ],
  resolve: {
    alias: {
      '@': resolve(__dirname, 'src'),
      '@shared': resolve(__dirname, 'uniCloud-aliyun/cloudfunctions/common/loadingAlgorithm'),
    },
  },
  server: {
    port: 8081,
    host: '0.0.0.0',
  },
})
