import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'

const root = fileURLToPath(new URL('.', import.meta.url))

// m14200 阶段 B：最小 Vitest 配置；仅解析 Nuxt 的 ~ / @ 别名，不启动 Nuxt 运行时
export default defineConfig({
  resolve: {
    alias: {
      '~': root,
      '@': root,
    },
  },
  test: {
    include: ['tests/**/*.test.ts'],
    environment: 'node',
  },
})
