/** Quita emojis y símbolos decorativos del HTML del reporte. */
export function sanitizeReportHtml(html) {
  return String(html ?? '').replace(
    /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE00}-\u{FE0F}\u{200D}\u{2705}\u{274C}\u{26A0}\u{2714}\u{1F3AF}\u{1F4A1}\u{1F6A8}]/gu,
    '',
  )
}
