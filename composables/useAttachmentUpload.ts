// v6 D-044 附件上传 composable：图片走 Canvas 逐级压到 <400KB（压不到拒绝），非图片原样 ≤5MB；
// 统一 POST /api/attachments（multipart：kind + file），XHR 上报进度；错误信息取服务端 message。
import type { Ref } from 'vue'

export type AttachmentKind = 'avatar' | 'diary' | 'resource' | 'work' | 'post'

export interface UploadedAttachment {
  id: number
  kind: AttachmentKind
  mime: string
  size_bytes: number
  original_name: string
  url: string
}

export const ATTACHMENT_MAX_BYTES = 5 * 1024 * 1024
export const IMAGE_TARGET_BYTES = 400 * 1024
export const ATTACHMENT_ACCEPT = '.pdf,.jpg,.jpeg,.png,.webp,.gif,.txt,.md,.csv,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.zip'
export const ATTACHMENT_FORMAT_LABEL = 'PDF、图片（JPG/PNG/WebP/GIF）、文本（TXT/MD/CSV）、Office（DOC/DOCX/XLS/XLSX/PPT/PPTX）、ZIP'
export const IMAGE_MIMES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif']
export const ALLOWED_EXTENSIONS = ['pdf', 'jpg', 'jpeg', 'png', 'webp', 'gif', 'txt', 'md', 'csv', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx', 'zip']

export function fileExtension(name: string): string {
  const i = name.lastIndexOf('.')
  return i < 0 ? '' : name.slice(i + 1).toLowerCase()
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return bytes + ' B'
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB'
  return (bytes / 1024 / 1024).toFixed(2) + ' MB'
}

/** 选中文件的前置校验（返回问题文案，空串表示可上传） */
export function validatePickedFile(file: File): string {
  const ext = fileExtension(file.name)
  if (!ALLOWED_EXTENSIONS.includes(ext)) return '不支持的文件格式：' + (ext ? '.' + ext : file.name) + '，仅支持 ' + ATTACHMENT_FORMAT_LABEL
  const isImage = IMAGE_MIMES.includes((file.type || '').toLowerCase())
  if (!isImage && file.size > ATTACHMENT_MAX_BYTES) return '文件不能超过 5MB（当前 ' + formatBytes(file.size) + '）'
  if (file.size === 0) return '文件内容为空'
  return ''
}

function canvasToBlob(canvas: HTMLCanvasElement, type: string, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob((b) => resolve(b), type, quality))
}

async function decodeImage(file: File): Promise<{ source: CanvasImageSource; width: number; height: number; close: () => void } | null> {
  if (typeof createImageBitmap === 'function') {
    try {
      const bmp = await createImageBitmap(file)
      return { source: bmp, width: bmp.width, height: bmp.height, close: () => bmp.close() }
    } catch { /* 回退到 Image 解码 */ }
  }
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => resolve({ source: img, width: img.naturalWidth, height: img.naturalHeight, close: () => URL.revokeObjectURL(url) })
    img.onerror = () => { URL.revokeObjectURL(url); resolve(null) }
    img.src = url
  })
}

/** 图片压缩：长边逐级缩小（1600→1200→900），每档质量从 0.85 递减，命中 <400KB 即返回 JPEG Blob */
async function compressImage(file: File): Promise<Blob> {
  const decoded = await decodeImage(file)
  if (!decoded || !decoded.width || !decoded.height) throw new Error('图片解析失败，请换一张图片')
  try {
    let maxEdge = 1600
    for (let round = 0; round < 4; round++) {
      const scale = Math.min(1, maxEdge / Math.max(decoded.width, decoded.height))
      const w = Math.max(1, Math.round(decoded.width * scale))
      const h = Math.max(1, Math.round(decoded.height * scale))
      const canvas = document.createElement('canvas')
      canvas.width = w
      canvas.height = h
      const ctx = canvas.getContext('2d')
      if (!ctx) throw new Error('浏览器不支持图片压缩')
      ctx.fillStyle = '#ffffff'
      ctx.fillRect(0, 0, w, h)
      ctx.drawImage(decoded.source, 0, 0, w, h)
      for (const quality of [0.85, 0.78, 0.7, 0.62, 0.54, 0.46, 0.38, 0.3]) {
        const blob = await canvasToBlob(canvas, 'image/jpeg', quality)
        if (blob && blob.size > 0 && blob.size < IMAGE_TARGET_BYTES) return blob
      }
      maxEdge = Math.round(maxEdge * 0.72)
    }
  } finally {
    decoded.close()
  }
  throw new Error('图片过大，压缩后仍超过 400KB，请换一张更小的图片')
}

function replaceExtension(name: string, ext: string): string {
  const base = name.replace(/\.[^./\\]*$/, '') || 'image'
  return base + '.' + ext
}

function uploadError(message: string): Error {
  const e = new Error(message) as Error & { status?: number }
  return e
}

function xhrUpload(file: File, kind: AttachmentKind, onProgress?: (percent: number) => void): Promise<UploadedAttachment> {
  return new Promise((resolve, reject) => {
    const fd = new FormData()
    fd.append('kind', kind)
    fd.append('file', file, file.name)
    const xhr = new XMLHttpRequest()
    xhr.open('POST', '/api/attachments')
    xhr.withCredentials = true
    xhr.upload.onprogress = (evt) => {
      if (evt.lengthComputable && evt.total > 0) onProgress?.(Math.min(99, Math.round((evt.loaded / evt.total) * 100)))
    }
    xhr.onload = () => {
      let payload: { data?: UploadedAttachment; message?: string; statusMessage?: string } | null = null
      try { payload = JSON.parse(xhr.responseText || '{}') } catch { payload = null }
      if (xhr.status >= 200 && xhr.status < 300 && payload?.data) {
        onProgress?.(100)
        resolve(payload.data)
      } else {
        const err = uploadError(payload?.message || payload?.statusMessage || '上传失败，请稍后重试') as Error & { status?: number }
        err.status = xhr.status
        reject(err)
      }
    }
    xhr.onerror = () => reject(uploadError('网络错误，上传失败，请稍后重试'))
    xhr.onabort = () => reject(uploadError('已取消上传'))
    xhr.send(fd)
  })
}

export interface UseAttachmentUpload {
  uploading: Ref<boolean>
  progress: Ref<number>
  error: Ref<string>
  upload: (file: File, kind: AttachmentKind, onProgress?: (percent: number) => void) => Promise<UploadedAttachment>
  reset: () => void
}

export function useAttachmentUpload(): UseAttachmentUpload {
  const uploading = ref(false)
  const progress = ref(0)
  const error = ref('')

  async function upload(file: File, kind: AttachmentKind, onProgress?: (percent: number) => void): Promise<UploadedAttachment> {
    if (uploading.value) throw uploadError('正在上传，请稍候')
    error.value = ''
    const problem = validatePickedFile(file)
    if (problem) { error.value = problem; throw uploadError(problem) }
    uploading.value = true
    progress.value = 0
    try {
      const mime = (file.type || '').toLowerCase()
      let toSend: File = file
      if (IMAGE_MIMES.includes(mime) && mime !== 'image/gif') {
        // 已小于目标体积的图片保持原格式原样上传（避免二次压缩损失）
        if (file.size >= IMAGE_TARGET_BYTES) {
          onProgress?.(0)
          const blob = await compressImage(file)
          toSend = new File([blob], replaceExtension(file.name, 'jpg'), { type: 'image/jpeg' })
        }
      }
      if (toSend.size > ATTACHMENT_MAX_BYTES) {
        const msg = '文件不能超过 5MB（当前 ' + formatBytes(toSend.size) + '）'
        error.value = msg
        throw uploadError(msg)
      }
      return await xhrUpload(toSend, kind, (percent) => { progress.value = percent; onProgress?.(percent) })
    } catch (e) {
      const msg = (e as Error).message || '上传失败，请稍后重试'
      error.value = msg
      throw e
    } finally {
      uploading.value = false
    }
  }

  function reset() {
    progress.value = 0
    error.value = ''
  }

  return { uploading, progress, error, upload, reset }
}
