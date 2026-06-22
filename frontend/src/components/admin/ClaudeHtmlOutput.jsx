import { useMemo } from 'react'
import { cleanClaudeHtml, looksLikeClaudeHtml } from '../../utils/cleanClaudeHtml'
import { wrapClaudeReportFragment } from '../../utils/wrapClaudeReportHtml'
import './admin.css'

/**
 * @param {'default' | 'report'} variant
 * - default: iframe (modales)
 * - report: div en página con estilos ATV + scroll del documento padre
 */
export default function ClaudeHtmlOutput({ html, minHeight = 600, variant = 'default' }) {
  const cleaned = useMemo(() => cleanClaudeHtml(html), [html])
  const reportHtml = useMemo(
    () => (variant === 'report' ? wrapClaudeReportFragment(cleaned) : cleaned),
    [cleaned, variant],
  )

  if (!cleaned) return null

  if (!looksLikeClaudeHtml(cleaned)) {
    return (
      <pre className="claude-html-fallback" style={variant === 'default' ? { minHeight } : undefined}>
        {html}
      </pre>
    )
  }

  if (variant === 'report') {
    return (
      <div
        className="claude-html-report"
        dangerouslySetInnerHTML={{ __html: reportHtml }}
      />
    )
  }

  return (
    <iframe
      srcDoc={cleaned}
      className="claude-html-frame"
      title="Claude Analysis"
      sandbox="allow-scripts"
      style={{
        minHeight,
      }}
    />
  )
}
