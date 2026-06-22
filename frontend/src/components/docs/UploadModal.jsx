import { useRef, useState } from 'react'
const UPLOAD_MONTH_OPTIONS = ['Junio 2026', 'Julio 2026', 'Agosto 2026']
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

export default function UploadModal({ open, onClose, onConfirm }) {
  const inputRef = useRef(null)
  const [month, setMonth] = useState(UPLOAD_MONTH_OPTIONS[0])
  const [file, setFile] = useState(null)

  if (!open) return null

  function handleOverlayClick(e) {
    if (e.target === e.currentTarget) onClose()
  }

  function handleFileChange(e) {
    const picked = e.target.files?.[0]
    if (picked) setFile(picked)
  }

  function handleConfirm() {
    onConfirm({ month, file })
    setFile(null)
    setMonth(UPLOAD_MONTH_OPTIONS[0])
    onClose()
  }

  function handleClose() {
    setFile(null)
    onClose()
  }

  return (
    <div
      className="admin-modal-overlay docs-upload-modal"
      role="dialog"
      aria-modal="true"
      aria-labelledby="upload-doc-title"
      onClick={handleOverlayClick}
    >
      <div className="admin-modal">
        <button type="button" className="admin-modal__close" onClick={handleClose} aria-label="Cerrar">
          ✕
        </button>
        <h2 id="upload-doc-title" className="admin-modal__title">
          Subir documento madre
        </h2>
        <p className="admin-modal__role">PDF · Máx 20MB</p>

        <label className="admin-modal__eyebrow" htmlFor="upload-month">
          Mes
        </label>
        <select
          id="upload-month"
          className="month-select"
          value={month}
          onChange={(e) => setMonth(e.target.value)}
        >
          {UPLOAD_MONTH_OPTIONS.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>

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
          <p className="upload-area__text">Arrastrá el PDF acá o buscá un archivo</p>
          {file ? <p className="upload-area__file">{file.name}</p> : null}
          <input
            ref={inputRef}
            type="file"
            accept="application/pdf"
            className="upload-area__input"
            onChange={handleFileChange}
          />
        </div>

        <div className="admin-modal__actions">
          <button type="button" className="admin-btn admin-btn--secondary" onClick={handleClose}>
            Cancelar
          </button>
          <button
            type="button"
            className="admin-btn admin-btn--primary"
            onClick={handleConfirm}
            disabled={!file}
          >
            Subir documento
          </button>
        </div>
      </div>
    </div>
  )
}
