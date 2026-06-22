import './admin.css'

/**
 * Placeholder animado mientras Claude genera el HTML (solo CSS, sin re-render del informe).
 */
export default function ConclusionsGeneratingLoader({
  progress = 0,
  label = 'Generando reporte',
  compact = false,
}) {
  const pct = Math.min(100, Math.max(0, progress))

  return (
    <div
      className={`conclusions-generating${compact ? ' conclusions-generating--compact' : ''}`}
      role="status"
      aria-live="polite"
      aria-busy="true"
    >
      <div className="conclusions-generating__head">
        <p className="conclusions-generating__title">{label}</p>
        <span className="conclusions-generating__pct">{pct}%</span>
      </div>

      <div className="conclusions-generating__track" aria-hidden="true">
        <div className="conclusions-generating__bar" style={{ width: `${pct}%` }} />
      </div>

      <p className="conclusions-generating__hint">
        {compact
          ? 'El informe se va armando abajo a medida que Claude escribe.'
          : 'Armando el dashboard con los formularios del período.'}
      </p>

      {compact ? null : (
      <div className="conclusions-skeleton" aria-hidden="true">
        <div className="conclusions-skeleton__header">
          <span className="conclusions-skeleton__line conclusions-skeleton__line--short" />
          <span className="conclusions-skeleton__line conclusions-skeleton__line--title" />
        </div>
        <div className="conclusions-skeleton__kpis">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="conclusions-skeleton__kpi" />
          ))}
        </div>
        <div className="conclusions-skeleton__label" />
        <div className="conclusions-skeleton__team">
          {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
            <div key={i} className="conclusions-skeleton__member" />
          ))}
        </div>
        <div className="conclusions-skeleton__label conclusions-skeleton__label--alert" />
        <div className="conclusions-skeleton__alerts">
          {[0, 1, 2].map((i) => (
            <div key={i} className="conclusions-skeleton__alert" />
          ))}
        </div>
      </div>
      )}
    </div>
  )
}
