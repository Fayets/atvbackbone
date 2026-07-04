import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  deleteSubmissionPdf,
  submissionPdfFileUrl,
  tryFetchSubmissionPdfByWeek,
  uploadSubmissionPdf,
} from '../../api/submissionPdfsApi'
import { getWeekPeriodLabel } from '../../utils/formPeriod'
import './admin.css'

function UploadArrowIcon() {
  return (
    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M12 4v12M12 4l-4 4M12 4l4 4M5 20h14"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export default function WeekFormModal({
  member,
  weekNumber,
  month,
  year,
  pdf: pdfProp,
  theme = 'light',
  onClose,
  onUpdated,
}) {
  const [pdf, setPdf] = useState(pdfProp ?? null)
  const [loadingPdf, setLoadingPdf] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [error, setError] = useState(null)
  const inputRef = useRef(null)
  const canvasRef = useRef(null)

  useEffect(() => {
    if (!member?.id || !weekNumber) return undefined

    let cancelled = false
    setLoadingPdf(true)
    setError(null)
    setConfirmDelete(false)

    const initialPdf = pdfProp ?? null
    setPdf(initialPdf)

    tryFetchSubmissionPdfByWeek(member.id, weekNumber, month, year)
      .then((loadedPdf) => {
        if (cancelled) return
        setPdf(loadedPdf ?? initialPdf)
      })
      .catch((err) => {
        if (cancelled) return
        if (initialPdf?.file_url) {
          setPdf(initialPdf)
          return
        }
        setError(err instanceof Error ? err.message : 'No se pudo cargar el PDF')
      })
      .finally(() => {
        if (!cancelled) setLoadingPdf(false)
      })

    return () => {
      cancelled = true
    }
  }, [pdfProp, member?.id, weekNumber, month, year])

  useEffect(() => {
    if (!member) return undefined

    function onKeyDown(e) {
      if (e.key === 'Escape' && !uploading && !deleting) onClose()
    }

    window.addEventListener('keydown', onKeyDown)
    document.body.style.overflow = 'hidden'
    window.scrollTo(0, 0)
    if (canvasRef.current) canvasRef.current.scrollTop = 0

    return () => {
      window.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = ''
    }
  }, [member, weekNumber, onClose, uploading, deleting])

  if (!member || !weekNumber) return null

  const periodLabel = getWeekPeriodLabel(weekNumber, month, year)
  const hasPdf = Boolean(pdf?.file_url)
  const pdfUrl = submissionPdfFileUrl(pdf?.file_url)

  async function handleUpload(file) {
    if (!file) return
    setUploading(true)
    setError(null)
    try {
      const saved = await uploadSubmissionPdf(member.id, weekNumber, month, year, file)
      setPdf(saved)
      onUpdated?.()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo subir el PDF')
    } finally {
      setUploading(false)
    }
  }

  async function handleDeletePdf() {
    setDeleting(true)
    setError(null)
    try {
      await deleteSubmissionPdf(member.id, weekNumber, month, year)
      setPdf(null)
      setConfirmDelete(false)
      onUpdated?.()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo eliminar el PDF')
    } finally {
      setDeleting(false)
    }
  }

  function handleFileInputChange(event) {
    const picked = event.target.files?.[0]
    if (picked) handleUpload(picked)
    event.target.value = ''
  }

  return createPortal(
    <div
      className={`week-doc-portal admin${theme === 'dark' ? ' admin--dark' : ''}`}
      role="dialog"
      aria-modal="true"
      aria-labelledby="week-form-title"
    >
      <div className="week-doc-overlay">
        <header className="week-doc-toolbar">
          <div className="week-doc-toolbar__main">
            <p className="week-doc-toolbar__eyebrow">Formulario semanal</p>
            <h1 id="week-form-title" className="week-doc-toolbar__title">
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
              disabled={uploading || deleting}
            >
              Cerrar
            </button>
          </div>
        </header>

        <div className="week-doc-canvas" ref={canvasRef}>
          {loadingPdf ? (
            <p className="week-form-upload__status week-form-upload__status--center">
              Cargando PDF…
            </p>
          ) : null}

          {!loadingPdf && !hasPdf ? (
            <article className="week-form-upload">
              <h2 className="week-form-upload__title">Subir formulario en PDF</h2>
              <p className="week-form-upload__subtitle">
                Exportá el Google Doc como PDF y subilo acá. Así lo ves tal cual lo escribió{' '}
                {member.name}, con imágenes y formato incluidos.
              </p>
              <div
                className="week-form-upload__drop"
                role="button"
                tabIndex={0}
                onClick={() => !uploading && inputRef.current?.click()}
                onKeyDown={(e) => {
                  if ((e.key === 'Enter' || e.key === ' ') && !uploading) {
                    e.preventDefault()
                    inputRef.current?.click()
                  }
                }}
              >
                <UploadArrowIcon />
                <p className="week-form-upload__drop-text">
                  Arrastrá el PDF acá o buscá un archivo
                  <br />
                  Máx 20MB
                </p>
                <input
                  ref={inputRef}
                  type="file"
                  accept=".pdf,application/pdf"
                  className="week-form-upload__input"
                  onChange={handleFileInputChange}
                  disabled={uploading}
                />
              </div>
              {uploading ? <p className="week-form-upload__status">Subiendo…</p> : null}
            </article>
          ) : null}

          {!loadingPdf && hasPdf ? (
            <article className="week-form-pdf">
              <header className="week-form-pdf__header">
                <div className="week-form-pdf__info">
                  <span className="week-form-pdf__badge">PDF</span>
                  <div className="week-form-pdf__info-text">
                    <h2 className="week-form-pdf__title">{pdf.file_name}</h2>
                    <p className="week-form-pdf__meta">{periodLabel}</p>
                  </div>
                  {confirmDelete ? (
                    <p className="week-form-pdf__confirm">
                      ¿Eliminar el PDF de {member.name}?
                    </p>
                  ) : null}
                </div>
                <div className="week-form-pdf__actions">
                  {!confirmDelete ? (
                    <>
                      <a
                        className="admin-btn admin-btn--ghost week-form-pdf__btn"
                        href={pdfUrl}
                        download={pdf.file_name}
                        target="_blank"
                        rel="noreferrer"
                      >
                        Descargar
                      </a>
                      <button
                        type="button"
                        className="admin-btn admin-btn--danger week-form-pdf__btn"
                        onClick={() => setConfirmDelete(true)}
                        disabled={deleting}
                      >
                        Eliminar PDF
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        className="admin-btn admin-btn--ghost week-form-pdf__btn"
                        onClick={() => setConfirmDelete(false)}
                        disabled={deleting}
                      >
                        Cancelar
                      </button>
                      <button
                        type="button"
                        className="admin-btn admin-btn--danger week-form-pdf__btn"
                        onClick={handleDeletePdf}
                        disabled={deleting}
                      >
                        {deleting ? 'Eliminando…' : 'Sí, eliminar'}
                      </button>
                    </>
                  )}
                </div>
              </header>
              <div className="week-form-pdf__frame">
                <object
                  data={pdfUrl}
                  type="application/pdf"
                  className="week-form-pdf__object"
                  aria-label={`Formulario ${member.name} · Semana ${weekNumber}`}
                >
                  <iframe
                    src={pdfUrl}
                    title={`Formulario ${member.name} · Semana ${weekNumber}`}
                    className="week-form-pdf__iframe"
                  />
                </object>
              </div>
            </article>
          ) : null}
        </div>
      </div>
    </div>,
    document.body,
  )
}
