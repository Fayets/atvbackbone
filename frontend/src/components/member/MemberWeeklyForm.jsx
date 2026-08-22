import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  createSubmission,
  deleteSubmissionByWeek,
  updateSubmissionByWeek,
} from '../../api/formsApi'
import { isMultilineFormField } from '../../utils/formFieldTypes'
import {
  formatMultiAnswerForDisplay,
  isMultiOptionSelected,
  toggleMultiOption,
} from '../../utils/multiOptions'
import {
  formatOptionAnswer,
  getOptionDetail,
  isOptionSelected,
  parseOptionWithBlank,
} from '../../utils/optionWithBlank'
import {
  attachParentQuestions,
  getVisibleQuestions,
  shouldShowFollowUpQuestion,
} from '../../utils/formQuestionFlow'
import {
  answersFromSubmission,
  emptyAnswers,
  isSubmissionComplete,
} from '../../utils/submissionStatus'
import { DataError, DataLoading } from '../shared/DataState'
import './member-form.css'

function OptionFillField({ value, onChange, ariaLabel }) {
  const ref = useRef(null)

  const syncHeight = useCallback(() => {
    const el = ref.current
    if (!el) return
    el.style.height = '0'
    el.style.height = `${el.scrollHeight}px`
  }, [])

  useEffect(() => {
    syncHeight()
  }, [value, syncHeight])

  return (
    <div className="member-q__option-fill-wrap">
      <textarea
        ref={ref}
        className="member-q__option-fill"
        rows={1}
        value={value}
        onChange={(e) => {
          onChange(e.target.value)
          requestAnimationFrame(syncHeight)
        }}
        placeholder="Completá acá"
        aria-label={ariaLabel}
      />
    </div>
  )
}

function buildPayloadAnswers(questions, answers) {
  const payload = {}
  for (const q of questions) {
    const key = String(q.id)
    const value = answers[q.id]
    if (q.type === 'fields') {
      payload[key] = value
    } else if (q.type === 'options_multi') {
      payload[key] = Array.isArray(value) ? value : []
    } else {
      payload[key] = typeof value === 'string' ? value.trim() : value
    }
  }
  return payload
}

function QuestionInput({ question, value, onChange, readOnly, isFollowUp }) {
  const text = question.question ?? question.q
  const articleClass = `member-q${question.is_fusible ? ' member-q--fusible' : ''}${
    isFollowUp ? ' member-q--follow-up' : ''
  }`

  if (readOnly) {
    return (
      <article className={articleClass}>
        <p className="member-q__num">{question.num}</p>
        <p className="member-q__text">{text}</p>
        <p className="member-q__answer">
          {question.type === 'fields'
            ? question.fields
                ?.map((f) => `${f}: ${value?.[f] ?? '—'}`)
                .join(' · ')
            : question.type === 'options_multi'
              ? formatMultiAnswerForDisplay(value)
              : String(value || '—')}
        </p>
      </article>
    )
  }

  if (question.type === 'options' || question.type === 'options_multi') {
    const isMulti = question.type === 'options_multi'

    return (
      <article className={articleClass}>
        <p className="member-q__num">{question.num}</p>
        <p className="member-q__text">{text}</p>
        {isMulti ? (
          <p className="member-q__hint">Podés elegir más de una opción.</p>
        ) : null}
        <div className="member-q__options">
          {question.options?.map((option) => {
            const blank = parseOptionWithBlank(option)
            const selected = isMulti
              ? isMultiOptionSelected(value, option)
              : isOptionSelected(value, option)

            return (
              <div key={option} className="member-q__option-wrap">
                <label className="member-q__option">
                  <input
                    type={isMulti ? 'checkbox' : 'radio'}
                    name={`q-${question.id}`}
                    value={option}
                    checked={selected}
                    onChange={() => {
                      if (isMulti) {
                        onChange(toggleMultiOption(value, option, question.options))
                        return
                      }
                      onChange(blank ? formatOptionAnswer(option, '') : option)
                    }}
                  />
                  <span>{blank ? blank.label : option}</span>
                </label>
                {!isMulti && blank && selected ? (
                  <OptionFillField
                    value={getOptionDetail(value, option)}
                    onChange={(detail) => onChange(formatOptionAnswer(option, detail))}
                    ariaLabel={`${blank.label} — detalle`}
                  />
                ) : null}
              </div>
            )
          })}
        </div>
      </article>
    )
  }

  if (question.type === 'fields') {
    return (
      <article className={articleClass}>
        <p className="member-q__num">{question.num}</p>
        <p className="member-q__text">{text}</p>
        {question.fields?.map((field) => {
          const multiline = isMultilineFormField(field)
          return (
            <label key={field} className="member-q__field-wrap">
              <span className="member-q__field-label">{field}</span>
              {multiline ? (
                <textarea
                  className="member-q__textarea member-q__textarea--long"
                  rows={5}
                  value={value?.[field] ?? ''}
                  onChange={(e) => onChange({ ...value, [field]: e.target.value })}
                  placeholder="Podés escribir varias líneas"
                />
              ) : (
                <input
                  type="text"
                  className="member-q__input"
                  value={value?.[field] ?? ''}
                  onChange={(e) => onChange({ ...value, [field]: e.target.value })}
                />
              )}
            </label>
          )
        })}
      </article>
    )
  }

  return (
    <article className={articleClass}>
      <p className="member-q__num">{isFollowUp ? '↳' : question.num}</p>
      <p className="member-q__text">{text}</p>
      <textarea
        className={`member-q__textarea${!isFollowUp ? ' member-q__textarea--long' : ''}`}
        rows={isFollowUp ? 3 : 5}
        value={value ?? ''}
        onChange={(e) => onChange(e.target.value)}
        placeholder={
          /fathom|miros|nombre/i.test(text)
            ? 'Escribí los nombres'
            : 'Tu respuesta'
        }
      />
    </article>
  )
}

export default function MemberWeeklyForm({
  member,
  template,
  period,
  existingSubmission,
  loading,
  loadError,
  onRetry,
  onLogout,
  onSubmissionChanged,
}) {
  const questions = useMemo(
    () => attachParentQuestions(template?.questions ?? []),
    [template],
  )

  const [answers, setAnswers] = useState({})

  const visibleQuestions = useMemo(
    () => getVisibleQuestions(questions, answers),
    [questions, answers],
  )
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState(null)
  const [submitted, setSubmitted] = useState(null)
  const [submissionComplete, setSubmissionComplete] = useState(false)
  const [resetting, setResetting] = useState(false)

  const memberFirstName = member?.name?.trim().split(/\s+/)[0] || 'equipo'

  useEffect(() => {
    if (loading || !questions.length) return
    setAnswers(
      existingSubmission
        ? answersFromSubmission(questions, existingSubmission)
        : emptyAnswers(questions),
    )
    const complete = Boolean(
      existingSubmission && isSubmissionComplete(existingSubmission, questions),
    )
    setSubmissionComplete(complete)
    if (!existingSubmission) {
      setSubmitted(null)
    } else if (complete) {
      setSubmitted(existingSubmission)
    }
    // Si hay envío incompleto, no resetear submitted: el usuario puede estar en "Gracias" tras guardar.
    setSubmitError(null)
  }, [loading, existingSubmission, questions])

  function setAnswer(questionId, value) {
    setAnswers((prev) => {
      const next = { ...prev, [questionId]: value }
      const parent = questions.find((q) => q.id === questionId)
      if (parent?.type === 'options' || parent?.type === 'options_multi') {
        for (const child of questions) {
          if (
            child.parentQuestionId === questionId &&
            !shouldShowFollowUpQuestion(child, parent, value)
          ) {
            next[child.id] =
              child.type === 'fields'
                ? Object.fromEntries((child.fields ?? []).map((f) => [f, '']))
                : ''
          }
        }
      }
      return next
    })
    setSubmitError(null)
  }

  function handleContinueEditing() {
    setSubmitted(null)
    setSubmissionComplete(false)
    setSubmitError(null)
  }

  async function handleSubmit(e) {
    e.preventDefault()

    setSubmitting(true)
    setSubmitError(null)
    const payloadAnswers = buildPayloadAnswers(questions, answers)
    try {
      const result = existingSubmission
          ? await updateSubmissionByWeek(
              member.id,
              period.week_number,
              period.month,
              period.year,
              payloadAnswers,
            )
          : await createSubmission({
              member_id: member.id,
              week_number: period.week_number,
              month: period.month,
              year: period.year,
              answers: payloadAnswers,
            })
      const complete = isSubmissionComplete(result, questions)
      setAnswers(answersFromSubmission(questions, result))
      setSubmissionComplete(complete)
      setSubmitted(result)
      onSubmissionChanged?.()
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'No se pudo enviar el formulario')
    } finally {
      setSubmitting(false)
    }
  }

  async function handleResetSubmission() {
    if (!window.confirm('¿Querés volver a completar el formulario de esta semana?')) return
    setResetting(true)
    setSubmitError(null)
    try {
      await deleteSubmissionByWeek(
        member.id,
        period.week_number,
        period.month,
        period.year,
      )
      setSubmitted(null)
      setSubmissionComplete(false)
      setAnswers(emptyAnswers(questions))
      onSubmissionChanged?.()
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'No se pudo reiniciar el formulario')
    } finally {
      setResetting(false)
    }
  }

  if (loading) {
    return <DataLoading message="Cargando tu formulario…" />
  }

  if (loadError) {
    return <DataError message={loadError} onRetry={onRetry} />
  }

  if (!template || questions.length === 0) {
    return (
      <p className="member-form__empty">
        No hay formulario configurado para tu perfil. Avisale a Juan o a Sistemas.
      </p>
    )
  }

  if (submitted) {
    return (
      <div className="member-form__done">
        <p className="member-form__done-eyebrow">ATV Backbone</p>
        <p className="member-form__done-title">Gracias, {memberFirstName}</p>
        <p className="member-form__done-text">
          {submissionComplete
            ? `Recibimos tu formulario de ${period.label}.`
            : `Guardamos lo que cargaste de ${period.label}. Si te falta algo, podés seguir editando.`}
        </p>
        {submitted.fusible_ok === false ? (
          <p className="member-form__fusible-warn member-form__done-fusible">
            La pregunta fusible quedó en rojo — el equipo lo va a revisar.
          </p>
        ) : null}
        <div className="member-form__actions member-form__actions--done">
          {!submissionComplete ? (
            <button
              type="button"
              className="member-form__btn member-form__btn--primary"
              onClick={handleContinueEditing}
            >
              Seguir editando
            </button>
          ) : (
            <button
              type="button"
              className="member-form__btn member-form__btn--ghost"
              onClick={handleResetSubmission}
              disabled={resetting}
            >
              {resetting ? 'Reiniciando…' : 'Modificar respuestas'}
            </button>
          )}
          <button type="button" className="member-form__btn member-form__btn--ghost" onClick={onLogout}>
            Salir
          </button>
        </div>
        {submitError ? <p className="member-form__error">{submitError}</p> : null}
      </div>
    )
  }

  return (
    <form className="member-form" onSubmit={handleSubmit}>
      {template.description ? (
        <p className="member-form__description">{template.description}</p>
      ) : null}
      <div className="member-form__questions">
        {visibleQuestions.map((q) => (
          <QuestionInput
            key={q.id}
            question={q}
            value={answers[q.id]}
            onChange={(val) => setAnswer(q.id, val)}
            isFollowUp={Boolean(q.parentQuestionId)}
          />
        ))}
      </div>
      {submitError ? <p className="member-form__error">{submitError}</p> : null}
      <div className="member-form__actions">
        <button type="button" className="member-form__btn member-form__btn--ghost" onClick={onLogout}>
          Salir
        </button>
        <button type="submit" className="member-form__btn member-form__btn--primary" disabled={submitting}>
          {submitting ? 'Guardando…' : 'Guardar formulario'}
        </button>
      </div>
    </form>
  )
}
