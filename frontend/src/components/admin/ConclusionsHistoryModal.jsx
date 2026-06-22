import { useEffect, useState } from 'react'
import { fetchClaudeReports } from '../../api/claudeReportsApi'
import './admin.css'

function formatDate(iso) {
  try {
    return new Date(iso).toLocaleString('es-AR', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  } catch {
    return iso
  }
}

export default function ConclusionsHistoryModal({ open, onClose, onOpenReport }) {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  useEffect(() => {
    if (!open) return undefined
    let cancelled = false
    setLoading(true)
    setError(null)
    fetchClaudeReports()
      .then((list) => {
        if (!cancelled) setItems(Array.isArray(list) ? list : [])
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'No se pudo cargar el historial')
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [open])

  if (!open) return null

  return (
    <div
      className="admin-modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="conclusions-history-title"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="admin-modal admin-modal--wide">
        <button type="button" className="admin-modal__close" onClick={onClose} aria-label="Cerrar">
          ✕
        </button>
        <p className="admin-modal__eyebrow">Claude · Equipo</p>
        <h2 id="conclusions-history-title" className="admin-modal__title">
          Historial de conclusiones
        </h2>
        <p className="admin-modal__body admin-modal__body--muted">
          Cada reporte generado queda guardado con fecha y resumen. Tocá uno para abrirlo en pantalla completa.
        </p>

        {loading ? <p className="settings-form__hint">Cargando historial…</p> : null}
        {error ? <p className="member-form__error">{error}</p> : null}

        <ul className="conclusions-history__list" aria-label="Análisis anteriores">
          {!loading && !error && items.length === 0 ? (
            <li className="conclusions-history__empty">Todavía no hay conclusiones guardadas.</li>
          ) : null}
          {items.map((item) => (
            <li key={item.id}>
              <button
                type="button"
                className="conclusions-history__item"
                onClick={() => {
                  onOpenReport?.(item.id)
                  onClose()
                }}
              >
                <span className="conclusions-history__item-title">{item.title}</span>
                <span className="conclusions-history__item-summary">{item.summary}</span>
                <span className="conclusions-history__item-meta">{formatDate(item.created_at)}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
