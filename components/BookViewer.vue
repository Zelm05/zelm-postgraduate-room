<script setup lang="ts">
// 3D 书本彩蛋（阶段 9 / D-015，v4 D-041 改版，v6 D-044 页码/日期跳转）：全站唯一消费 --book-* token 的组件
// v6：新增「页码 / 日期」跳转表单：输入 1..N 页码或 YYYY-MM-DD 日期；日记按 date 升序建立 页码↔日记 映射；
//     日期无对应日记时（且允许创建）显示「新建该日日记」按钮，emit('create', date) 让宿主预填日期。
// 首屏 SSR 与 hydration 首帧渲染静态列表；onMounted 经 matchMedia 三重条件（prefers-reduced-motion: no-preference + pointer: fine + hover: hover）后才升级为 3D 摊开。
import type { DiarySummary, WeatherOption, WorkItem } from '~/types/content'

const props = withDefaults(defineProps<{
  kind: 'diary' | 'work'
  items: (DiarySummary | WorkItem)[]
  weather?: WeatherOption[]
  headingLevel?: 2 | 3
  label?: string
  busy?: boolean
  createLabel?: string
  jump?: boolean
  /** 生活记录搜索（F1）：命中条目在 orderedItems 里的下标；变化时自动翻到所在屏并高亮 */
  focusIndex?: number
}>(), {
  weather: () => [],
  headingLevel: 3,
  label: '内容',
  busy: false,
  createLabel: '',
  jump: false,
  focusIndex: -1,
})

const emit = defineEmits<{
  (e: 'edit', item: DiarySummary | WorkItem): void
  (e: 'toggle', item: DiarySummary | WorkItem): void
  (e: 'remove', item: DiarySummary | WorkItem): void
  (e: 'create', date?: string): void
}>()

const QUERY = '(prefers-reduced-motion: no-preference) and (pointer: fine) and (hover: hover)'

const user = useAuthUser()

// false = 静态降级（SSR 输出与 hydration 首帧一致，无 mismatch）
const enhanced = ref(false)
// 当前摊开位置：每屏 2 页（左 = 2*spread，右 = 2*spread+1）
const spread = ref(0)
const turning = ref(false)
const bookEl = ref<HTMLElement | null>(null)
let mql: MediaQueryList | null = null
let clearTimer: ReturnType<typeof setTimeout> | null = null

// v6 D-044：日记按 date 升序（同日按 id）排成固定的「页码 ↔ 日记」映射；作品保持传入顺序
const orderedItems = computed<(DiarySummary | WorkItem)[]>(() => {
  if (props.kind !== 'diary') return props.items
  return [...props.items].sort((a, b) => {
    const da = ('date' in a ? a.date : '') || ''
    const db = ('date' in b ? b.date : '') || ''
    if (da !== db) return da < db ? -1 : 1
    return a.id - b.id
  })
})
const count = computed(() => orderedItems.value.length)
const spreadCount = computed(() => Math.max(1, Math.ceil(count.value / 2)))
const canTurn = computed(() => enhanced.value && count.value > 0)
const canPrev = computed(() => canTurn.value && spread.value > 0)
const canNext = computed(() => canTurn.value && spread.value < spreadCount.value - 1)

const leftIndex = computed(() => spread.value * 2)
const rightIndex = computed(() => spread.value * 2 + 1)
const leftItem = computed<DiarySummary | WorkItem | null>(() => orderedItems.value[leftIndex.value] ?? null)
const rightItem = computed<DiarySummary | WorkItem | null>(() => orderedItems.value[rightIndex.value] ?? null)

function clampSpread() {
  if (spread.value > spreadCount.value - 1) spread.value = Math.max(0, spreadCount.value - 1)
}

function syncFromMedia() {
  // v6：空书但允许创建（生活记录）时也升级为 3D 空白第一页，点书页即写当天日记
  const active = !!mql && mql.matches && (orderedItems.value.length > 0 || !!props.createLabel || props.jump)
  enhanced.value = active
  if (!active) turning.value = false
  clampSpread()
}

onMounted(() => {
  mql = window.matchMedia(QUERY)
  mql.addEventListener('change', syncFromMedia)
  syncFromMedia()
})

onBeforeUnmount(() => {
  mql?.removeEventListener('change', syncFromMedia)
  if (clearTimer) clearTimeout(clearTimer)
})

watch(() => props.items.length, () => {
  clampSpread()
  syncFromMedia()
})

function isOwner(item: DiarySummary | WorkItem | null): boolean {
  return !!item && !!user.value && item.user_id === user.value.id
}

function clearTurningSoon() {
  if (clearTimer) clearTimeout(clearTimer)
  let ms = 600
  const raw = bookEl.value
    ? getComputedStyle(bookEl.value).getPropertyValue('--book-duration').trim()
    : ''
  const m = /^([0-9.]+)(ms|s)$/.exec(raw)
  if (m) ms = m[2] === 's' ? parseFloat(m[1]) * 1000 : parseFloat(m[1])
  clearTimer = setTimeout(() => { turning.value = false }, ms + 80)
}

function goTo(target: number) {
  if (!canTurn.value) return
  const next = Math.min(Math.max(target, 0), spreadCount.value - 1)
  if (next === spread.value) return
  spread.value = next
  turning.value = true
  clearTurningSoon()
}

function next() { if (canNext.value) goTo(spread.value + 1) }
function prev() { if (canPrev.value) goTo(spread.value - 1) }

function spreadTitle(index: number) {
  const a = orderedItems.value[index * 2]
  const b = orderedItems.value[index * 2 + 1]
  if (a && b) return a.title + ' / ' + b.title
  return a?.title ?? ''
}

// ── v6 D-044：页码 / 日期跳转 ─────────────────────────────
const jumpInput = ref('')
const jumpMsg = ref('')
const pendingDate = ref('')

function todayLocal() {
  const d = new Date()
  const p = (n: number) => String(n).padStart(2, '0')
  return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate())
}

function onJumpSubmit() {
  const raw = jumpInput.value.trim()
  pendingDate.value = ''
  jumpMsg.value = ''
  if (!raw) {
    jumpMsg.value = '请输入页码或日期'
    return
  }
  if (/^\d+$/.test(raw)) {
    if (count.value === 0) {
      jumpMsg.value = '还没有日记'
      return
    }
    const page = Number(raw)
    if (page < 1 || page > count.value) {
      jumpMsg.value = '页码需在 1–' + count.value + ' 之间'
      return
    }
    jumpToSpread(Math.floor((page - 1) / 2))
    jumpMsg.value = '已跳到第 ' + page + ' 页'
    return
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
    jumpMsg.value = '请输入页码（1–' + Math.max(count.value, 1) + '）或日期（YYYY-MM-DD）'
    return
  }
  if (props.kind !== 'diary') {
    jumpMsg.value = '输入页码（1–' + Math.max(count.value, 1) + '）跳转'
    return
  }
  const idx = orderedItems.value.findIndex(it => ('date' in it ? it.date === raw : false))
  if (idx >= 0) {
    jumpToSpread(Math.floor(idx / 2))
    jumpMsg.value = '已跳到 ' + raw + '（第 ' + (idx + 1) + ' 页）'
    return
  }
  pendingDate.value = raw
  jumpMsg.value = '该日还没有日记'
}

function jumpToSpread(target: number) {
  const next = Math.min(Math.max(target, 0), spreadCount.value - 1)
  if (next === spread.value) return
  spread.value = next
  turning.value = true
  clearTurningSoon()
}

// F1：搜索命中定位（不改书本结构与翻页逻辑，只借用已有的翻屏）
watch(() => props.focusIndex, (index) => {
  if (typeof index !== 'number' || index < 0) return
  jumpToSpread(Math.floor(index / 2))
})

function emitCreatePending() {
  const date = pendingDate.value
  pendingDate.value = ''
  emit('create', date)
}

// v10 D-048：空书页点击 / 键盘 Enter·Space → 写日记（未登录由宿主弹登录框，登录成功后自动开创建弹窗）
function onBlankActivate() {
  if (props.kind === 'diary') emit('create')
}

function onRootKeydown(event: KeyboardEvent) {
  if (event.target !== event.currentTarget) return
  if (props.kind !== 'diary' || count.value > 0) return
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault()
    onBlankActivate()
  }
}
</script>
<template>
  <!-- 静态降级版本：无 3D、无翻页，逐页完整内容，语义与普通列表一致；SSR 首屏即此版本 -->
  <div v-if="!enhanced" class="book-fallback">
    <div v-if="!items.length" class="book-fallback-page book-shadow min-h-[16rem]" aria-hidden="true"></div>
    <ul v-else class="space-y-4">
      <li v-for="item in orderedItems" :key="item.id" class="book-fallback-page book-shadow">
        <BookPage
          :kind="kind"
          :item="item"
          :weather="weather"
          :owner="isOwner(item)"
          :busy="busy"
          @edit="emit('edit', $event)"
          @toggle="emit('toggle', $event)"
          @remove="emit('remove', $event)"
        />
      </li>
    </ul>
  </div>

  <!-- 3D 摊开书本：仅在精细指针 + hover + 允许动效时渲染 -->
  <section
    v-else
    ref="bookEl"
    class="book-root space-y-4 focus-visible:outline-none focus-visible:shadow-focus"
    role="group"
    aria-roledescription="书本翻页"
    :aria-label="label + '，第 ' + (count ? leftIndex + 1 : 0) + ' 页，共 ' + count + ' 页'"
    tabindex="0"
    @keydown="onRootKeydown"
    @keydown.left.prevent="prev"
    @keydown.right.prevent="next"
    @keydown.home.prevent="goTo(0)"
    @keydown.end.prevent="goTo(spreadCount - 1)"
  >
    <div
      class="book-spread"
      :class="[turning ? 'book-spread--turning' : '', kind === 'diary' && !count ? 'book-spread--blank-create' : '']"
      @click="kind === 'diary' && !count ? onBlankActivate() : undefined"
    >
      <!-- 书脊阴影与中缝 -->
      <div class="book-spine" aria-hidden="true"></div>

      <!-- 左页 -->
      <div class="book-leaf book-leaf--left book-shadow" :class="leftItem && focusIndex === leftIndex ? 'book-leaf--hit' : ''" :aria-hidden="leftItem ? undefined : 'true'">
        <template v-if="leftItem">
          <BookPage
            :kind="kind"
            :item="leftItem"
            :weather="weather"
            :owner="isOwner(leftItem)"
            :busy="busy"
            @edit="emit('edit', $event)"
            @toggle="emit('toggle', $event)"
            @remove="emit('remove', $event)"
          />
          <span class="book-page-no tabular text-caption" aria-hidden="true">{{ leftIndex + 1 }}</span>
        </template>
        <div v-else class="book-blank" aria-hidden="true"></div>
      </div>

      <!-- 右页 -->
      <div class="book-leaf book-leaf--right book-shadow" :class="rightItem && focusIndex === rightIndex ? 'book-leaf--hit' : ''" :aria-hidden="rightItem ? undefined : 'true'">
        <template v-if="rightItem">
          <BookPage
            :kind="kind"
            :item="rightItem"
            :weather="weather"
            :owner="isOwner(rightItem)"
            :busy="busy"
            @edit="emit('edit', $event)"
            @toggle="emit('toggle', $event)"
            @remove="emit('remove', $event)"
          />
          <span class="book-page-no tabular text-caption" aria-hidden="true">{{ rightIndex + 1 }}</span>
        </template>
        <div v-else class="book-blank" aria-hidden="true"></div>
      </div>

      <!-- 页块厚度条 -->
      <div class="book-edge book-shadow" aria-hidden="true"></div>

      <!-- 可点击书角：右下角 → 下一页，左下角 → 上一页 -->
      <button
        v-if="canPrev"
        type="button"
        class="book-corner book-corner-prev focus-visible:outline-none focus-visible:shadow-focus"
        :aria-label="'翻回上一屏：' + spreadTitle(spread - 1)"
        @click="prev"
      ></button>
      <button
        v-if="canNext"
        type="button"
        class="book-corner book-corner-next focus-visible:outline-none focus-visible:shadow-focus"
        :aria-label="'翻到下一屏：' + spreadTitle(spread + 1)"
        @click="next"
      ></button>
    </div>

    <!-- 翻页控制条（v9 D-047：跳转表单并入同一 flex，基线对齐） -->
    <div class="flex flex-wrap items-center justify-between gap-3">
      <BaseButton variant="secondary" size="sm" :disabled="!canPrev" aria-label="上一页" @click="prev">
        <BaseIcon name="arrow-left" size="sm" />
        上一页
      </BaseButton>

      <div class="flex flex-wrap items-center justify-center gap-2">
        <p class="book-control-text text-caption tabular" aria-live="polite">
          第 {{ count ? leftIndex + 1 : 0 }} / {{ count }} 页<span v-if="spreadTitle(spread)"> · {{ spreadTitle(spread) }}</span>
        </p>

        <form
          v-if="jump"
          class="book-jump flex flex-wrap items-center justify-center gap-2"
          aria-label="页码或日期跳转"
          @submit.prevent="onJumpSubmit"
        >
          <label for="book-jump-input" class="text-caption text-ink-soft">跳到</label>
          <input
            id="book-jump-input"
            v-model="jumpInput"
            type="text"
            inputmode="text"
            autocomplete="off"
            :placeholder="'页码 1–' + Math.max(count, 1) + ' 或 2027-01-01'"
            class="min-h-touch w-52 min-w-0 rounded-md border border-border-strong bg-input-bg px-3 py-1.5 text-small text-ink focus-visible:outline-none focus-visible:shadow-focus"
            @keydown.left.stop
            @keydown.right.stop
            @keydown.home.stop
            @keydown.end.stop
          >
          <BaseButton variant="secondary" size="sm" type="submit">跳转</BaseButton>
          <p v-if="jumpMsg" id="book-jump-msg" role="status" aria-live="polite" class="w-full text-center text-caption text-ink-soft">{{ jumpMsg }}</p>
          <BaseButton v-if="pendingDate" variant="primary" size="sm" @click="emitCreatePending">新建该日日记</BaseButton>
        </form>
      </div>

      <BaseButton variant="secondary" size="sm" :disabled="!canNext" aria-label="下一页" @click="next">
        下一页
        <BaseIcon name="arrow-right" size="sm" />
      </BaseButton>
    </div>

    <!-- 页码点：当前屏 aria-current="page" -->
    <div class="flex flex-wrap items-center justify-center gap-2" role="navigation" aria-label="页码">
      <button
        v-for="index in spreadCount"
        :key="'dot-' + index"
        type="button"
        class="book-dot focus-visible:outline-none focus-visible:shadow-focus"
        :class="index - 1 === spread ? 'book-dot-current' : ''"
        :aria-current="index - 1 === spread ? 'page' : undefined"
        :aria-label="'第 ' + (index * 2 - 1) + ' 页：' + spreadTitle(index - 1)"
        @click="goTo(index - 1)"
      ></button>
    </div>

  </section>
</template>

<style scoped>
/* 3D 相关样式：颜色 / 厚度 / 阴影 / 角度 / 时长全部只引用 --book-* token；
   版面尺寸、圆角用通用 token；不引用 --color-*、--shadow-*、--font-* 等全站颜色/阴影 token。 */
.book-spread {
  position: relative;
  display: flex;
  aspect-ratio: 5 / 3;
  width: 100%;
  border-radius: var(--radius-lg);
  background-color: var(--book-cover-bg);
  border: 1px solid var(--book-page-border);
  perspective: var(--book-perspective);
}

.book-leaf {
  position: relative;
  z-index: 1;
  width: 50%;
  height: 100%;
  min-width: 0;
  overflow: hidden;
  background-color: var(--book-page-bg);
  background-image: repeating-linear-gradient(
    to bottom,
    transparent 0,
    transparent calc(var(--space-5) - 1px),
    var(--book-rule-line) calc(var(--space-5) - 1px),
    var(--book-rule-line) var(--space-5)
  );
  background-size: 100% var(--space-5);
  transition: transform 200ms var(--ease-out), opacity 200ms var(--ease-out);
}

.book-leaf--left {
  border-radius: var(--radius-lg) 0 0 var(--radius-lg);
  border-right: 1px solid var(--book-page-border);
  box-shadow: inset -10px 0 18px -12px var(--book-cover-bg);
}

.book-leaf--right {
  border-radius: 0 var(--radius-lg) var(--radius-lg) 0;
  border-left: 1px solid var(--book-page-border);
  box-shadow: inset 10px 0 18px -12px var(--book-cover-bg);
}

/* 中缝书脊：两侧向中间渐深的纸页阴影（用 --book-cover-bg，不写阴影字面量） */
.book-leaf--left::after,
.book-leaf--right::before {
  content: "";
  position: absolute;
  top: 0;
  bottom: 0;
  width: var(--space-5);
  pointer-events: none;
  z-index: 2;
}

.book-leaf--left::after {
  right: 0;
  background-image: linear-gradient(to left, var(--book-cover-bg), transparent);
}

.book-leaf--right::before {
  left: 0;
  background-image: linear-gradient(to right, var(--book-cover-bg), transparent);
}

.book-spine {
  position: absolute;
  z-index: 3;
  top: 0;
  bottom: 0;
  left: 50%;
  width: 2px;
  margin-left: -1px;
  background-color: var(--book-page-border);
  pointer-events: none;
}

.book-spread--turning .book-leaf--left {
  transform: translateY(-2px);
  opacity: 0.92;
}

.book-spread--turning .book-leaf--right {
  transform: translateY(-2px);
  opacity: 0.92;
}

/* F1：搜索命中页高亮（浅色下用 accent-soft 底，夜间同样自动跟随 token） */
.book-leaf--hit {
  outline: 2px solid var(--color-accent);
  outline-offset: -2px;
}

@media (prefers-reduced-motion: reduce) {
  .book-leaf { transition: none; }
  .book-spread--turning .book-leaf--left,
  .book-spread--turning .book-leaf--right { transform: none; }
}

.book-page-no {
  position: absolute;
  right: var(--space-4);
  bottom: var(--space-2);
  color: var(--book-ink-faint);
  pointer-events: none;
  z-index: 4;
}

.book-blank {
  height: 100%;
  cursor: var(--cursor-leaf);
  background-image: repeating-linear-gradient(
    to bottom,
    transparent 0,
    transparent calc(var(--space-5) - 1px),
    var(--book-page-border) calc(var(--space-5) - 1px),
    var(--book-page-border) var(--space-5)
  );
  opacity: 0.5;
}

.book-spread--blank-create {
  cursor: var(--cursor-leaf-hover);
}

.book-control-text {
  color: var(--book-ink-soft);
}

/* 页块厚度条：贴在两页下缘 */
.book-edge {
  position: absolute;
  left: 0;
  right: 0;
  bottom: calc(var(--book-thickness) * -1);
  height: var(--book-thickness);
  border-radius: 0 0 var(--radius-lg) var(--radius-lg);
  background-color: var(--book-cover-bg);
  border: 1px solid var(--book-page-border);
  border-top: 0;
  pointer-events: none;
}

.book-fallback-page {
  border-radius: var(--radius-lg);
  background-color: var(--book-page-bg);
  border: 1px solid var(--book-page-border);
}

/* 可点击书角（触摸目标 44px） */
.book-corner {
  position: absolute;
  z-index: 50;
  width: var(--size-touch);
  height: var(--size-touch);
  background-color: transparent;
  cursor: var(--cursor-leaf-hover);
}

.book-corner-next {
  right: 0;
  bottom: 0;
  border-bottom-right-radius: var(--radius-lg);
}

.book-corner-prev {
  left: 0;
  bottom: 0;
  border-bottom-left-radius: var(--radius-lg);
}

/* 页码点 */
.book-dot {
  width: var(--space-3);
  height: var(--space-3);
  border-radius: var(--radius-pill);
  background-color: var(--book-dot-bg);
  cursor: var(--cursor-leaf-hover);
}

.book-dot-current {
  background-color: var(--book-dot-active);
}

@media (prefers-reduced-motion: reduce) {
  .book-leaf {
    transition: none;
    transform: none;
  }
}
</style>