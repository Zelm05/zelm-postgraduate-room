<script setup lang="ts">
// 内联 SVG 线稿图标（DESIGN_SYSTEM §7.1）：1.5px 描边、currentColor、无图片资源
type IconName =
  | 'arrow-right'
  | 'arrow-left'
  | 'external'
  | 'chevron-right'
  | 'check'
  | 'calendar'
  | 'clock'
  | 'image'
  | 'book'
  | 'file-text'
  | 'alert'
  | 'close'
  | 'home'
  | 'bell'
  | 'user'
  | 'settings'
  | 'shield'
  | 'chevron-down'
  | 'menu'
  | 'maximize'
  | 'minimize'
  | 'moon'
  | 'heart'
  | 'bookmark'
  | 'comment'
  | 'plus'
  | 'trash'
  | 'send'
  | 'user-plus'
  | 'lock'
  | 'edit'
  | 'award'
  | 'mail'
  | 'ban'
  | 'timer'
  | 'breath'
  | 'countdown'
  | 'flag'
  | 'chart'
  | 'cloud'

const props = withDefaults(defineProps<{
  name: IconName
  size?: 'sm' | 'md' | 'lg'
  label?: string
}>(), {
  size: 'md',
  label: '',
})

const PATHS: Record<IconName, string[]> = {
  'arrow-right': ['M5 12h14M13 6l6 6-6 6'],
  'arrow-left': ['M19 12H5M11 6l-6 6 6 6'],
  'external': ['M14 5h5v5M19 5l-8 8M11 6H6a1 1 0 0 0-1 1v11a1 1 0 0 0 1 1h11a1 1 0 0 0 1-1v-5'],
  'chevron-right': ['M9 6l6 6-6 6'],
  'check': ['M5 12.5l4.5 4.5L19 7.5'],
  'calendar': ['M4 7a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2zM4 10h16M8 4v4M16 4v4'],
  'clock': ['M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2'],
  'image': ['M4 6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2zM4 16l5-4 4 3 3-2 4 3M9 9.5a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3z'],
  'book': ['M5 4h9a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3zM5 17a3 3 0 0 1 3-3h9M19 7v13'],
  'file-text': ['M7 3h7l5 5v13H7zM14 3v5h5M10 13h6M10 17h6'],
  'alert': ['M12 4l9 16H3zM12 10v5M12 17.5v.5'],
  'close': ['M6 6l12 12M18 6L6 18'],
  'home': ['M4 11l8-7 8 7M6 10v10h12V10'],
  'bell': ['M6 9a6 6 0 0 1 12 0v4l2 2H4l2-2zM10 19a2 2 0 0 0 4 0'],
  'user': ['M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM5 20c1.5-3 4-4 7-4s5.5 1 7 4'],
  'settings': ['M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1'],
  'shield': ['M12 3l7 3v5c0 4-3 7-7 9-4-2-7-5-7-9V6z'],
  'chevron-down': ['M6 9l6 6 6-6'],
  'menu': ['M4 7h16M4 12h16M4 17h16'],
  'maximize': ['M8 4H4v4M16 4h4v4M8 20H4v-4M16 20h4v-4'],
  'minimize': ['M4 9h5V4M20 9h-5V4M4 15h5v5M20 15h-5v5'],
  'moon': ['M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z'],
  'heart': ['M12 20s-7-4.4-7-9.4A4 4 0 0 1 12 7a4 4 0 0 1 7 3.6C19 15.6 12 20 12 20z'],
  'bookmark': ['M6 4h12v16l-6-4-6 4z'],
  'comment': ['M4 6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H10l-5 4v-4H6a2 2 0 0 1-2-2z'],
  'plus': ['M12 5v14M5 12h14'],
  'trash': ['M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13M10 11v6M14 11v6'],
  'send': ['M21 3L10 14M21 3l-7 18-4-7-7-4z'],
  'user-plus': ['M15 20v-1.5a4.5 4.5 0 0 0-4.5-4.5h-3A4.5 4.5 0 0 0 3 18.5V20', 'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z', 'M19 8v6M16 11h6'],
  'lock': ['M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3'],
  'edit': ['M4 20h4L19 9l-4-4L4 16zM14 6l4 4'],
  'award': ['M12 14a5 5 0 1 0 0-10 5 5 0 0 0 0 10zM8.5 13L7 21l5-2 5 2-1.5-8'],
  'mail': ['M4 6h16v12H4zM4 7l8 6 8-6'],
  'ban': ['M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM6 6l12 12'],
  // 番茄钟：带芽叶的计时盘
  'timer': ['M12 21a8 8 0 1 0 0-16 8 8 0 0 0 0 16z', 'M12 5c0-2 1.4-3 3.4-3.2', 'M12 5c-.2-1.7-1.4-2.8-3.2-3', 'M12 9.5V13l2.4 1.8'],
  // 4-7-8 呼吸：三道气流
  'breath': ['M4 8.5c1.8-2 3.8-2 5.6 0s3.8 2 5.6 0 3.2-1.6 4.8-1.2', 'M4 12.5c1.8-2 3.8-2 5.6 0s3.8 2 5.6 0 3.2-1.6 4.8-1.2', 'M5.5 16.5c1.5-1.6 3.2-1.6 4.7 0s3.2 1.6 4.7 0'],
  // 考研倒计时：沙漏
  'countdown': ['M7 4h10M7 20h10', 'M8 4c0 4 4 5 4 8s-4 4-4 8', 'M16 4c0 4-4 5-4 8s4 4 4 8', 'M9.5 18.5h5'],
  // F4：举报旗帜 / 数据看板 / 云同步
  'flag': ['M5 21V4', 'M5 5h10l-1.5 3.5L15 12H5'],
  'chart': ['M4 20h16', 'M7 16v-5', 'M12 16V6', 'M17 16v-8'],
  'cloud': ['M7 18h10a4 4 0 0 0 .5-7.97A6 6 0 0 0 6 9.5 4.25 4.25 0 0 0 7 18Z'],
}

const SIZE_CLASS: Record<NonNullable<typeof props.size>, string> = {
  sm: 'w-4 h-4',
  md: 'w-5 h-5',
  lg: 'w-6 h-6',
}

const paths = computed(() => PATHS[props.name])
</script>

<template>
  <svg
    :class="['shrink-0', SIZE_CLASS[size]]"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="1.5"
    stroke-linecap="round"
    stroke-linejoin="round"
    :aria-hidden="label ? undefined : 'true'"
    :role="label ? 'img' : undefined"
    :aria-label="label || undefined"
  >
    <path v-for="d in paths" :key="d" :d="d" />
  </svg>
</template>
