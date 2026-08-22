import { findNingunoOption, normalizeMultiAnswer } from './multiOptions'

/** Pregunta de seguimiento (num "—") ligada a la anterior numerada. */
export function attachParentQuestions(questions) {
  const sorted = [...questions].sort((a, b) => a.order - b.order)
  let lastParentId = null

  return sorted.map((q) => {
    const isFollowUp = q.num === '—' || q.num === '\u2014'
    if (isFollowUp) {
      return { ...q, parentQuestionId: lastParentId }
    }
    lastParentId = q.id
    return { ...q, parentQuestionId: null }
  })
}

function followUpLabel(question) {
  return String(question.question ?? question.q ?? '').toLowerCase()
}

function parentHasMenosDeCincoOption(options) {
  return (options ?? []).some((o) => /^menos de 5$/i.test(String(o).trim()))
}

function parentHasFaltoReportOption(options) {
  return (options ?? []).some((o) => isFaltoReportAnswer(o))
}

function isFaltoReportAnswer(answer) {
  const text = String(answer ?? '').trim()
  return /^falt[oó]/i.test(text) || /^faltaron/i.test(text)
}

/**
 * ¿Mostrar el campo de seguimiento según la respuesta del padre?
 */
export function shouldShowFollowUpQuestion(followUp, parent, parentAnswer) {
  if (!parent || !['options', 'options_multi'].includes(parent.type)) return false

  const label = followUpLabel(followUp)
  const options = parent.options ?? []

  if (parent.type === 'options_multi') {
    const selected = normalizeMultiAnswer(parentAnswer)
    if (!selected.length) return false

    const ninguno = findNingunoOption(options)
    if (ninguno && selected.length === 1 && selected[0] === ninguno) {
      return false
    }

    if (/nombre y situación/i.test(label)) {
      return selected.some((s) => /^Sí[\s—-]/i.test(s))
    }

    const safeDefault = options[0]
    return selected.some((s) => s !== safeDefault && (!ninguno || s !== ninguno))
  }

  const answer = String(parentAnswer ?? '').trim()
  if (!answer) return false

  if (/cuántas y por qué/.test(label) || (/motivo/.test(label) && parentHasMenosDeCincoOption(options))) {
    return /^menos de 5/i.test(answer)
  }

  if (/principal aprendizaje/.test(label)) {
    return answer === 'Sí' || /^Sí[\s—-]/.test(answer)
  }

  if (/motivo/.test(label) && parentHasFaltoReportOption(options)) {
    return isFaltoReportAnswer(answer)
  }

  if (/motivo|qué falló/.test(label)) {
    if (answer === 'No' || /^No\b/i.test(answer) || /^ninguno/i.test(answer)) {
      return true
    }
    // Reportes Franco: motivo si no entregó ambos
    if (options.some((o) => /sí\s*[—-]\s*ambos/i.test(String(o)))) {
      return Boolean(answer) && !/^Sí\s*[—-]\s*ambos/i.test(answer)
    }
    // Talento externo / similar: Sí suelto pide motivo
    if (options.includes('Sí') && (answer === 'Sí' || /^Sí\b/.test(answer))) {
      return true
    }
    return false
  }

  if (options.includes('Sí')) {
    return answer === 'Sí' || /^Sí[\s—-]/.test(answer)
  }

  const safeDefault = options[0]
  if (safeDefault && answer !== safeDefault) {
    return true
  }

  return false
}

export function getVisibleQuestions(questions, answers) {
  const enriched = attachParentQuestions(questions)
  return enriched.filter((q) => {
    if (!q.parentQuestionId) return true
    const parent = enriched.find((p) => p.id === q.parentQuestionId)
    return shouldShowFollowUpQuestion(q, parent, answers[q.parentQuestionId])
  })
}
