import { useCallback, useEffect, useState } from 'react'
import { fetchClaudePromptPresets, updateClaudePromptPresets } from '../../api/claudeApi'
import { CLAUDE_AREA_LABELS } from '../../utils/claudePromptLabels'
import ClaudePromptFields from './ClaudePromptFields'
import './admin.css'

const AREA_ORDER = ['integrante', 'equipo']

export default function ClaudePromptsSettings() {
  const [presets, setPresets] = useState([])
  const [activeArea, setActiveArea] = useState('integrante')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)
  const [feedback, setFeedback] = useState(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await fetchClaudePromptPresets()
      const items = AREA_ORDER.map((area) => {
        const found = data.items?.find((row) => row.area === area)
        return (
          found ?? {
            area,
            system_instruction: '',
            user_prompt: '',
          }
        )
      })
      setPresets(items)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudieron cargar los prompts')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const active = presets.find((p) => p.area === activeArea)

  function updateActive(field, value) {
    setPresets((rows) =>
      rows.map((row) => (row.area === activeArea ? { ...row, [field]: value } : row)),
    )
    setFeedback(null)
  }

  async function handleSaveAll(e) {
    e.preventDefault()
    setSaving(true)
    setFeedback(null)
    setError(null)
    try {
      const data = await updateClaudePromptPresets(presets)
      setPresets(data.items ?? presets)
      setFeedback({ type: 'success', text: 'Prompts guardados para todos los flujos.' })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudieron guardar')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return <p className="settings-form__hint">Cargando prompts de Claude…</p>
  }

  return (
    <section className="settings-panel settings-panel--prompts">
      <header className="settings-panel__header">
        <h2 className="settings-panel__title">Prompts de Claude</h2>
        <p className="settings-panel__desc">
          Personalizá la instrucción del sistema y la pregunta para cada flujo: análisis individual
          y conclusiones del equipo.
        </p>
      </header>

      <div className="claude-prompts-tabs" role="tablist">
        {AREA_ORDER.map((area) => (
          <button
            key={area}
            type="button"
            role="tab"
            aria-selected={activeArea === area}
            className={`claude-prompts-tabs__btn${
              activeArea === area ? ' claude-prompts-tabs__btn--active' : ''
            }`}
            onClick={() => setActiveArea(area)}
          >
            {CLAUDE_AREA_LABELS[area]}
          </button>
        ))}
      </div>

      {active ? (
        <ClaudePromptFields
          systemInstruction={active.system_instruction}
          userPrompt={active.user_prompt}
          onSystemChange={(v) => updateActive('system_instruction', v)}
          onUserChange={(v) => updateActive('user_prompt', v)}
          disabled={saving}
        />
      ) : null}

      {error ? <p className="member-form__error">{error}</p> : null}
      {feedback ? (
        <p className={`settings-form__feedback settings-form__feedback--${feedback.type}`}>
          {feedback.text}
        </p>
      ) : null}

      <div className="settings-form__actions settings-panel__footer">
        <button type="button" className="admin-btn admin-btn--ghost" onClick={load} disabled={saving}>
          Recargar
        </button>
        <button type="button" className="admin-btn admin-btn--primary" onClick={handleSaveAll} disabled={saving}>
          {saving ? 'Guardando…' : 'Guardar todos los prompts'}
        </button>
      </div>
    </section>
  )
}
