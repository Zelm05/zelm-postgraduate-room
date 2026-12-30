<script setup lang="ts">
// m14200 E2：用户侧 Cookie 告知（非阻塞，底部轻量提示条）。
// SSR 首屏不渲染（mounted=false），onMounted 后读 localStorage 决定是否显示；
// 「知道了」只写 localStorage 键 dsh_cookie_notice_v1='accepted'，不写任何 Cookie。
import { onMounted, ref } from 'vue'

const STORAGE_KEY = 'dsh_cookie_notice_v1'
const visible = ref(false)

onMounted(() => {
  try {
    if (window.localStorage.getItem(STORAGE_KEY) !== 'accepted') visible.value = true
  } catch {
    // 隐私模式 / 禁用存储：不展示，避免每次进入都弹
  }
})

function accept() {
  try {
    window.localStorage.setItem(STORAGE_KEY, 'accepted')
  } catch {
    // 忽略存储异常
  }
  visible.value = false
}
</script>

<template>
  <div
    v-if="visible"
    class="pointer-events-none fixed inset-x-0 bottom-4 z-40 flex justify-center px-4"
  >
    <section
      role="region"
      aria-label="Cookie 使用提示"
      class="pointer-events-auto flex w-full max-w-wide flex-col gap-3 rounded-xl border border-border-glass/20 bg-surface p-4 shadow-pill sm:flex-row sm:items-center sm:justify-between"
    >
      <p class="text-small text-ink">
        本站仅使用必要会话 Cookie 维持登录，工具偏好保存在本机浏览器；无第三方追踪 Cookie。
      </p>
      <button
        type="button"
        class="inline-flex min-h-touch min-w-touch shrink-0 items-center justify-center rounded-pill bg-accent px-4 py-2 text-small font-medium text-on-accent transition-colors hover:bg-accent-hover focus-visible:outline-none focus-visible:shadow-focus"
        @click="accept"
      >
        知道了
      </button>
    </section>
  </div>
</template>
