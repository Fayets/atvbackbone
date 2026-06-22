import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { deleteSubmissionByWeek, fetchFormTemplateByMember } from '../../api/formsApi'
import { getWeekPeriodLabel } from '../../utils/formPeriod'
import { answersFromSubmission } from '../../utils/submissionStatus'
import {
  buildSubmissionDocumentSections,
  getSubmissionAnswerBlocks,
} from '../../utils/weekSubmissionDocument'
import './admin.css'

function DocumentAnswer({ blocks }) {
  if (!blocks.length) {
    return <p className="week-doc__answer week-doc__answer--empty">—</p>
  }

  return (
    <div className="week-doc__answer-document">
      {blocks.map((block, index) => {
        if (block.type === 'choice') {
          return (
            <div
              key={`choice-${index}`}
              className={`week-doc__choice week-doc__choice--${block.inputType}${
                block.checked ? ' week-doc__choice--checked' : ''
              }`}
            >
              <span className="week-doc__choice-control" aria-hidden="true" />
              <span className="week-doc__choice-text">{block.text}</span>
            </div>
          )
        }
        if (block.type === 'line') {
          return (
            <p key={`line-${index}`} className="week-doc__answer-line">
              {block.text}
            </p>
          )
        }
        if (block.type === 'label') {
          return (
            <p key={`label-${index}`} className="week-doc__answer-label">
              {block.text}
            </p>
          )
        }
        if (block.type === 'break') {
          return <div key={`break-${index}`} className="week-doc__answer-break" aria-hidden="true" />
        }
        if (block.type === 'list') {
          return (
            <ul key={`list-${index}`} className="week-doc__answer-list">
              {block.items.map((item, itemIndex) => (
                <li key={`${index}-${itemIndex}`}>{item}</li>
              ))}
            </ul>
          )
        }
        return (
          <p key={`text-${index}`} className="week-doc__answer">
            {block.text}
          </p>
        )
      })}
    </div>
  )
}

export default function WeekSubmissionModal({
  member,
  weekNumber,
  month,
  year,
  submission,
  questions: questionsProp,
  theme = 'light',
  onClose,
  onDeleted,
}) {
  const [deleting, setDeleting] = useState(false)
  const [error, setError] = useState(null)
  const [loadedQuestions, setLoadedQuestions] = useState(null)
  const canvasRef = useRef(null)

  useEffect(() => {
    if (!member?.id || !submission) {
      setLoadedQuestions(null)
      return undefined
    }

    let cancelled = false
    setLoadedQuestions(null)
    fetchFormTemplateByMember(member.id)
      .then((template) => {
        if (!cancelled) setLoadedQuestions(template.questions ?? [])
      })
      .catch(() => {
        if (!cancelled) setLoadedQuestions(questionsProp ?? [])
      })

    return () => {
      cancelled = true
    }
  }, [member?.id, submission?.id, weekNumber, questionsProp])

  useEffect(() => {
    if (!member || !submission) return undefined

    function onKeyDown(e) {
      if (e.key === 'Escape') onClose()
    }

    window.addEventListener('keydown', onKeyDown)
    document.body.style.overflow = 'hidden'
    window.scrollTo(0, 0)
    if (canvasRef.current) canvasRef.current.scrollTop = 0

    return () => {
      window.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = ''
    }
  }, [member, submission, weekNumber, onClose])

  const sortedQuestions = useMemo(() => {
    const source = loadedQuestions ?? questionsProp ?? []
    return [...source].sort((a, b) => a.order - b.order)
  }, [loadedQuestions, questionsProp])

  const answers = useMemo(
    () => answersFromSubmission(sortedQuestions, submission),
    [sortedQuestions, submission],
  )

  const documentSections = useMemo(
    () => buildSubmissionDocumentSections(sortedQuestions, answers),
    [sortedQuestions, answers],
  )

  if (!member || !submission) return null

  async function handleDelete() {
    const ok = window.confirm(
      `¿Eliminar el formulario de ${member.name} (${getWeekPeriodLabel(weekNumber, month, year)})? El integrante podrá volver a cargarlo.`,
    )
    if (!ok) return

    setDeleting(true)
    setError(null)
    try {
      await deleteSubmissionByWeek(member.id, weekNumber, month, year)
      onDeleted?.()
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo eliminar el envío')
    } finally {
      setDeleting(false)
    }
  }

  const periodLabel = getWeekPeriodLabel(weekNumber, month, year)

  return createPortal(
    <div
      className={`week-doc-portal admin${theme === 'dark' ? ' admin--dark' : ''}`}
      role="dialog"
      aria-modal="true"
      aria-labelledby="week-submission-title"
    >
      <div className="week-doc-overlay">
        <header className="week-doc-toolbar">
          <div className="week-doc-toolbar__main">
            <p className="week-doc-toolbar__eyebrow">Formulario semanal</p>
            <h1 id="week-submission-title" className="week-doc-toolbar__title">
              {member.name} · Semana {weekNumber}
            </h1>
            <p className="week-doc-toolbar__meta">{periodLabel}</p>
          </div>
          <div className="week-doc-toolbar__actions">
            {error ? <p className="week-doc-toolbar__error">{error}</p> : null}
            <button
              type="button"
              className="admin-btn admin-btn--ghost week-doc-toolbar__btn"
              onClick={onClose}
              disabled={deleting}
            >
              Cerrar
            </button>
            <button
              type="button"
              className="admin-btn admin-btn--danger week-doc-toolbar__btn"
              onClick={handleDelete}
              disabled={deleting}
            >
              {deleting ? 'Eliminando…' : 'Eliminar envío'}
            </button>
          </div>
        </header>

        <div className="week-doc-canvas" ref={canvasRef}>
          <article className="week-doc-page">
            <header className="week-doc-page__header">
              <h2 className="week-doc-page__title">{member.name}</h2>
              <p className="week-doc-page__subtitle">{periodLabel}</p>
              {member.role ? <p className="week-doc-page__role">{member.role}</p> : null}
            </header>

            {submission.fusible_ok === false ? (
              <p className="week-doc-page__fusible">Pregunta fusible: revisar respuesta</p>
            ) : null}

            {!sortedQuestions.length ? (
              <p className="week-doc-page__loading">Cargando preguntas…</p>
            ) : null}

            <div className="week-doc-page__body">
              {documentSections.map(({ question, followUps, answer }) => {
                const blocks = getSubmissionAnswerBlocks(question, answer, followUps, answers)
                const num = question.num === '—' || question.num === '\u2014' ? '—' : question.num

                return (
                  <section
                    key={question.id}
                    className={`week-doc-section${question.is_fusible ? ' week-doc-section--fusible' : ''}`}
                  >
                    <h3 className="week-doc-section__heading">
                      <span className="week-doc-section__num">{num}</span>
                      <span className="week-doc-section__question">
                        {question.question ?? question.q}
                      </span>
                    </h3>
                    <div className="week-doc-section__answer">
                      <DocumentAnswer blocks={blocks} />
                    </div>
                  </section>
                )
              })}
            </div>
          </article>
        </div>
      </div>
    </div>,
    document.body,
  )
}
