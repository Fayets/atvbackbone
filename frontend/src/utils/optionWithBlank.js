/** Opciones tipo "Ninguno → Por qué: _______________" */
const BLANK_SUFFIX_RE = /_{3,}\s*$/

export function parseOptionWithBlank(option) {
  if (typeof option !== 'string' || !BLANK_SUFFIX_RE.test(option)) return null
  const prefix = option.replace(BLANK_SUFFIX_RE, '')
  return {
    option,
    prefix,
    label: prefix.trimEnd(),
  }
}

export function formatOptionAnswer(option, detail) {
  const parsed = parseOptionWithBlank(option)
  if (!parsed) return option
  return `${parsed.prefix}${String(detail ?? '')}`
}

export function isOptionSelected(storedValue, option) {
  const parsed = parseOptionWithBlank(option)
  if (!parsed) return String(storedValue ?? '') === option
  const value = String(storedValue ?? '')
  return value === option || value.startsWith(parsed.prefix)
}

export function getOptionDetail(storedValue, option) {
  const parsed = parseOptionWithBlank(option)
  if (!parsed) return ''
  const value = String(storedValue ?? '')
  if (!value.startsWith(parsed.prefix)) return ''
  return value.slice(parsed.prefix.length)
}

export function isOptionsAnswerComplete(options, storedValue) {
  const value = String(storedValue ?? '').trim()
  if (!value) return false

  for (const option of options) {
    const parsed = parseOptionWithBlank(option)
    if (!parsed) continue
    if (value === option || value.startsWith(parsed.prefix)) {
      return getOptionDetail(value, option).trim().length > 0
    }
  }

  return options.some((option) => !parseOptionWithBlank(option) && option === value)
}
