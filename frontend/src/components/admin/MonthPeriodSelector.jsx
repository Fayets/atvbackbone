import {
  MONTH_NAMES,
  buildMonthPeriodYears,
  clampMonthPeriod,
  getMonthPeriodLabel,
} from '../../utils/formPeriod'
import './admin.css'

export default function MonthPeriodSelector({ value, onChange }) {
  const years = buildMonthPeriodYears()
  const safeValue = clampMonthPeriod(value)

  function handleYearChange(event) {
    onChange(clampMonthPeriod({ ...safeValue, year: Number(event.target.value) }))
  }

  function handleMonthChange(event) {
    onChange(clampMonthPeriod({ ...safeValue, month: Number(event.target.value) }))
  }

  return (
    <div className="month-period-selector">
      <span className="month-period-selector__label">Mes de formularios</span>
      <div className="month-period-selector__fields">
        <label className="month-period-selector__field">
          <span className="month-period-selector__field-label">Año</span>
          <select
            className="month-period-selector__select"
            value={safeValue.year}
            onChange={handleYearChange}
            aria-label="Seleccionar año de formularios"
          >
            {years.map((year) => (
              <option key={year} value={year}>
                {year}
              </option>
            ))}
          </select>
        </label>
        <label className="month-period-selector__field">
          <span className="month-period-selector__field-label">Mes</span>
          <select
            className="month-period-selector__select"
            value={safeValue.month}
            onChange={handleMonthChange}
            aria-label="Seleccionar mes de formularios"
          >
            {MONTH_NAMES.map((name, index) => (
              <option key={name} value={index + 1}>
                {name}
              </option>
            ))}
          </select>
        </label>
      </div>
      <span className="month-period-selector__hint">
        {getMonthPeriodLabel(safeValue.month, safeValue.year)}
      </span>
    </div>
  )
}
