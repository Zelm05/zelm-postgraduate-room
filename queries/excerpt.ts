// 摘要处理（阶段 7 定：摘要在查询后处理，列表接口不输出全文；IA.md §3.1 说明 1）
export function toPlainText(text: string): string {
  return text
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`([^`]*)`/g, '$1')
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/^\s{0,3}#{1,6}\s+/gm, '')
    .replace(/^\s{0,3}>\s?/gm, '')
    .replace(/^\s{0,3}[-*+]\s+/gm, '')
    .replace(/(\*\*|__|\*|_|~~)/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

export function makeExcerpt(content: string, maxChars: number): string {
  const plain = toPlainText(content)
  const chars = Array.from(plain)
  return chars.length > maxChars ? chars.slice(0, maxChars).join('') + '…' : plain
}
