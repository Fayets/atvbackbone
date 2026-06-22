import { useEffect, useState } from 'react'
import './docs.css'

function DocEmptyIcon() {
  return (
    <svg
      className="docs-empty__icon"
      width="48"
      height="48"
      viewBox="0 0 48 48"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M14 8h14l8 8v24a2 2 0 0 1-2 2H14a2 2 0 0 1-2-2V10a2 2 0 0 1 2-2z"
        stroke="currentColor"
        strokeWidth="1.4"
      />
      <path d="M28 8v8h8" stroke="currentColor" strokeWidth="1.4" />
      <path d="M18 26h12M18 32h10" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  )
}

function PdfPlaceholder() {
  return (
    <div className="pdf-page" aria-hidden="true">
      <div className="pdf-line title" />
      <div className="pdf-line subtitle" />
      <div className="pdf-spacer" />
      <div className="pdf-line full" />
      <div className="pdf-line full" />
      <div className="pdf-line medium" />
      <div className="pdf-spacer" />
      <div className="pdf-line full" />
      <div className="pdf-line full" />
      <div className="pdf-line short" />
      <div className="pdf-spacer" />
      <div className="pdf-line full" />
      <div className="pdf-line medium" />
      <div className="pdf-line full" />
      <div className="pdf-line short" />
    </div>
  )
}

export default function DocViewer({ selectedDoc, onOpenUpload, onDeleteRoleDoc }) {
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState(null)

  useEffect(() => {
    setConfirmDelete(false)
    setDeleteError(null)
  }, [selectedDoc?.memberId, selectedDoc?.id])

  async function handleConfirmDelete() {
    if (!onDeleteRoleDoc) return
    setDeleting(true)
    setDeleteError(null)
    try {
      await onDeleteRoleDoc()
      setConfirmDelete(false)
    } catch (err) {
      setDeleteError(err instanceof Error ? err.message : 'No se pudo eliminar el documento')
      setConfirmDelete(false)
    } finally {
      setDeleting(false)
    }
  }

  if (!selectedDoc) {
    return (
      <div className="docs-viewer-wrap">
        <div className="pdf-viewer pdf-viewer--empty">
          <div className="docs-empty">
            <DocEmptyIcon />
            <h2 className="docs-empty__title">Elegí un documento</h2>
            <p className="docs-empty__subtitle">
              Seleccioná un integrante en la lista para cargar o ver su doc de rol, o subí un
              documento madre.
            </p>
          </div>
        </div>
      </div>
    )
  }

  if (selectedDoc.type === 'role') {
    const meta = `ATV BIZ · Doc de rol · ${selectedDoc.role}`

    if (selectedDoc.empty || !selectedDoc.fileUrl) {
      return (
        <div className="docs-viewer-wrap">
          <div className="pdf-viewer pdf-viewer--empty">
            <div className="docs-empty">
              <DocEmptyIcon />
              <h2 className="docs-empty__title">Sin doc de rol · {selectedDoc.memberName}</h2>
              <p className="docs-empty__subtitle">
                Subí el HTML del puesto ({selectedDoc.role}). Claude lo lee mejor que un PDF.
              </p>
              <button type="button" className="drop-zone" onClick={onOpenUpload}>
                <p className="drop-zone-text">
                  Arrastrá un .html o .pdf acá o buscá un archivo
                  <br />
                  Máx 20MB
                </p>
              </button>
            </div>
          </div>
        </div>
      )
    }

    return (
      <div className="docs-viewer-wrap">
        <div className="pdf-viewer">
          <article className="pdf-preview">
            <header className="pdf-preview__header-bar">
              <div>
                <h2 className="pdf-preview__title">{selectedDoc.memberName}</h2>
                <p className="pdf-preview__meta">{meta}</p>
                {selectedDoc.fileName ? (
                  <p className="pdf-preview__meta">{selectedDoc.fileName}</p>
                ) : null}
                {confirmDelete ? (
                  <p className="pdf-preview__confirm-delete">
                    ¿Eliminar el documento de <strong>{selectedDoc.memberName}</strong>?
                  </p>
                ) : null}
                {deleteError ? <p className="pdf-preview__delete-error">{deleteError}</p> : null}
              </div>
              <div className="pdf-preview__actions">
                {!confirmDelete ? (
                  <>
                    <a
                      className="admin-btn admin-btn--ghost"
                      href={selectedDoc.fileUrl}
                      download={selectedDoc.fileName}
                      target="_blank"
                      rel="noreferrer"
                    >
                      Descargar
                    </a>
                    <button
                      type="button"
                      className="admin-btn admin-btn--primary"
                      onClick={onOpenUpload}
                      disabled={deleting}
                    >
                      Reemplazar
                    </button>
                    {onDeleteRoleDoc ? (
                      <button
                        type="button"
                        className="admin-btn admin-btn--danger"
                        onClick={() => setConfirmDelete(true)}
                        disabled={deleting}
                      >
                        Eliminar
                      </button>
                    ) : null}
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      className="admin-btn admin-btn--ghost"
                      onClick={() => setConfirmDelete(false)}
                      disabled={deleting}
                    >
                      Cancelar
                    </button>
                    <button
                      type="button"
                      className="admin-btn admin-btn--danger"
                      onClick={handleConfirmDelete}
                      disabled={deleting}
                    >
                      {deleting ? 'Eliminando…' : 'Sí, eliminar'}
                    </button>
                  </>
                )}
              </div>
            </header>

            <div
              className={`pdf-preview__iframe-slot${selectedDoc.fileKind === 'html' ? ' pdf-preview__iframe-slot--html' : ''}`}
            >
              <iframe
                src={selectedDoc.fileUrl}
                title={`Doc de rol · ${selectedDoc.memberName}`}
                sandbox="allow-same-origin"
              />
            </div>
          </article>
        </div>
      </div>
    )
  }

  const meta = `ATV BIZ · Documento madre · ${selectedDoc.date}`

  return (
    <div className="docs-viewer-wrap">
      <div className="pdf-viewer">
        <article className="pdf-preview">
          <header className="pdf-preview__header-bar">
            <div>
              <h2 className="pdf-preview__title">{selectedDoc.month}</h2>
              <p className="pdf-preview__meta">{meta}</p>
              {selectedDoc.fileName ? (
                <p className="pdf-preview__meta">{selectedDoc.fileName}</p>
              ) : null}
            </div>
            <div className="pdf-preview__actions">
              <button type="button" className="admin-btn admin-btn--ghost">
                Descargar
              </button>
              <button type="button" className="admin-btn admin-btn--primary" onClick={onOpenUpload}>
                Reemplazar
              </button>
            </div>
          </header>

          {selectedDoc.fileUrl ? (
            <div className="pdf-preview__iframe-slot">
              <iframe src={selectedDoc.fileUrl} title={`PDF ${selectedDoc.month}`} />
            </div>
          ) : (
            <PdfPlaceholder />
          )}
        </article>
      </div>
    </div>
  )
}
