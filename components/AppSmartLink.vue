<script setup lang="ts">
// 导航链接：路由已存在 → NuxtLink 客户端跳转（自渲染 <a> 以精确控制 aria-current）；
// 尚未建页的 v2 占位路由（R4+ 补齐）→ 普通 <a href>，避免每次 SSR 都触发 vue-router 的 No match 警告。
import { isPrimaryNavPath } from '~/constants/routes'

defineOptions({ inheritAttrs: false })

const props = defineProps<{ to: string }>()
const router = useRouter()
const route = useRoute()
const exists = computed(() => router.getRoutes().some((r) => r.path === props.to))
// v10 D-048：只在「当前页与目标页同属主导航 7 个主界面」时 replace，避免 7 个主界面互跳堆积 history；
// 其余（详情/设置/个人/通知/后台等）以及非主界面回主界面一律 push，保证浏览器后退能回上一页。
const useReplace = computed(() => isPrimaryNavPath(route.path) && isPrimaryNavPath(props.to))
</script>

<template>
  <NuxtLink v-if="exists" v-slot="{ href, navigate }" :to="to" :replace="useReplace" custom>
    <a :href="href ?? to" v-bind="$attrs" @click="(e: MouseEvent) => navigate(e)">
      <slot />
    </a>
  </NuxtLink>
  <a v-else :href="to" v-bind="$attrs">
    <slot />
  </a>
</template>
