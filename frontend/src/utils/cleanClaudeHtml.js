/** Quita fences y texto previo al primer tag HTML. */
export function cleanClaudeHtml(response) {
  let html = String(response ?? '')
    .replace(/```html/gi, '')
    .replace(/```/g, '')
    .trim()

  const start = html.search(/<(?:!DOCTYPE|style|div|html|body|section|main|article)\b/i)
  if (start > 0) {
    html = html.slice(start)
  }

  return html.trim()
}

export function looksLikeClaudeHtml(response) {
  const cleaned = cleanClaudeHtml(response)
  return /<[a-z][\s\S]*>/i.test(cleaned)
}
