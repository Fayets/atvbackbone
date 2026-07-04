const MONTH_NAMES = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
]

export { MONTH_NAMES }

export function getMonthPeriodLabel(month, year) {
  return `${MONTH_NAMES[month - 1]} ${year}`
}

export function buildMonthPeriodOptions(referenceDate = new Date()) {
  const options = []
  const startYear = 2026
  const endYear = Math.max(startYear, referenceDate.getFullYear() + 1)

  for (let year = startYear; year <= endYear; year += 1) {
    for (let month = 1; month <= 12; month += 1) {
      options.push({
        month,
        year,
        label: getMonthPeriodLabel(month, year),
      })
    }
  }

  return options
}

export function buildMonthPeriodYears(referenceDate = new Date()) {
  const startYear = 2026
  const endYear = Math.max(startYear, referenceDate.getFullYear() + 1)
  const years = []
  for (let year = startYear; year <= endYear; year += 1) {
    years.push(year)
  }
  return years
}

export function clampMonthPeriod(period, referenceDate = new Date()) {
  const minYear = 2026
  let { month, year } = period

  if (year < minYear) {
    year = minYear
    month = 1
  }

  const maxYear = Math.max(minYear, referenceDate.getFullYear() + 1)
  if (year > maxYear) {
    year = maxYear
    month = 12
  }

  month = Math.min(12, Math.max(1, month))
  return { month, year }
}

export function getCurrentMonthPeriod(date = new Date()) {
  return clampMonthPeriod({
    month: date.getMonth() + 1,
    year: date.getFullYear(),
  }, date)
}

export function getWeekPeriodLabel(weekNumber, month, year) {
  return `Semana ${weekNumber} · ${MONTH_NAMES[month - 1]} ${year}`
}

export function getCurrentFormPeriod(date = new Date()) {
  const day = date.getDate()
  const month = date.getMonth() + 1
  const year = date.getFullYear()
  const week_number = Math.min(4, Math.ceil(day / 7))

  return {
    week_number,
    month,
    year,
    label: getWeekPeriodLabel(week_number, month, year),
  }
}
