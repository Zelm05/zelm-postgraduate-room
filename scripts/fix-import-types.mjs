// 修正 Nuxt 3.21 + unimport 生成 .nuxt/types/imports.d.ts 时把 vue 的类型说明符写成
// ../../node_modules/vue/index（无扩展名的 JS 入口，TS 无法解析类型 → ref/computed 等变成 any）。
// 该文件只影响类型声明，不影响运行时导入。
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'

const file = resolve(process.cwd(), '.nuxt/types/imports.d.ts')
if (!existsSync(file)) {
  console.error('[fix-import-types] .nuxt/types/imports.d.ts 不存在，请先运行 nuxt prepare')
  process.exit(1)
}
const before = readFileSync(file, 'utf8')
const after = before.replace(/'\.\.\/\.\.\/node_modules\/vue\/index'/g, "'vue'")
if (after !== before) {
  writeFileSync(file, after)
  console.log('[fix-import-types] patched vue type specifier')
}
