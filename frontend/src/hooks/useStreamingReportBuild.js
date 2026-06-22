import { startTransition, useCallback, useRef, useState } from 'react'
import { cleanClaudeHtml } from '../utils/cleanClaudeHtml'
import { sanitizeReportHtml } from '../utils/sanitizeReportHtml'

const PREVIEW_MIN_CHARS = 450
const THROTTLE_MS = 650

export function useStreamingReportBuild() {
  const [previewHtml, setPreviewHtml] = useState('')
  const [genProgress, setGenProgress] = useState(0)
  const [previewPulse, setPreviewPulse] = useState(false)

  const accRef = useRef('')
  const lastTickRef = useRef(0)
  const pendingTimerRef = useRef(null)
  const pulseTimerRef = useRef(null)

  const reset = useCallback(() => {
    accRef.current = ''
    lastTickRef.current = 0
    if (pendingTimerRef.current) {
      clearTimeout(pendingTimerRef.current)
      pendingTimerRef.current = null
    }
    if (pulseTimerRef.current) {
      clearTimeout(pulseTimerRef.current)
      pulseTimerRef.current = null
    }
    setPreviewHtml('')
    setGenProgress(0)
    setPreviewPulse(false)
  }, [])

  const flushPreview = useCallback((accumulated) => {
    if (accumulated.length < PREVIEW_MIN_CHARS) return
    const html = sanitizeReportHtml(cleanClaudeHtml(accumulated))
    startTransition(() => {
      setPreviewHtml(html)
    })
    setPreviewPulse(true)
    if (pulseTimerRef.current) clearTimeout(pulseTimerRef.current)
    pulseTimerRef.current = setTimeout(() => setPreviewPulse(false), 420)
  }, [])

  const onDelta = useCallback(
    (_chunk, accumulated) => {
      accRef.current = accumulated
      const len = accumulated.length
      const next = Math.min(94, Math.round(8 + 86 * (1 - Math.exp(-len / 12_000))))
      setGenProgress((prev) => (next > prev ? next : prev))

      const now = Date.now()
      const elapsed = now - lastTickRef.current

      const runFlush = () => {
        lastTickRef.current = Date.now()
        flushPreview(accRef.current)
      }

      if (elapsed >= THROTTLE_MS) {
        runFlush()
        return
      }

      if (!pendingTimerRef.current) {
        pendingTimerRef.current = setTimeout(() => {
          pendingTimerRef.current = null
          runFlush()
        }, THROTTLE_MS - elapsed)
      }
    },
    [flushPreview],
  )

  return {
    previewHtml,
    genProgress,
    previewPulse,
    onDelta,
    reset,
    setGenProgress,
    setPreviewHtml,
  }
}
