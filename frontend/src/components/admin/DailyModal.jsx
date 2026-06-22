import { useState } from 'react'
import './admin.css'

export default function DailyModal({ member, onClose }) {
  const [notes, setNotes] = useState('')

  if (!member) return null

  function handleSave() {
    onClose()
  }

  return (
    <div
      className="admin-modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="daily-modal-title"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="admin-modal">
        <button type="button" className="admin-modal__close" onClick={onClose} aria-label="Cerrar">
          ✕
        </button>
        <p className="admin-modal__eyebrow">Daily</p>
        <h2 id="daily-modal-title" className="admin-modal__title">
          Daily · {member.name}
        </h2>
        <p className="admin-modal__role">{member.role}</p>

        <textarea
          className="admin-modal__textarea"
          placeholder="Escribí el daily de hoy..."
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
        />

        <div className="admin-modal__actions">
          <button type="button" className="admin-btn admin-btn--secondary" onClick={onClose}>
            Cancelar
          </button>
          <button type="button" className="admin-btn admin-btn--primary" onClick={handleSave}>
            Guardar daily
          </button>
        </div>
      </div>
    </div>
  )
}
