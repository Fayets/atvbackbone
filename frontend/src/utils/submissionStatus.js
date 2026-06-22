import { isMultiOptionsAnswerComplete } from './multiOptions'
import { isOptionsAnswerComplete } from './optionWithBlank'
import { getVisibleQuestions } from './formQuestionFlow'

export function emptyAnswers(questions) {
  const initial = {}
  for (const q of questions) {
    if (q.type === 'fields' && q.fields?.length) {
      initial[q.id] = Object.fromEntries(q.fields.map((f) => [f, '']))
    } else if (q.type === 'options_multi') {
      initial[q.id] = []
    } else {
      initial[q.id] = ''
    }
  }
  return initial
}

export function answersFromSubmission(questions, submission) {
  const base = emptyAnswers(questions)
  if (!submission?.answers) return base

  for (const q of questions) {
    const raw = submission.answers[String(q.id)] ?? submission.answers[q.id]
    if (raw === undefined || raw === null) continue
    if (q.type === 'fields' && typeof raw === 'object' && !Array.isArray(raw)) {
      base[q.id] = { ...base[q.id], ...raw }
    } else if (q.type === 'options_multi') {
      base[q.id] = Array.isArray(raw)
        ? raw.map((v) => String(v))
        : raw
          ? [String(raw)]
          : []
    } else {
      base[q.id] = String(raw)
    }
  }
  return base
}

export function isAnswered(question, value) {
  if (question.type === 'fields') {
    if (!question.fields?.length) return false
    return question.fields.every((field) => String(value?.[field] ?? '').trim())
  }
  if (question.type === 'options') {
    return isOptionsAnswerComplete(question.options ?? [], value)
  }
  if (question.type === 'options_multi') {
    return isMultiOptionsAnswerComplete(value)
  }
  return String(value ?? '').trim().length > 0
}

export function isSubmissionComplete(submission, questions) {
  if (!submission?.answers || !questions.length) return false
  const state = answersFromSubmission(questions, submission)
  const visible = getVisibleQuestions(questions, state)
  return visible.every((q) => isAnswered(q, state[q.id]))
}
