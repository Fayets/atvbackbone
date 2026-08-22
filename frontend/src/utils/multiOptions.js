/** Respuestas de selección múltiple (type options_multi). */

export function normalizeMultiAnswer(value) {
  if (Array.isArray(value)) {
    return value.map((v) => String(v).trim()).filter(Boolean)
  }
  const single = String(value ?? '').trim()
  return single ? [single] : []
}

export function findNingunoOption(options) {
  return (options ?? []).find((o) => /^ninguno/i.test(String(o).trim()))
}

export function toggleMultiOption(selected, option, allOptions) {
  const current = normalizeMultiAnswer(selected)
  const ninguno = findNingunoOption(allOptions)

  if (ninguno && option === ninguno) {
    return current.includes(option) ? [] : [option]
  }

  let next = ninguno ? current.filter((o) => o !== ninguno) : [...current]
  if (next.includes(option)) {
    next = next.filter((o) => o !== option)
  } else {
    next = [...next, option]
  }
  return next
}

export function isMultiOptionSelected(selected, option) {
  return normalizeMultiAnswer(selected).includes(option)
}

export function isMultiOptionsAnswerComplete(value) {
  return normalizeMultiAnswer(value).length > 0
}

export function formatMultiAnswerForDisplay(value) {
  const items = normalizeMultiAnswer(value)
  if (!items.length) return '—'
  return items.join(' · ')
}
