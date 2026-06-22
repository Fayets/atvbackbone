import { cleanClaudeHtml } from './cleanClaudeHtml'
import { sanitizeReportHtml } from './sanitizeReportHtml'

/** Base visual Backbone · ATV BIZ (referencia dashboard semanal). */
export const ATV_REPORT_STYLES = `
@import url('https://fonts.googleapis.com/css2?family=Poppins:wght@300;400;500;600;700&display=swap');

.atv-report-root {
  font-family: 'Poppins', system-ui, sans-serif;
  background: transparent;
  color: #ffffff;
  padding: 0 0 32px;
  line-height: 1.45;
  -webkit-font-smoothing: antialiased;
}

.atv-report-root * {
  animation: none !important;
  transition: none !important;
}

.atv-report-root * {
  box-sizing: border-box;
}

.atv-report-root .atv-brand {
  font-size: 11px;
  font-weight: 500;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: #888;
  margin: 0 0 6px;
}

.atv-report-root .atv-brand strong {
  color: #ff0033;
  font-weight: 600;
}

.atv-report-root .atv-title-row {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 28px;
}

.atv-report-root .atv-title {
  font-size: clamp(28px, 4vw, 40px);
  font-weight: 600;
  letter-spacing: -0.02em;
  margin: 0;
}

.atv-report-root .atv-period {
  font-size: 13px;
  font-weight: 400;
  color: #888;
}

.atv-report-root .atv-kpis {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
  margin-bottom: 28px;
}

@media (max-width: 900px) {
  .atv-report-root .atv-kpis {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

.atv-report-root .atv-kpi {
  background: #111;
  border: 1px solid #1f1f1f;
  border-radius: 6px;
  padding: 16px 18px;
}

.atv-report-root .atv-kpi__label {
  font-size: 10px;
  font-weight: 500;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: #888;
  margin: 0 0 8px;
}

.atv-report-root .atv-kpi__value {
  font-size: clamp(22px, 3vw, 32px);
  font-weight: 600;
  margin: 0 0 4px;
  letter-spacing: -0.02em;
}

.atv-report-root .atv-kpi__value--accent {
  color: #ff0033;
}

.atv-report-root .atv-kpi__sub {
  font-size: 12px;
  font-weight: 300;
  color: #888;
  margin: 0;
}

.atv-report-root .atv-section-label {
  font-size: 10px;
  font-weight: 500;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: #666;
  margin: 0 0 14px;
}

.atv-report-root .atv-team {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 10px;
  margin-bottom: 32px;
}

@media (max-width: 1100px) {
  .atv-report-root .atv-team {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

.atv-report-root .atv-member {
  background: #111;
  border: 1px solid #1f1f1f;
  border-radius: 6px;
  padding: 14px 16px;
  min-height: 108px;
  display: flex;
  flex-direction: column;
}

.atv-report-root .atv-member__name {
  font-size: 15px;
  font-weight: 600;
  margin: 0 0 2px;
}

.atv-report-root .atv-member__role {
  font-size: 9px;
  font-weight: 500;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: #666;
  margin: 0 0 10px;
}

.atv-report-root .atv-member__status {
  font-size: 12px;
  font-weight: 500;
  margin: 0 0 auto;
  display: flex;
  align-items: center;
  gap: 6px;
}

.atv-report-root .atv-member__note {
  font-size: 11px;
  font-weight: 400;
  margin: 10px 0 0;
  line-height: 1.35;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.atv-report-root ul,
.atv-report-root ol {
  margin: 0;
  padding: 0;
  list-style: none;
}

.atv-report-root .status-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  display: inline-block;
}

.atv-report-root .status-operando { color: #3ecf8e; }
.atv-report-root .status-operando .status-dot { background: #3ecf8e; }
.atv-report-root .status-atencion { color: #e8a020; }
.atv-report-root .status-atencion .status-dot { background: #e8a020; }
.atv-report-root .status-critico { color: #ff0033; }
.atv-report-root .status-critico .status-dot { background: #ff0033; }

.atv-report-root .atv-alerts-title {
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: #ff0033;
  margin: 0 0 16px;
}

.atv-report-root .atv-alerts {
  display: flex;
  flex-direction: column;
  gap: 0;
}

.atv-report-root .atv-alert {
  display: flex;
  gap: 14px;
  align-items: flex-start;
  padding: 16px 0;
  border-bottom: 1px solid #1a1a1a;
}

.atv-report-root .atv-alert:last-child {
  border-bottom: none;
}

.atv-report-root .badge {
  flex-shrink: 0;
  font-size: 9px;
  font-weight: 600;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  padding: 4px 8px;
  border-radius: 3px;
  color: #fff;
}

.atv-report-root .badge-critico { background: #8b1530; }
.atv-report-root .badge-alto { background: #9a6b12; }
.atv-report-root .badge-info { background: #333; color: #ccc; }

.atv-report-root .atv-alert__text {
  font-size: 14px;
  font-weight: 300;
  color: #ccc;
  margin: 0;
  line-height: 1.5;
}

.atv-report-root .atv-alert__text strong {
  color: #fff;
  font-weight: 600;
}

.atv-report-root h2, .atv-report-root h3 {
  font-family: 'Poppins', sans-serif;
}
`

/**
 * Envuelve el HTML de Claude con estilos Backbone para render en página (scroll del documento).
 */
export function wrapClaudeReportFragment(html) {
  const cleaned = sanitizeReportHtml(cleanClaudeHtml(html))
  if (!cleaned) return ''
  return `<style>${ATV_REPORT_STYLES}</style><div class="atv-report-root">${cleaned}</div>`
}
