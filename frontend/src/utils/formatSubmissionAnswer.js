/**
 * Mejora legibilidad de respuestas guardadas (seed/API) que perdieron saltos de línea.
 */
export function formatSubmissionAnswerText(text) {
  if (text == null) return ''
  let s = String(text).replace(/\r\n/g, '\n').trim()
  if (!s) return s

  // Espacio faltante tras dos puntos: "motivo:Texto" → "motivo: Texto"
  s = s.replace(/:([^\s\n\d/])/g, ': $1')

  // Punto y aparte antes de ítems numerados: "… 2. …" / "… 3. …"
  s = s.replace(/(?<=[.!?])\s+(?=\d+\.\s)/g, '\n\n')
  s = s.replace(/(?<=\d\.)\s+(?=\S)/g, ' ')
  s = s.replace(/(?<=[^\d.!?])\s+(?=\d+\.\s)/g, '\n\n')

  // Sub-ítems con letra: "a. … b. …" (no tras número de lista "1.")
  s = s.replace(/(?<=[a-z])(?<=[.!?])\s+(?=[a-z]\.\s)/gi, '\n')
  s = s.replace(/(?<=[^\d\s])\s+(?=[a-z]\.\s)/gi, '\n')

  // Párrafos en listas largas de clientes: ". Nombre — …"
  s = s.replace(/\.\s+(?=[A-ZÁÉÍÓÚÑ][^\n.]{2,}\s*—)/g, '.\n\n')

  // Oraciones seguidas: ". Ahora…" (no listas "1. …")
  s = s.replace(/([a-záéíóúñ?)"'])\.\s+(?=[A-ZÁÉÍÓÚÑ])/g, '$1.\n\n')

  return s
}
