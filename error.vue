<script setup lang="ts">
// 全局错误页（IA.md §5.3 E-2 / D-1 语义）：未知路径按未命中渲染（EmptyState missing + 回到首页），其余错误按 E-2 渲染
// 阶段 15：替代 Nuxt 默认英文错误页（无 landmark、无中文文案），保留布局壳的 header/nav/main/footer
import type { NuxtError } from '#app'
import { ROUTES } from '~/constants/routes'
import { ERROR_STATE_PRESETS } from '~/constants/states'

const props = defineProps<{ error: NuxtError }>()
const isNotFound = computed(() => props.error?.statusCode === 404)

useHead({ title: computed(() => (isNotFound.value ? '找不到这个页面' : ERROR_STATE_PRESETS['E-2'].title)) })
</script>

<template>
  <NuxtLayout>
    <div class="py-10">
      <h1 class="sr-only">{{ isNotFound ? '找不到这个页面' : ERROR_STATE_PRESETS['E-2'].title }}</h1>
      <EmptyState
        v-if="isNotFound"
        variant="missing"
        title="找不到这个页面"
        description="这个地址没有对应内容，可能链接有误。"
        action-label="回到首页"
        :action-to="ROUTES.home"
      />
      <ErrorState v-else preset="E-2" />
    </div>
  </NuxtLayout>
</template>
