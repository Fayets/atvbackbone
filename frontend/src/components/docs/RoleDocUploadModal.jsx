import { useRef, useState } from 'react'
import '../admin/admin.css'
import './docs.css'

function UploadArrowIcon() {
  return (
    <svg
      className="upload-area__icon"
      width="28"
      height="28"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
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

export default function RoleDocUploadModal({ open, member, onClose, onConfirm, replacing = false }) {
  const inputRef = useRef(null)
  const [file, setFile] = useState(null)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState(null)

  if (!open || !member) return null

  function handleOverlayClick(e) {
    if (e.target === e.currentTarget && !uploading) onClose()
  }

  function handleFileChange(e) {
    const picked = e.target.files?.[0]
    if (picked) {
      setFile(picked)
      setError(null)
    }
  }

  async function handleConfirm() {
    if (!file) return
    setUploading(true)
    setError(null)
    try {
      await onConfirm(file)
      setFile(null)
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo subir el documento')
    } finally {
      setUploading(false)
    }
  }

  function handleClose() {
    if (uploading) return
    setFile(null)
    setError(null)
    onClose()
  }

  return (
    <div
      className="admin-modal-overlay docs-upload-modal"
      role="dialog"
      aria-modal="true"
      aria-labelledby="upload-role-doc-title"
      onClick={handleOverlayClick}
    >
      <div className="admin-modal">
        <button
          type="button"
          className="admin-modal__close"
          onClick={handleClose}
          aria-label="Cerrar"
          disabled={uploading}
        >
          ✕
        </button>
        <h2 id="upload-role-doc-title" className="admin-modal__title">
          {replacing ? 'Reemplazar' : 'Subir'} doc de rol
        </h2>
        <p className="admin-modal__role">
          {member.name} · {member.role}
        </p>
        <p className="admin-modal__body admin-modal__body--muted">
          HTML del puesto (recomendado para Claude) o PDF. Máx 20MB.
        </p>

        <div
          className="upload-area"
          role="button"
          tabIndex={0}
          onClick={() => inputRef.current?.click()}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault()
              inputRef.current?.click()
            }
          }}
        >
          <UploadArrowIcon />
          <p className="upload-area__text">Arrastrá el HTML o PDF acá o buscá un archivo</p>
          {file ? <p className="upload-area__file">{file.name}</p> : null}
          <input
            ref={inputRef}
            type="file"
            accept=".html,.htm,text/html,application/pdf"
            className="upload-area__input"
            onChange={handleFileChange}
          />
        </div>

        {error ? <p className="add-member-form__error">{error}</p> : null}

        <div className="admin-modal__actions">
          <button
            type="button"
            className="admin-btn admin-btn--secondary"
            onClick={handleClose}
            disabled={uploading}
          >
            Cancelar
          </button>
          <button
            type="button"
            className="admin-btn admin-btn--primary"
            onClick={handleConfirm}
            disabled={!file || uploading}
          >
            {uploading ? 'Subiendo…' : replacing ? 'Reemplazar archivo' : 'Subir archivo'}
          </button>
        </div>
      </div>
    </div>
  )
}
