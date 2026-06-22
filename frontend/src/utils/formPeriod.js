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
