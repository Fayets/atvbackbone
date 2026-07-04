import { useEffect, useRef, useState } from 'react'
import { queryClaudeMemberStream, queryClaudeTeamStream } from '../../api/claudeApi'
import { fetchClaudeConfig } from '../../api/settingsApi'
import { useClaudePromptPreset } from '../../hooks/useClaudePromptPreset'
import { getMonthPeriodLabel } from '../../utils/formPeriod'
import ClaudeHtmlOutput from './ClaudeHtmlOutput'
import ClaudePromptFields from './ClaudePromptFields'
import './admin.css'

/**
 * Modal unificado: editar prompts → generar → ver resultado.
 * mode: 'member' | 'team'
 */
export default function ClaudeAnalysisModal({
  open,
  mode,
  member,
  month,
  year,
  onClose,
  title,
  eyebrow,
  area,
}) {
  const periodLabel = getMonthPeriodLabel(month, year)
  const abortRef = useRef(null)
  const [connected, setConnected] = useState(null)
  const [phase, setPhase] = useState('prompt')
  const [loading, setLoading] = useState(false)
  const [text, setText] = useState('')
  const [error, setError] = useState(null)
  const [usage, setUsage] = useState(null)
  const [saveMsg, setSaveMsg] = useState(null)

  const {
    systemInstruction,
    userPrompt,
    setSystemInstruction,
    setUserPrompt,
    loading: promptsLoading,
    saving: promptsSaving,
    error: promptsError,
    load: reloadPrompts,
    saveAsDefault,
  } = useClaudePromptPreset(open ? area : null)

  useEffect(() => {
    if (!open) return undefined
    setPhase('prompt')
    setText('')
    setError(null)
    setUsage(null)
    setSaveMsg(null)
    let cancelled = false
    fetchClaudeConfig()
      .then((cfg) => {
        if (!cancelled) setConnected(Boolean(cfg?.connected))
      })
      .catch(() => {
        if (!cancelled) setConnected(false)
      })
    return () => {
      cancelled = true
      abortRef.current?.abort()
    }
  }, [open, member?.id, area])

  async function handleSaveDefault() {
    setSaveMsg(null)
    const ok = await saveAsDefault()
    setSaveMsg(ok ? 'Prompts guardados como predeterminados.' : null)
  }

  async function handleGenerate() {
    if (!userPrompt.trim() || !systemInstruction.trim()) {
      setError('Completá la instrucción del sistema y la pregunta.')
      return
    }

    abortRef.current?.abort()
    const controller = new AbortController()
    abortRef.current = controller

    setPhase('running')
    setLoading(true)
    setError(null)
    setText('')
    setUsage(null)

    const payload = {
      area,
      prompt: userPrompt.trim(),
      system_instruction: systemInstruction.trim(),
      include_submissions: true,
      month,
      year,
      max_tokens: 16_384,
    }

    const runStream =
      mode === 'member'
        ? queryClaudeMemberStream(
            {
              ...payload,
              member_id: member.id,
              include_role_doc: true,
              include_dailys: false,
            },
            {
              signal: controller.signal,
              onDelta: (_chunk, accumulated) => setText(accumulated),
            },
          )
        : queryClaudeTeamStream(
            {
              ...payload,
              include_role_docs: false,
            },
            {
              signal: controller.signal,
              onDelta: (_chunk, accumulated) => setText(accumulated),
            },
          )

    try {
      const result = await runStream
      setText(result.text)
      setUsage({
        model: result.model,
        cost_usd: result.cost_usd,
        input_tokens: result.input_tokens,
        output_tokens: result.output_tokens,
      })
      setPhase('done')
    } catch (err) {
      if (err?.name === 'AbortError') return
      setError(err instanceof Error ? err.message : 'No se pudo generar el análisis')
      setPhase('prompt')
    } finally {
      setLoading(false)
    }
  }

  function handleBackToPrompts() {
    abortRef.current?.abort()
    setPhase('prompt')
    setText('')
    setError(null)
    setUsage(null)
    setLoading(false)
  }

  if (!open) return null
  if (mode === 'member' && !member) return null

  const busy = loading || promptsLoading || promptsSaving
  const showResult = phase === 'running' || phase === 'done'

  return (
    <div
      className="admin-modal-overlay"
      role="dialog"
      aria-modal="true"
      onClick={(e) => e.target === e.currentTarget && !busy && onClose()}
    >
      <div className="admin-modal admin-modal--wide claude-analysis-modal">
        <button
          type="button"
          className="admin-modal__close"
          onClick={onClose}
          aria-label="Cerrar"
          disabled={busy}
        >
          ✕
        </button>
        <p className="admin-modal__eyebrow">{eyebrow}</p>
        <h2 className="admin-modal__title">{title}</h2>
        <p className="admin-modal__role">
          {mode === 'member' ? `${member.role} · ` : ''}
          {periodLabel}
        </p>

        {connected === false ? (
          <p className="admin-modal__body admin-modal__body--muted">
            Conectá la API de Claude en Configuración (ruedita del menú).
          </p>
        ) : null}

        {connected !== false && phase === 'prompt' ? (
          <>
            {promptsLoading ? (
              <p className="settings-form__hint">Cargando prompts…</p>
            ) : (
              <ClaudePromptFields
                systemInstruction={systemInstruction}
                userPrompt={userPrompt}
                onSystemChange={setSystemInstruction}
                onUserChange={setUserPrompt}
                disabled={busy}
                compact
              />
            )}
            {promptsError ? <p className="member-form__error">{promptsError}</p> : null}
            {error ? <p className="member-form__error">{error}</p> : null}
            {saveMsg ? (
              <p className="settings-form__feedback settings-form__feedback--success">{saveMsg}</p>
            ) : null}
            <div className="claude-analysis-modal__actions">
              <button type="button" className="admin-btn admin-btn--ghost" onClick={onClose} disabled={busy}>
                Cancelar
              </button>
              <button
                type="button"
                className="admin-btn admin-btn--ghost"
                onClick={reloadPrompts}
                disabled={busy}
              >
                Restaurar guardados
              </button>
              <button
                type="button"
                className="admin-btn admin-btn--ghost"
                onClick={handleSaveDefault}
                disabled={busy}
              >
                {promptsSaving ? 'Guardando…' : 'Guardar predeterminado'}
              </button>
              <button
                type="button"
                className="admin-btn admin-btn--primary"
                onClick={handleGenerate}
                disabled={busy || promptsLoading}
              >
                Generar análisis
              </button>
            </div>
          </>
        ) : null}

        {connected !== false && showResult ? (
          <>
            {loading && !text ? (
              <div className="admin-modal__loading">
                <div className="admin-modal__dots" aria-hidden="true">
                  <span className="admin-modal__dot" />
                  <span className="admin-modal__dot" />
                  <span className="admin-modal__dot" />
                </div>
                <p className="admin-modal__loading-text">Generando análisis…</p>
              </div>
            ) : null}
            {error ? <p className="member-form__error">{error}</p> : null}
            {text ? (
              <div className="claude-modal__output">
                <ClaudeHtmlOutput html={text} minHeight={600} />
                {usage ? (
                  <p className="claude-modal__meta">
                    {usage.model} · USD {usage.cost_usd?.toFixed(4)} · {usage.input_tokens} in /{' '}
                    {usage.output_tokens} out
                  </p>
                ) : null}
              </div>
            ) : null}
            {loading && text ? <p className="claude-modal__streaming">Generando HTML…</p> : null}
            <div className="claude-analysis-modal__actions">
              <button
                type="button"
                className="admin-btn admin-btn--ghost"
                onClick={handleBackToPrompts}
                disabled={loading}
              >
                Editar prompts
              </button>
              <button type="button" className="admin-btn admin-btn--primary" onClick={onClose}>
                Cerrar
              </button>
            </div>
          </>
        ) : null}
      </div>
    </div>
  )
}
