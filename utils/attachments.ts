// v6 D-044 正文附件标记：附件以 Markdown 图片/链接行追加在正文末尾（![name](url) / [name](url)），
// 展示端解析尾部连续标记行，其余正文照常渲染；摘要走 toPlainText 时保留附件名。
export interface ContentAttachment {
  name: string
  url: string
  image: boolean
}

const ATTACHMENT_LINE = /^(!?)\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)$/

function sanitizeName(name: unknown): string {
  return String(typeof name === 'string' ? name : '').replace(/[\[\]\r\n]+/g, ' ').trim() || '附件'
}

/** 拆分正文与尾部附件标记行（从末尾向前扫描，遇到非标记行即停） */
export function parseContentAttachments(content: string): { body: string; attachments: ContentAttachment[] } {
  const lines = content.replace(/\r\n/g, '\n').split('\n')
  let end = lines.length
  while (end > 0 && !lines[end - 1]!.trim()) end--
  const attachments: ContentAttachment[] = []
  while (end > 0) {
    const match = ATTACHMENT_LINE.exec(lines[end - 1]!.trim())
    if (!match) break
    attachments.unshift({ image: match[1] === '!', name: match[2]!, url: match[3]! })
    end--
  }
  while (end > 0 && !lines[end - 1]!.trim()) end--
  return { body: lines.slice(0, end).join('\n'), attachments }
}

export interface AttachmentMarkerInput {
  name?: string
  original_name?: string
  url: string
  image?: boolean
  mime?: string
}

/** 把附件列表追加为尾部标记行（无附件时正文原样返回） */
export function appendAttachmentMarkers(body: string, attachments: AttachmentMarkerInput[]): string {
  if (!attachments.length) return body
  const markers = attachments.map((a) => {
    const image = a.image ?? /^image\//i.test(a.mime ?? '')
    return (image ? '![' : '[') + sanitizeName(a.name ?? a.original_name) + '](' + a.url + ')'
  })
  return (body.trim() ? body.replace(/\s+$/, '') + '\n' : '') + markers.join('\n')
}
