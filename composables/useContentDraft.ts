import { onBeforeUnmount, onMounted, ref, unref, watch, type MaybeRefOrGetter, type Ref } from 'vue'

// v3 V2（D-037）：三类内容新建/编辑表单的本地草稿自动保存。
// 草稿只存浏览器 localStorage（不进 D1）：key = draft:{type}:{userId}:{id|new}，防抖 500ms 写入；
// 挂载时若发现与初始值不同的草稿，提示恢复；提交成功后清除。
export type ContentDraftType = 'diary' | 'resource' | 'work'

export interface DraftRecord<T> {
  savedAt: number
  data: T
}

export function contentDraftKey(type: ContentDraftType, userId: number, id: number | string | null): string {
  return 'draft:' + type + ':' + userId + ':' + (id === null || id === '' ? 'new' : String(id))
}

function readDraft<T>(key: string): DraftRecord<T> | null {
  if (typeof window === 'undefined') return null
  try {
    const raw = window.localStorage.getItem(key)
    if (!raw) return null
    const parsed = JSON.parse(raw) as DraftRecord<T>
    if (!parsed || typeof parsed !== 'object' || typeof parsed.savedAt !== 'number' || !parsed.data) return null
    return parsed
  } catch {
    return null
  }
}

/** 把 Ref / getter / 普通值统一成 getter（v6：新建时可传预填日期，run_code 的 Ref 可能来自别的包实例） */
export function toDraftGetter<V>(source: MaybeRefOrGetter<V>): () => V {
  return () => (typeof source === 'function' ? (source as () => V)() : unref(source as Ref<V>))
}

export function useContentDraft<T extends Record<string, unknown>>(options: {
  type: ContentDraftType
  userId: MaybeRefOrGetter<number>
  id: MaybeRefOrGetter<number | string | null>
  initial: () => T
}) {
  const getUserId = toDraftGetter(options.userId)
  const getId = toDraftGetter(options.id)
  const form = ref<T>(options.initial()) as Ref<T>
  const hasSavedDraft = ref(false)
  const savedAt = ref<number | null>(null)
  const restored = ref(false)

  let pending: DraftRecord<T> | null = null
  let saveTimer: ReturnType<typeof setTimeout> | null = null
  let active = false
  let suppress = false
  let stopped = false

  const key = () => contentDraftKey(options.type, getUserId(), getId())

  function check() {
    if (stopped || typeof window === 'undefined') return
    const found = readDraft<T>(key())
    if (found && JSON.stringify(found.data) !== JSON.stringify(options.initial())) {
      pending = found
      hasSavedDraft.value = true
      savedAt.value = found.savedAt
    } else {
      pending = null
      hasSavedDraft.value = false
      savedAt.value = null
      active = true
    }
  }

  function restore() {
    if (!pending) return
    form.value = { ...pending.data } as T
    hasSavedDraft.value = false
    restored.value = true
    active = true
    pending = null
  }

  function discard() {
    pending = null
    hasSavedDraft.value = false
    savedAt.value = null
    clearDraft()
    active = true
  }

  function clearDraft() {
    if (typeof window === 'undefined') return
    try {
      window.localStorage.removeItem(key())
    } catch {
      // 忽略存储不可用
    }
  }

  // 提交成功后调用：清草稿并停写，避免把刚提交的表单再次写回
  function finish() {
    suppress = true
    clearDraft()
    hasSavedDraft.value = false
    savedAt.value = null
    pending = null
  }

  function flush() {
    if (!active || suppress || typeof window === 'undefined') return
    if (saveTimer) {
      clearTimeout(saveTimer)
      saveTimer = null
    }
    try {
      const record: DraftRecord<T> = { savedAt: Date.now(), data: form.value }
      window.localStorage.setItem(key(), JSON.stringify(record))
    } catch {
      // 存储已满或被禁用：静默失败，不阻塞表单
    }
  }

  function reset() {
    suppress = false
    form.value = options.initial()
  }

  // 重新绑定到新的 id（例如新建成功后切到编辑）
  function rebind() {
    check()
    active = !hasSavedDraft.value
  }

  const stopWatch = watch(form, () => {
    if (!active || suppress) return
    if (saveTimer) clearTimeout(saveTimer)
    saveTimer = setTimeout(flush, 500)
  }, { deep: true })

  onMounted(() => {
    check()
  })

  onBeforeUnmount(() => {
    stopped = true
    stopWatch()
    if (saveTimer) {
      clearTimeout(saveTimer)
      saveTimer = null
    }
  })

  return { form, hasSavedDraft, savedAt, restored, restore, discard, clearDraft, finish, reset, rebind, flush }
}
