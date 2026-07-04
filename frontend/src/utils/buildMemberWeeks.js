export const WEEKS_IN_MONTH = 4

/** Semanas del mes: estado visual + PDF por casillero (índice 0 = semana 1). */
export function buildMemberWeekData(memberId, pdfs = []) {
  const weeks = Array(WEEKS_IN_MONTH).fill(false)
  const weekPdfs = Array(WEEKS_IN_MONTH).fill(null)

  for (const pdf of pdfs) {
    if (Number(pdf.member_id) !== Number(memberId)) continue
    const index = pdf.week_number - 1
    if (index < 0 || index >= WEEKS_IN_MONTH) continue
    weekPdfs[index] = pdf
    weeks[index] = true
  }

  return { weeks, weekPdfs }
}
