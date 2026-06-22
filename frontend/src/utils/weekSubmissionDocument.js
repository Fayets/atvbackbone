import { attachParentQuestions, shouldShowFollowUpQuestion } from './formQuestionFlow'
import { isMultiOptionSelected, normalizeMultiAnswer } from './multiOptions'

/** Secciones del documento: pregunta principal + seguimientos visibles. */
export function buildSubmissionDocumentSections(questions, answers) {
  const enriched = attachParentQuestions(questions)
  const followUpsByParent = new Map()

  for (const q of enriched) {
    if (!q.parentQuestionId) continue
    const list = followUpsByParent.get(q.parentQuestionId) ?? []
    list.push(q)
    followUpsByParent.set(q.parentQuestionId, list)
  }

  return enriched
    .filter((q) => !q.parentQuestionId)
    .map((question) => ({
      question,
      followUps: followUpsByParent.get(question.id) ?? [],
      answer: answers[question.id],
    }))
}

function rawText(value) {
  if (value == null) return ''
  if (typeof value === 'string') return value.replace(/\r\n/g, '\n')
  if (Array.isArray(value)) return value.filter(Boolean).join('\n')
  return String(value)
}

function followUpLabel(followUp) {
  return String(followUp.question ?? followUp.q ?? '').trim()
}

function normalizeOptionCompare(text) {
  return String(text ?? '')
    .trim()
    .replace(/[.!?]+$/g, '')
    .toLowerCase()
}

function optionRoot(option) {
  const raw = String(option).trim()
  const arrowIdx = raw.indexOf('→')
  if (arrowIdx >= 0) return raw.slice(0, arrowIdx).trim()
  return raw
}

function optionLineText(option, answerText) {
  if (answerText === option) return option
  const root = optionRoot(option)
  if (
    answerText &&
    (answerText === root ||
      answerText.startsWith(`${root}\n`) ||
      answerText.startsWith(`${root} `))
  ) {
    return answerText
  }
  if (
    answerText &&
    answerText !== option &&
    (answerText.startsWith(`${option}\n`) ||
      answerText.startsWith(`${option},`) ||
      answerText.startsWith(`${option} —`) ||
      answerText.startsWith(`${option} -`) ||
      (option.length <= 3 && answerText.startsWith(option) && answerText.length > option.length))
  ) {
    return answerText
  }
  return option
}

function isSelectedOption(option, answerText) {
  if (normalizeOptionCompare(answerText) === normalizeOptionCompare(option)) return true
  if (answerText === option) return true
  if (!answerText) return false
  const root = optionRoot(option)
  if (
    root &&
    (normalizeOptionCompare(answerText) === normalizeOptionCompare(root) ||
      answerText === root ||
      answerText.startsWith(`${root}\n`) ||
      answerText.startsWith(`${root} `))
  ) {
    return true
  }
  return (
    answerText.startsWith(`${option}\n`) ||
    answerText.startsWith(`${option},`) ||
    answerText.startsWith(`${option} —`) ||
    answerText.startsWith(`${option} -`) ||
    (option.length <= 3 && answerText.startsWith(option) && answerText.length > option.length)
  )
}

function stripStandaloneBulletLines(text) {
  return String(text ?? '')
    .replace(/\r\n/g, '\n')
    .split('\n')
    .filter((line) => !isStandaloneBulletLine(line))
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

function appendFollowUpBlock(blocks, followUp, answers, allowEmpty = false) {
  const text = rawText(answers[followUp.id]).trim()
  if (!text && !allowEmpty) return
  blocks.push({ type: 'label', text: `${followUpLabel(followUp)}:` })
  if (text) appendTextBlock(blocks, text)
}

function appendChoice(blocks, { text, checked, inputType }) {
  blocks.push({ type: 'choice', text, checked, inputType })
}

const BULLET_ONLY_LINE = /^[●•]$/

function isStandaloneBulletLine(line) {
  return BULLET_ONLY_LINE.test(String(line ?? '').trim())
}

/** Export de Google Docs: el ● va solo en una línea y el texto en la siguiente. */
function isGoogleDocBulletText(text) {
  return String(text ?? '')
    .replace(/\r\n/g, '\n')
    .split('\n')
    .some((line) => isStandaloneBulletLine(line))
}

/** Viñetas inline: "● ítem" en la misma línea. */
export function parseInlineBulletItems(text) {
  const lines = String(text ?? '')
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((line) => line.trim())

  const items = []
  let current = null

  for (const line of lines) {
    if (!line || isStandaloneBulletLine(line)) continue

    const bulletMatch = line.match(/^[●•-]\s*(.*)$/)
    if (bulletMatch) {
      if (current) items.push(current)
      current = bulletMatch[1].trim()
      continue
    }

    if (current) {
      current = `${current} ${line}`
    } else {
      current = line
    }
  }

  if (current) items.push(current)
  return items
}

/** Parsea respuestas con viñetas estilo Google Docs (● suelto + salto de página). */
export function parseGoogleDocBulletBlocks(text) {
  const lines = String(text ?? '').replace(/\r\n/g, '\n').split('\n')
  const blocks = []

  let i = 0
  while (i < lines.length && !lines[i].trim()) i++
  if (i >= lines.length || !isStandaloneBulletLine(lines[i])) return null

  i++
  const firstParts = []
  while (i < lines.length) {
    const trimmed = lines[i].trim()
    if (isStandaloneBulletLine(trimmed)) break
    if (trimmed) firstParts.push(trimmed)
    i++
  }

  const firstItem = firstParts.join(' ').trim()
  if (firstItem) blocks.push({ type: 'list', items: [firstItem] })

  let emptyBulletRun = 0
  while (i < lines.length && isStandaloneBulletLine(lines[i].trim())) {
    emptyBulletRun++
    i++
  }

  const rest = lines.slice(i).join('\n').trim()
  if (!rest) return blocks.length ? blocks : null

  const restItems = rest
    .split(/\n(?=[A-ZÁÉÍÓÚÑ¿])/)
    .map((part) => part.replace(/\n/g, ' ').trim())
    .filter(Boolean)

  if (!restItems.length) return blocks.length ? blocks : null

  if (emptyBulletRun > 0 && blocks.length) {
    blocks.push({ type: 'break' })
  }

  blocks.push({ type: 'list', items: restItems })
  return blocks
}

function appendTextBlock(blocks, text) {
  const trimmed = String(text ?? '').trim()
  if (!trimmed) return

  if (isGoogleDocBulletText(trimmed)) {
    const docBlocks = parseGoogleDocBulletBlocks(trimmed)
    if (docBlocks?.length) {
      blocks.push(...docBlocks)
      return
    }
  }

  if (/^[●•-]\s/m.test(trimmed)) {
    const items = parseInlineBulletItems(trimmed)
    if (items.length) {
      blocks.push({ type: 'list', items })
      return
    }
  }

  blocks.push({ type: 'text', text: stripStandaloneBulletLines(trimmed) })
}

/** Bloques de respuesta en el mismo orden que el formulario copiado (sin reformatear). */
export function getSubmissionAnswerBlocks(question, value, followUps, answers) {
  const blocks = []

  if (question.type === 'options') {
    const answerText = rawText(value).trim()

    for (const option of question.options ?? []) {
      const selected = isSelectedOption(option, answerText)
      appendChoice(blocks, {
        text: optionLineText(option, answerText),
        checked: selected,
        inputType: 'radio',
      })

      if (selected) {
        for (const followUp of followUps) {
          if (!shouldShowFollowUpQuestion(followUp, question, answerText)) continue
          appendFollowUpBlock(blocks, followUp, answers)
        }
        continue
      }

      if (/^no$/i.test(String(option).trim())) {
        const motivoFollowUp = followUps.find((followUp) => /motivo/i.test(followUpLabel(followUp)))
        if (motivoFollowUp) appendFollowUpBlock(blocks, motivoFollowUp, answers, true)

        if (isSelectedOption(option, answerText)) {
          const detalleFollowUp = followUps.find((followUp) => /^detalle$/i.test(followUpLabel(followUp)))
          if (detalleFollowUp && rawText(answers[detalleFollowUp.id]).trim()) {
            appendFollowUpBlock(blocks, detalleFollowUp, answers)
          }
        }
      }

      if (/pendiente/i.test(String(option).trim())) {
        const pendingFollowUp = followUps.find((followUp) =>
          /nombre del cliente pendiente/i.test(followUpLabel(followUp)),
        )
        if (pendingFollowUp && rawText(answers[pendingFollowUp.id]).trim()) {
          appendFollowUpBlock(blocks, pendingFollowUp, answers)
        }
      }
    }

    const motivoFollowUp = followUps.find((followUp) => /^motivo$/i.test(followUpLabel(followUp)))
    if (motivoFollowUp && rawText(answers[motivoFollowUp.id]).trim()) {
      const shownUnderNo = /^no$/i.test(String(answerText).trim()) || /^no[\s,—-]/i.test(answerText)
      if (!shownUnderNo) appendFollowUpBlock(blocks, motivoFollowUp, answers)
    }

    const descripcionFollowUp = followUps.find((followUp) =>
      /^descripción$/i.test(followUpLabel(followUp)),
    )
    if (descripcionFollowUp && /^no, todo bajo control$/i.test(answerText)) {
      appendFollowUpBlock(blocks, descripcionFollowUp, answers, true)
    }

    if (
      question.options?.some((option) => /ninguno/i.test(String(option))) &&
      !/^ninguno/i.test(answerText)
    ) {
      blocks.push({ type: 'label', text: 'Motivo en caso de negativa:' })
    }

    if (question.options?.some((option) => /no avanc/i.test(String(option)))) {
      blocks.push({ type: 'label', text: 'Motivo:' })
    }

    if (question.options?.some((option) => /→\s*por qué/i.test(String(option)))) {
      blocks.push({ type: 'label', text: 'Motivo:' })
    }

    if (question.options?.some((option) => /→\s*qué perfil/i.test(String(option)))) {
      blocks.push({ type: 'label', text: 'Motivo:' })
    }

    return blocks
  }

  if (question.type === 'options_multi') {
    const selected = normalizeMultiAnswer(value)

    for (const option of question.options ?? []) {
      appendChoice(blocks, {
        text: option,
        checked: isMultiOptionSelected(selected, option),
        inputType: 'checkbox',
      })
    }

    for (const followUp of followUps) {
      if (!shouldShowFollowUpQuestion(followUp, question, value)) continue
      appendFollowUpBlock(blocks, followUp, answers)
    }
    return blocks
  }

  if (question.type === 'fields') {
    if (typeof value === 'string') {
      appendTextBlock(blocks, value)
      return blocks
    }

    if (value && typeof value === 'object') {
      for (const field of question.fields ?? []) {
        const text = rawText(value[field]).trim()
        if (!text) continue
        blocks.push({ type: 'label', text: `${field}:` })
        appendTextBlock(blocks, text)
      }
    }
    return blocks
  }

  appendTextBlock(blocks, rawText(value))
  return blocks
}
