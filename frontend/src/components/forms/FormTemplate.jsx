import { useEffect, useState } from 'react'
import { updateFormTemplate } from '../../api/formsApi'
import { DataError, DataLoading } from '../shared/DataState'
import './forms.css'

function cloneQuestions(list) {
  return list.map((q) => ({
    ...q,
    options: q.options ? [...q.options] : null,
    fields: q.fields ? [...q.fields] : null,
  }))
}

function linesToList(text) {
  return text
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
}

function listToLines(list) {
  return (list ?? []).join('\n')
}

function QuestionBlock({ question }) {
  const { num, type, options, fields } = question
  const text = question.question ?? question.q

  return (
    <article className="q-block">
      <p className="q-num">{num}</p>
      <p className="q-text">{text}</p>

      {(type === 'options' || type === 'options_multi') &&
        options?.map((option) => (
          <div key={option} className="q-option q-option--multi">
            {type === 'options_multi' ? '☐ ' : ''}
            {option}
          </div>
        ))}

      {type === 'field' && <div className="q-field">Campo de texto libre</div>}

      {type === 'fields' &&
        fields?.map((field) => (
          <div key={field}>
            <span className="q-field-label">{field}</span>
            <div className="q-field">Campo de texto libre</div>
          </div>
        ))}
    </article>
  )
}

function QuestionBlockEdit({ question, index, onChange, onRemove }) {
  const update = (patch) => onChange(index, { ...question, ...patch })

  const type = question.type ?? 'field'

  return (
    <article className="q-block q-block--edit">
      <div className="q-edit__row q-edit__row--meta">
        <label className="q-edit__label">
          Nº
          <input
            className="q-edit__input q-edit__input--num"
            value={question.num ?? ''}
            onChange={(e) => update({ num: e.target.value })}
          />
        </label>
        <label className="q-edit__label">
          Tipo
          <select
            className="q-edit__input"
            value={type}
            onChange={(e) => {
              const nextType = e.target.value
              const patch = { type: nextType }
              if (
                (nextType === 'options' || nextType === 'options_multi') &&
                !question.options?.length
              ) {
                patch.options = ['Sí', 'No']
                patch.fields = null
              } else if (nextType === 'fields' && !question.fields?.length) {
                patch.fields = ['Campo 1']
                patch.options = null
              } else if (nextType === 'field') {
                patch.options = null
                patch.fields = null
              }
              update(patch)
            }}
          >
            <option value="options">Opciones (una)</option>
            <option value="options_multi">Opciones (varias)</option>
            <option value="field">Texto libre</option>
            <option value="fields">Varios campos</option>
          </select>
        </label>
        <label className="q-edit__fusible">
          <input
            type="checkbox"
            checked={!!question.is_fusible}
            onChange={(e) => update({ is_fusible: e.target.checked })}
          />
          Fusible
        </label>
        <button
          type="button"
          className="q-edit__remove"
          onClick={() => onRemove(index)}
          aria-label="Eliminar pregunta"
        >
          Eliminar
        </button>
      </div>

      <label className="q-edit__label q-edit__label--full">
        Pregunta
        <textarea
          className="q-edit__textarea"
          rows={2}
          value={question.question ?? ''}
          onChange={(e) => update({ question: e.target.value })}
        />
      </label>

      {type === 'options' || type === 'options_multi' ? (
        <label className="q-edit__label q-edit__label--full">
          Opciones (una por línea)
          <textarea
            className="q-edit__textarea"
            rows={4}
            value={listToLines(question.options)}
            onChange={(e) => update({ options: linesToList(e.target.value) })}
          />
        </label>
      ) : null}

      {type === 'fields' ? (
        <label className="q-edit__label q-edit__label--full">
          Campos (uno por línea)
          <textarea
            className="q-edit__textarea"
            rows={3}
            value={listToLines(question.fields)}
            onChange={(e) => update({ fields: linesToList(e.target.value) })}
          />
        </label>
      ) : null}
    </article>
  )
}

export default function FormTemplate({
  member,
  questions,
  loading,
  error,
  onBack,
  onRetry,
  onSaved,
}) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(null)
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState(null)

  useEffect(() => {
    if (!editing) return
    setEditing(false)
    setDraft(null)
    setSaveError(null)
  }, [member?.id, member?.templateId])

  if (!member) return null

  const hasQuestions = Array.isArray(questions) && questions.length > 0
  const displayDescription = editing ? draft?.description : member.description

  function startEdit() {
    if (!hasQuestions || !member.templateId) return
    setDraft({
      description: member.description ?? '',
      questions: cloneQuestions(questions),
    })
    setSaveError(null)
    setEditing(true)
  }

  function cancelEdit() {
    setEditing(false)
    setDraft(null)
    setSaveError(null)
  }

  function updateQuestion(index, next) {
    setDraft((prev) => {
      const nextQuestions = [...prev.questions]
      nextQuestions[index] = next
      return { ...prev, questions: nextQuestions }
    })
  }

  function removeQuestion(index) {
    setDraft((prev) => ({
      ...prev,
      questions: prev.questions.filter((_, i) => i !== index),
    }))
  }

  function addQuestion() {
    setDraft((prev) => ({
      ...prev,
      questions: [
        ...prev.questions,
        {
          num: String(prev.questions.length).padStart(2, '0'),
          question: '',
          type: 'field',
          options: null,
          fields: null,
          is_fusible: false,
        },
      ],
    }))
  }

  async function handleSave() {
    if (!member.templateId || !draft) return
    setSaving(true)
    setSaveError(null)
    try {
      const payload = {
        description: draft.description.trim() || null,
        questions: draft.questions.map((q, order) => ({
          id: q.id ?? null,
          num: q.num?.trim() || '—',
          question: q.question?.trim() || '',
          type: q.type,
          options:
            q.type === 'options' || q.type === 'options_multi' ? q.options ?? [] : null,
          fields: q.type === 'fields' ? q.fields ?? [] : null,
          order,
          is_fusible: !!q.is_fusible,
        })),
      }
      const updated = await updateFormTemplate(member.templateId, payload)
      onSaved?.(updated)
      setEditing(false)
      setDraft(null)
    } catch (err) {
      setSaveError(
        err instanceof Error ? err.message : 'No se pudieron guardar los cambios',
      )
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="form-template">
      <header className="form-template__header">
        <div className="form-template__header-left">
          <button type="button" className="form-template__back" onClick={onBack}>
            ← Volver
          </button>
          <p className="form-template__breadcrumb">
            Backbone · Formularios · <strong>{member.name}</strong>
          </p>
        </div>
        <div className="form-template__header-actions">
          {editing ? (
            <>
              <button
                type="button"
                className="admin-btn admin-btn--ghost"
                onClick={cancelEdit}
                disabled={saving}
              >
                Cancelar
              </button>
              <button
                type="button"
                className="admin-btn admin-btn--primary"
                onClick={handleSave}
                disabled={saving || !draft?.questions?.length}
              >
                {saving ? 'Guardando…' : 'Guardar cambios'}
              </button>
            </>
          ) : (
            <button
              type="button"
              className="admin-btn admin-btn--ghost"
              disabled={loading || !hasQuestions || !member.templateId}
              onClick={startEdit}
            >
              Editar
            </button>
          )}
        </div>
      </header>

      <div className="form-template__body">
        <p className="form-template__eyebrow">Formulario semanal</p>
        <h1 className="form-template__title">{member.name}</h1>
        <p className="form-template__role">{member.role}</p>

        {editing ? (
          <label className="form-template__edit-desc">
            <span className="form-template__edit-desc-label">Instrucciones</span>
            <textarea
              className="q-edit__textarea"
              rows={2}
              value={draft?.description ?? ''}
              onChange={(e) =>
                setDraft((prev) => ({ ...prev, description: e.target.value }))
              }
              placeholder="Ej.: Juampi completa esto los viernes."
            />
          </label>
        ) : displayDescription ? (
          <p className="form-template__description">{displayDescription}</p>
        ) : null}

        <div className="form-template__line" />

        {saveError ? <DataError message={saveError} /> : null}
        {loading ? <DataLoading message="Cargando preguntas…" /> : null}
        {error ? <DataError message={error} onRetry={onRetry} /> : null}
        {!loading && !error && !hasQuestions ? (
          <p className="form-template__empty">
            No hay preguntas cargadas para este integrante. Corré{' '}
            <code>python seed_forms.py</code> en el backend.
          </p>
        ) : null}

        {!loading && !error && hasQuestions && !editing ? (
          <div className="form-template__questions">
            {questions.map((question, index) => (
              <QuestionBlock
                key={question.id ?? `${question.num}-${index}`}
                question={question}
              />
            ))}
          </div>
        ) : null}

        {!loading && !error && editing && draft ? (
          <>
            <div className="form-template__questions">
              {draft.questions.map((question, index) => (
                <QuestionBlockEdit
                  key={question.id ?? `new-${index}`}
                  question={question}
                  index={index}
                  onChange={updateQuestion}
                  onRemove={removeQuestion}
                />
              ))}
            </div>
            <button
              type="button"
              className="form-template__add-q admin-btn admin-btn--ghost"
              onClick={addQuestion}
              disabled={saving}
            >
              + Agregar pregunta
            </button>
          </>
        ) : null}
      </div>
    </div>
  )
}
