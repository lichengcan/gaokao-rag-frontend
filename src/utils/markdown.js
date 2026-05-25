const escapeHtml = value => String(value || '')
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;')
  .replace(/'/g, '&#39;')

const inlineMarkdown = value => escapeHtml(value)
  .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
  .replace(/`([^`]+)`/g, '<code>$1</code>')

export function renderMarkdown(value) {
  const lines = String(value || '').split(/\r?\n/)
  const html = []
  let listOpen = false

  const closeList = () => {
    if (listOpen) {
      html.push('</ul>')
      listOpen = false
    }
  }

  lines.forEach(line => {
    const trimmed = line.trim()
    if (!trimmed) {
      closeList()
      return
    }
    if (/^#{1,3}\s+/.test(trimmed)) {
      closeList()
      html.push(`<p class="md-heading">${inlineMarkdown(trimmed.replace(/^#{1,3}\s+/, ''))}</p>`)
      return
    }
    if (/^[-*]\s+/.test(trimmed)) {
      if (!listOpen) {
        html.push('<ul>')
        listOpen = true
      }
      html.push(`<li>${inlineMarkdown(trimmed.replace(/^[-*]\s+/, ''))}</li>`)
      return
    }
    closeList()
    html.push(`<p>${inlineMarkdown(trimmed)}</p>`)
  })

  closeList()
  return html.join('')
}
