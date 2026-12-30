<script setup lang="ts">
// 页脚（D-041 + m14200 E2）：版权一行 + 「Cookie 与本地存储说明」入口（就地展开段落，不新增页面）
import { ref } from 'vue'

const config = useSiteConfig()
const year = new Date().getFullYear()
const cookieInfoOpen = ref(false)
</script>

<template>
  <footer class="border-t border-border-glass/20">
    <BaseContainer>
      <div class="flex flex-wrap items-center justify-between gap-2 py-4">
        <p class="text-caption text-ink-faint">© {{ year }} {{ config['site.title'] }}</p>
        <button
          type="button"
          class="min-h-touch rounded-pill px-2 text-caption text-ink-soft underline decoration-border-strong underline-offset-2 hover:text-ink focus-visible:outline-none focus-visible:shadow-focus"
          :aria-expanded="cookieInfoOpen ? 'true' : 'false'"
          aria-controls="cookie-storage-note"
          aria-label="Cookie 与本地存储说明"
          @click="cookieInfoOpen = !cookieInfoOpen"
        >
          Cookie 与本地存储说明
        </button>
      </div>
      <section
        v-if="cookieInfoOpen"
        id="cookie-storage-note"
        role="region"
        aria-label="Cookie 与本地存储说明"
        class="mb-4 rounded-md border border-border bg-surface-muted p-4 text-small text-ink-soft"
      >
        <p>
          登录状态保存在名为 <code class="tabular">zelm_session</code> 的会话 Cookie 中（仅本站自有、HttpOnly、SameSite=Lax，生产 HTTPS 下带 Secure，30 天有效）；它用于识别当前登录账号。退出登录后，服务端会话记录作废并立即向浏览器下发删除该 Cookie 的指令，会话随即失效。
        </p>
        <p class="mt-2">
          小工具（番茄钟、待办、周计划等）的偏好只保存在本机浏览器的 localStorage（键前缀 <code class="tabular">dsh_tools:</code>），不会上传服务器；可在浏览器开发者工具的 Application / Storage → Local Storage 中删除对应键或清除本站站点数据，即可一并清除。本站不使用任何第三方追踪或广告 Cookie。
        </p>
      </section>
    </BaseContainer>
  </footer>
</template>
