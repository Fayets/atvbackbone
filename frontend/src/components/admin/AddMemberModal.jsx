import { useState } from 'react'
import { createMember } from '../../api/membersApi'
import MemberFormFields, { buildMemberPayload, memberFormFromApi } from './MemberFormFields'
import './admin.css'

export default function AddMemberModal({ open, onClose, onCreated }) {
  const [form, setForm] = useState(memberFormFromApi(null))
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)

  if (!open) return null

  function handleChange(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }))
    setError(null)
  }

  function handleClose() {
    if (saving) return
    setForm(memberFormFromApi(null))
    setError(null)
    onClose()
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setSaving(true)
    setError(null)
    try {
      const payload = buildMemberPayload(form)
      if (!payload.photo_url) delete payload.photo_url
      await createMember(payload)
      setForm(memberFormFromApi(null))
      onCreated?.()
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo crear el integrante')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div
      className="admin-modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-member-title"
      onClick={(e) => e.target === e.currentTarget && handleClose()}
    >
      <div className="admin-modal">
        <button
          type="button"
          className="admin-modal__close"
          onClick={handleClose}
          aria-label="Cerrar"
          disabled={saving}
        >
          ✕
        </button>
        <p className="admin-modal__eyebrow">Equipo</p>
        <h2 id="add-member-title" className="admin-modal__title">
          Nuevo integrante
        </h2>
        <MemberFormFields
          form={form}
          onChange={handleChange}
          error={error}
          saving={saving}
          submitLabel="Agregar integrante"
          onCancel={handleClose}
          onSubmit={handleSubmit}
        />
      </div>
    </div>
  )
}
