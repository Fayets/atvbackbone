/** Campos de tipo `fields` que deben ser textarea (texto largo). */
export function isMultilineFormField(fieldLabel) {
  const label = String(fieldLabel ?? '').trim().toLowerCase()
  if (!label) return false

  return (
    /nombres|descripción|descripcion|situación|situacion|detalle|motivo/.test(label) ||
    /por qué|por que|principal aprendizaje/.test(label) ||
    /^boost$|^mentor/i.test(label) ||
    /wins publicadas|wins reales/.test(label) ||
    label.length > 32
  )
}
