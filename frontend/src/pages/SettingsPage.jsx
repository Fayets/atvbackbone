import { useCallback, useEffect, useState } from 'react'
import Topbar from '../components/admin/Topbar'
import { fetchClaudeBalance, fetchClaudeStats, resetClaudeBalance } from '../api/claudeApi'
import {
  deleteClaudeApiKey,
  fetchClaudeConfig,
  saveClaudeApiKey,
  testClaudeConnection,
} from '../api/settingsApi'
import ClaudePromptsSettings from '../components/admin/ClaudePromptsSettings'
import { DataError, DataLoading } from '../components/shared/DataState'
import '../components/admin/admin.css'

const SOURCE_LABELS = {
  database: 'Guardada en Backbone',
  env: 'Variable de entorno (ANTHROPIC_API_KEY)',
  none: 'Sin configurar',
}

export default function SettingsPage({ onMenuClick, theme, onToggleTheme }) {
  const [config, setConfig] = useState(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(null)
  const [apiKey, setApiKey] = useState('')
  const [saving, setSaving] = useState(false)
  const [testing, setTesting] = useState(false)
  const [removing, setRemoving] = useState(false)
  const [feedback, setFeedback] = useState(null)
  const [stats, setStats] = useState(null)
  const [balance, setBalance] = useState(null)
  const [balanceInput, setBalanceInput] = useState('')
  const [usageLoading, setUsageLoading] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    setLoadError(null)
    try {
      const data = await fetchClaudeConfig()
      setConfig(data)
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'No se pudo cargar la configuración')
      setConfig(null)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const loadUsage = useCallback(async () => {
    if (!config?.connected) {
      setStats(null)
      setBalance(null)
      return
    }
    setUsageLoading(true)
    try {
      const [s, b] = await Promise.all([fetchClaudeStats(), fetchClaudeBalance()])
      setStats(s)
      setBalance(b)
      setBalanceInput(String(b.balance_usd ?? ''))
    } catch {
      setStats(null)
      setBalance(null)
    } finally {
      setUsageLoading(false)
    }
  }, [config?.connected])

  useEffect(() => {
    loadUsage()
  }, [loadUsage])

  async function handleSave(e) {
    e.preventDefault()
    if (!apiKey.trim()) {
      setFeedback({ type: 'error', text: 'Pegá la API key antes de guardar.' })
      return
    }

    setSaving(true)
    setFeedback(null)
    try {
      const data = await saveClaudeApiKey(apiKey.trim())
      setConfig(data)
      setApiKey('')
      setFeedback({ type: 'success', text: 'API key guardada y verificada correctamente.' })
      loadUsage()
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'No se pudo guardar la API key',
      })
    } finally {
      setSaving(false)
    }
  }

  async function handleTest() {
    setTesting(true)
    setFeedback(null)
    try {
      const result = await testClaudeConnection(apiKey.trim() || undefined)
      setFeedback({
        type: result.ok ? 'success' : 'error',
        text: result.message,
      })
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'No se pudo probar la conexión',
      })
    } finally {
      setTesting(false)
    }
  }

  async function handleResetBalance(e) {
    e.preventDefault()
    const parsed = Number(String(balanceInput).replace(',', '.'))
    if (!Number.isFinite(parsed) || parsed < 0) {
      setFeedback({ type: 'error', text: 'Ingresá un saldo válido en USD.' })
      return
    }
    setSaving(true)
    try {
      const b = await resetClaudeBalance(parsed)
      setBalance(b)
      setFeedback({ type: 'success', text: 'Saldo manual actualizado.' })
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'No se pudo actualizar el saldo',
      })
    } finally {
      setSaving(false)
    }
  }

  async function handleRemove() {
    if (!window.confirm('¿Quitar la API key guardada en Backbone?')) return

    setRemoving(true)
    setFeedback(null)
    try {
      const data = await deleteClaudeApiKey()
      setConfig(data)
      setApiKey('')
      setFeedback({ type: 'success', text: 'Clave eliminada de la base de datos.' })
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'No se pudo eliminar la clave',
      })
    } finally {
      setRemoving(false)
    }
  }

  const busy = saving || testing || removing

  return (
    <>
      <Topbar
        onMenuClick={onMenuClick}
        theme={theme}
        onToggleTheme={onToggleTheme}
        sectionTitle="Configuración"
      />
      <main className="admin__content admin__content--settings">
        {loading ? <DataLoading message="Cargando configuración…" /> : null}
        {loadError ? <DataError message={loadError} onRetry={load} /> : null}

        {!loading && !loadError ? (
          <>
          <div className="settings-claude-row">
          <section className="settings-panel settings-panel--api">
            <header className="settings-panel__header">
              <h2 className="settings-panel__title">Claude API</h2>
              <p className="settings-panel__desc">
                Conectá tu cuenta de Anthropic para habilitar análisis con Claude en el dashboard.
                Obtené una key en{' '}
                <a
                  href="https://console.anthropic.com/settings/keys"
                  target="_blank"
                  rel="noreferrer"
                >
                  console.anthropic.com
                </a>
                .
              </p>
            </header>

            <div className="settings-status">
              <span
                className={`settings-status__badge${
                  config?.connected ? ' settings-status__badge--on' : ''
                }`}
              >
                {config?.connected ? 'Conectado' : 'Sin conectar'}
              </span>
              {config?.masked_key ? (
                <p className="settings-status__key">
                  <span className="settings-status__label">Clave activa:</span>{' '}
                  <code>{config.masked_key}</code>
                </p>
              ) : null}
              <p className="settings-status__source">{SOURCE_LABELS[config?.source ?? 'none']}</p>
            </div>

            <form className="settings-form" onSubmit={handleSave}>
              <label className="settings-form__label" htmlFor="claude-api-key">
                API key
              </label>
              <input
                id="claude-api-key"
                type="password"
                className="settings-form__input"
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder="sk-ant-api03-..."
                autoComplete="off"
                disabled={busy}
              />
              <p className="settings-form__hint">
                Al guardar se valida la clave contra Anthropic. No se muestra completa después de
                guardarla.
              </p>

              {feedback ? (
                <p
                  className={`settings-form__feedback settings-form__feedback--${feedback.type}`}
                  role="status"
                >
                  {feedback.text}
                </p>
              ) : null}

              <div className="settings-form__actions">
                <button
                  type="submit"
                  className="admin-btn admin-btn--primary"
                  disabled={busy || !apiKey.trim()}
                >
                  {saving ? 'Guardando…' : 'Guardar y conectar'}
                </button>
                <button
                  type="button"
                  className="admin-btn admin-btn--ghost"
                  onClick={handleTest}
                  disabled={busy || (!apiKey.trim() && !config?.connected)}
                >
                  {testing ? 'Probando…' : 'Probar conexión'}
                </button>
                {config?.source === 'database' ? (
                  <button
                    type="button"
                    className="admin-btn admin-btn--danger"
                    onClick={handleRemove}
                    disabled={busy}
                  >
                    {removing ? 'Quitando…' : 'Quitar clave guardada'}
                  </button>
                ) : null}
              </div>
            </form>
          </section>

          <ClaudePromptsSettings />
          </div>

          {config?.connected ? (
            <section className="settings-panel settings-panel--usage">
              <div className="settings-claude-usage">
                <h3 className="settings-panel__title">Consumo del mes</h3>
                {usageLoading ? <p className="settings-form__hint">Cargando estadísticas…</p> : null}
                {!usageLoading && stats && balance ? (
                  <>
                    <div className="settings-claude-usage__grid">
                      <div className="settings-claude-usage__stat">
                        <span>Gastado (mes)</span>
                        <strong>USD {stats.month_spent_usd.toFixed(4)}</strong>
                      </div>
                      <div className="settings-claude-usage__stat">
                        <span>Tokens entrada</span>
                        <strong>{stats.month_input_tokens}</strong>
                      </div>
                      <div className="settings-claude-usage__stat">
                        <span>Tokens salida</span>
                        <strong>{stats.month_output_tokens}</strong>
                      </div>
                      <div className="settings-claude-usage__stat">
                        <span>Saldo restante</span>
                        <strong>USD {balance.remaining_usd.toFixed(2)}</strong>
                      </div>
                    </div>
                    <form className="settings-balance-form" onSubmit={handleResetBalance}>
                      <label className="settings-form__label" htmlFor="claude-balance">
                        Presupuesto manual (USD)
                      </label>
                      <input
                        id="claude-balance"
                        type="text"
                        inputMode="decimal"
                        value={balanceInput}
                        onChange={(e) => setBalanceInput(e.target.value)}
                        disabled={busy}
                      />
                      <button type="submit" className="admin-btn admin-btn--ghost" disabled={busy}>
                        Reiniciar contador
                      </button>
                    </form>
                  </>
                ) : null}
              </div>
            </section>
          ) : null}
          </>
        ) : null}
      </main>
    </>
  )
}
