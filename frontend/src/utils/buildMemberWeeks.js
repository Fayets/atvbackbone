export const WEEKS_IN_MONTH = 4

/**
 * Semanas del mes: estado visual + envío por casillero (índice 0 = semana 1).
 * `weeks[i] === true` → verde en el dashboard cuando hay un envío guardado esa semana.
 */
export function buildMemberWeekData(memberId, submissions) {
  const weeks = Array(WEEKS_IN_MONTH).fill(false)
  const weekSubmissions = Array(WEEKS_IN_MONTH).fill(null)

  for (const submission of submissions) {
    if (submission.member_id !== memberId) continue
    const index = submission.week_number - 1
    if (index < 0 || index >= WEEKS_IN_MONTH) continue
    weekSubmissions[index] = submission
    weeks[index] = true
  }

  return { weeks, weekSubmissions }
}

/** [sem1, sem2, sem3, sem4] — true si hay formulario enviado (guardado) esa semana. */
export function buildMemberWeeks(memberId, submissions) {
  return buildMemberWeekData(memberId, submissions).weeks
}
