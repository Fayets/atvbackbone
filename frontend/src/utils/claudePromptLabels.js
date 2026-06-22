export const CLAUDE_AREA_LABELS = {
  integrante: 'Análisis individual (botón Claude en tarjeta)',
  equipo: 'Conclusiones del equipo',
}

export function getClaudeAreaLabel(area) {
  return CLAUDE_AREA_LABELS[area] ?? area
}
