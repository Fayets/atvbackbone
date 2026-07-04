import { useEffect, useRef, useState } from 'react'
import Topbar from '../components/admin/Topbar'
import MonthPeriodSelector from '../components/admin/MonthPeriodSelector'
import ClaudeHtmlOutput from '../components/admin/ClaudeHtmlOutput'
import ConclusionsGeneratingLoader from '../components/admin/ConclusionsGeneratingLoader'
import { queryClaudeTeamStream } from '../api/claudeApi'
import { createClaudeReport, fetchClaudeReport } from '../api/claudeReportsApi'
import { fetchClaudeConfig } from '../api/settingsApi'
import { useClaudePromptPreset } from '../hooks/useClaudePromptPreset'
import { useStreamingReportBuild } from '../hooks/useStreamingReportBuild'
import { cleanClaudeHtml } from '../utils/cleanClaudeHtml'
import { sanitizeReportHtml } from '../utils/sanitizeReportHtml'
import { clampMonthPeriod, getMonthPeriodLabel } from '../utils/formPeriod'
import '../components/admin/admin.css'

export default function ConclusionsPage({
  onMenuClick,
  theme,
  onToggleTheme,
  onBack,
  initialStep = 'setup',
  viewReportId = null,
  period,
  onPeriodChange,
}) {
  const abortRef = useRef(null)
  const buildEndRef = useRef(null)

  const [reportPeriod, setReportPeriod] = useState(() => clampMonthPeriod(period))

  useEffect(() => {
    setReportPeriod(clampMonthPeriod(period))
  }, [period.month, period.year])

  function handleReportPeriodChange(next) {
    const clamped = clampMonthPeriod(next)
    setReportPeriod(clamped)
    onPeriodChange(clamped)
  }

  const [step, setStep] = useState(initialStep)
  const [config, setConfig] = useState({
    reportType: 'monthly',
    weekNumber: 1,
  })

  const [connected, setConnected] = useState(null)
  const [loading, setLoading] = useState(false)
  const [text, setText] = useState('')
  const [error, setError] = useState(null)
  const [usage, setUsage] = useState(null)
  const [savedReport, setSavedReport] = useState(null)

  const {
    previewHtml,
    genProgress,
    previewPulse,
    onDelta,
    reset: resetStreamBuild,
    setGenProgress,
    setPreviewHtml,
  } = useStreamingReportBuild()

  const [viewReport, setViewReport] = useState(null)
  const [viewLoading, setViewLoading] = useState(false)
  const [viewError, setViewError] = useState(null)

  const area = 'equipo'
  const { systemInstruction, userPrompt, loading: promptsLoading, error: promptsError } =
    useClaudePromptPreset(step === 'view' ? null : area)

  useEffect(() => {
    setStep(initialStep)
  }, [initialStep, viewReportId])

  useEffect(() => {
    if (!previewHtml || !loading) return undefined
    const id = requestAnimationFrame(() => {
      buildEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
    })
    return () => cancelAnimationFrame(id)
  }, [previewHtml, loading])

  useEffect(() => {
    if (initialStep !== 'view' || !viewReportId) return undefined
    let cancelled = false
    setViewLoading(true)
    setViewError(null)
    fetchClaudeReport(viewReportId)
      .then((report) => {
        if (!cancelled) {
          setViewReport(report)
          setStep('view')
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setViewError(err instanceof Error ? err.message : 'No se pudo cargar el reporte')
        }
      })
      .finally(() => {
        if (!cancelled) setViewLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [initialStep, viewReportId])

  useEffect(() => {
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
    }
  }, [])

  useEffect(() => {
    return () => {
      abortRef.current?.abort()
    }
  }, [])

  async function handleGenerate() {
    abortRef.current?.abort()
    const controller = new AbortController()
    abortRef.current = controller

    setStep('generate')
    setLoading(true)
    setError(null)
    setText('')
    setUsage(null)
    setSavedReport(null)
    resetStreamBuild()
    setGenProgress(4)

    const payload = {
      area,
      prompt: userPrompt.trim(),
      system_instruction: systemInstruction.trim(),
      report_type: config.reportType,
      week_number: config.reportType === 'weekly' ? config.weekNumber : null,
      include_submissions: true,
      include_role_docs: false,
      month: reportPeriod.month,
      year: reportPeriod.year,
      max_tokens: 10_240,
    }

    let generatedHtml = ''

    try {
      const result = await queryClaudeTeamStream(payload, {
        signal: controller.signal,
        onDelta,
      })
      setGenProgress(100)
      generatedHtml = sanitizeReportHtml(cleanClaudeHtml(result.text))
      setPreviewHtml(generatedHtml)
      await new Promise((r) => setTimeout(r, 220))
      setText(generatedHtml)
      setUsage({
        model: result.model,
        cost_usd: result.cost_usd,
        input_tokens: result.input_tokens,
        output_tokens: result.output_tokens,
      })

      const report = await createClaudeReport({
        report_type: config.reportType,
        week_number: config.reportType === 'weekly' ? config.weekNumber : null,
        month: reportPeriod.month,
        year: reportPeriod.year,
        html_content: generatedHtml,
        model: result.model,
        input_tokens: result.input_tokens,
        output_tokens: result.output_tokens,
        cost_usd: result.cost_usd,
      })
      setSavedReport(report)
    } catch (err) {
      if (err?.name === 'AbortError') {
        setStep('setup')
        return
      }
      setError(err instanceof Error ? err.message : 'No se pudo generar el reporte')
      setStep('setup')
    } finally {
      setLoading(false)
      setPreviewHtml('')
      if (!generatedHtml) resetStreamBuild()
    }
  }

  async function handleSetupGenerate() {
    if (config.reportType === 'weekly' && !config.weekNumber) {
      setError('Elegí la semana (1 a 4).')
      return
    }
    if (connected === false) {
      setError('Conectá la API de Claude en Configuración (ruedita del menú).')
      return
    }
    if (promptsLoading) {
      setError('Cargando prompts desde configuración…')
      return
    }
    if (promptsError) {
      setError(promptsError)
      return
    }
    if (!userPrompt.trim() || !systemInstruction.trim()) {
      setError('Configurá los prompts del área Equipo en Configuración antes de generar.')
      return
    }
    setError(null)
    await handleGenerate()
  }

  const busy = loading || promptsLoading
  const showReport = (step === 'generate' && !loading && text) || (step === 'view' && viewReport)
  const buildFade = Math.min(1, genProgress / 85)

  return (
    <div className="conclusions-atv">
      <Topbar
        onMenuClick={onMenuClick}
        theme={theme}
        onToggleTheme={onToggleTheme}
        sectionTitle="Conclusiones"
        showConclusions={false}
        showAddMember={false}
      />
      <main className="admin__content conclusions-page">
        <div
          className={`conclusions-page__inner${
            showReport ? ' conclusions-page__inner--wide' : ''
          }`}
        >
          <div className="conclusions-panel__toolbar">
            <button
              type="button"
              className="admin-btn admin-btn--ghost"
              onClick={onBack}
              disabled={loading}
            >
              ← Volver al dashboard
            </button>
          </div>

          {step === 'setup' ? (
            <section className="conclusions-panel" aria-labelledby="conclusions-setup-title">
              <p className="conclusions-panel__eyebrow">Claude · Equipo</p>
              <h1 id="conclusions-setup-title" className="conclusions-panel__title">
                Generar conclusiones
              </h1>
              <p className="conclusions-panel__lead">
                Elegí el tipo de reporte, el período y la semana si corresponde. Se usan los PDFs
                subidos y los prompts guardados en Configuración.
              </p>

              {connected === false ? (
                <p className="conclusions-panel__muted">
                  Conectá la API de Claude en Configuración (ruedita del menú).
                </p>
              ) : null}

              <fieldset className="conclusions-setup__fieldset">
                <legend className="conclusions-setup__legend">Tipo de reporte</legend>
                <div className="conclusions-setup__type-grid">
                  <label className="conclusions-setup__type-card">
                    <input
                      type="radio"
                      name="reportType"
                      value="weekly"
                      checked={config.reportType === 'weekly'}
                      onChange={() =>
                        setConfig((c) => ({
                          ...c,
                          reportType: 'weekly',
                          weekNumber: c.weekNumber || 1,
                        }))
                      }
                    />
                    <span className="conclusions-setup__type-label">Reporte semanal</span>
                    <span className="conclusions-setup__type-hint">Una semana del mes (1 a 4)</span>
                  </label>
                  <label className="conclusions-setup__type-card">
                    <input
                      type="radio"
                      name="reportType"
                      value="monthly"
                      checked={config.reportType === 'monthly'}
                      onChange={() => setConfig((c) => ({ ...c, reportType: 'monthly' }))}
                    />
                    <span className="conclusions-setup__type-label">Reporte mensual</span>
                    <span className="conclusions-setup__type-hint">Todo el mes, las cuatro semanas</span>
                  </label>
                </div>
              </fieldset>

              <fieldset className="conclusions-setup__fieldset">
                <legend className="conclusions-setup__legend">Período del reporte</legend>
                <MonthPeriodSelector value={reportPeriod} onChange={handleReportPeriodChange} />
                <p className="conclusions-setup__period-hint">
                  PDFs de {getMonthPeriodLabel(reportPeriod.month, reportPeriod.year)} que Claude
                  incluirá en el análisis.
                </p>
              </fieldset>

              {config.reportType === 'weekly' ? (
                <fieldset className="conclusions-setup__fieldset">
                  <legend className="conclusions-setup__legend">Semana</legend>
                  <div className="conclusions-setup__weeks" role="group" aria-label="Semana del mes">
                    {[1, 2, 3, 4].map((n) => {
                      const selected = config.weekNumber === n
                      return (
                        <button
                          key={n}
                          type="button"
                          className={`conclusions-setup__week-btn${
                            selected ? ' conclusions-setup__week-btn--active' : ''
                          }`}
                          aria-pressed={selected}
                          onClick={() => setConfig((c) => ({ ...c, weekNumber: n }))}
                        >
                          {n}
                        </button>
                      )
                    })}
                  </div>
                </fieldset>
              ) : null}

              {error ? <p className="member-form__error">{error}</p> : null}
              {promptsError && !error ? <p className="member-form__error">{promptsError}</p> : null}

              <div className="conclusions-panel__actions">
                <button
                  type="button"
                  className="admin-btn admin-btn--primary"
                  onClick={handleSetupGenerate}
                  disabled={busy || connected === false}
                >
                  {promptsLoading ? 'Cargando prompts…' : loading ? 'Generando…' : 'Generar reporte'}
                </button>
              </div>
            </section>
          ) : null}

          {step === 'generate' && loading ? (
            <div
              className={`conclusions-build${previewHtml ? ' conclusions-build--live' : ''}`}
              style={{ '--build-fade': buildFade }}
            >
              <ConclusionsGeneratingLoader progress={genProgress} compact={Boolean(previewHtml)} />
              {previewHtml ? (
                <div
                  className={`conclusions-page__output conclusions-page__output--building${
                    previewPulse ? ' conclusions-page__output--pulse' : ''
                  }`}
                >
                  <ClaudeHtmlOutput html={previewHtml} variant="report" />
                  <div ref={buildEndRef} className="conclusions-build__anchor" aria-hidden="true" />
                </div>
              ) : null}
            </div>
          ) : null}

          {step === 'generate' && error ? <p className="member-form__error">{error}</p> : null}

          {step === 'generate' && showReport ? (
            <div className="conclusions-page__output conclusions-page__output--revealed">
              <ClaudeHtmlOutput html={text} variant="report" />
              {usage ? (
                <p className="claude-modal__meta conclusions-page__meta">
                  {usage.model} · USD {usage.cost_usd?.toFixed(4)} · {usage.input_tokens} in /{' '}
                  {usage.output_tokens} out
                  {savedReport ? ' · Guardado en historial' : ''}
                </p>
              ) : null}
              <div className="conclusions-panel__actions">
                <button
                  type="button"
                  className="admin-btn admin-btn--ghost"
                  onClick={() => {
                    setStep('setup')
                    setText('')
                    setSavedReport(null)
                    setError(null)
                    resetStreamBuild()
                  }}
                >
                  Nuevo reporte
                </button>
              </div>
            </div>
          ) : null}

          {step === 'view' ? (
            <>
              {viewLoading ? <ConclusionsGeneratingLoader progress={0} label="Cargando reporte" /> : null}
              {viewError ? <p className="member-form__error">{viewError}</p> : null}
              {viewReport ? (
                <div className="conclusions-page__output conclusions-page__output--revealed">
                  <ClaudeHtmlOutput html={viewReport.html_content} variant="report" />
                  <p className="claude-modal__meta conclusions-page__meta">
                    {new Date(viewReport.created_at).toLocaleString('es-AR')}
                    {viewReport.model ? ` · ${viewReport.model}` : ''}
                  </p>
                </div>
              ) : null}
            </>
          ) : null}
        </div>
      </main>
    </div>
  )
}
