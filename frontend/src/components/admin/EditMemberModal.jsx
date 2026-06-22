import { useEffect, useState } from 'react'
import { deleteMember, updateMember } from '../../api/membersApi'
import MemberFormFields, { buildMemberPayload, memberFormFromApi } from './MemberFormFields'
import './admin.css'

export default function EditMemberModal({ open, member, onClose, onUpdated, onDeleted }) {
  const [form, setForm] = useState(memberFormFromApi(null))
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [error, setError] = useState(null)

  useEffect(() => {
    if (open && member) {
      setForm(memberFormFromApi(member))
      setError(null)
      setConfirmDelete(false)
    }
  }, [open, member])

  if (!open || !member) return null

  const busy = saving || deleting

  function handleChange(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }))
    setError(null)
  }

  function handleClose() {
    if (busy) return
    setError(null)
    setConfirmDelete(false)
    onClose()
  }

  async function handleDelete() {
    setDeleting(true)
    setError(null)
    try {
      await deleteMember(member.id)
      onDeleted?.()
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo eliminar el integrante')
      setConfirmDelete(false)
    } finally {
      setDeleting(false)
    }
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setSaving(true)
    setError(null)
    try {
      await updateMember(member.id, buildMemberPayload(form))
      onUpdated?.()
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo guardar los cambios')
    } finally {
      setSaving(false)
    }
  }

  const deleteControl = confirmDelete ? (
    <>
      <button
        type="button"
        className="admin-btn admin-btn--ghost"
        onClick={() => setConfirmDelete(false)}
        disabled={deleting}
      >
        No, volver
      </button>
      <button
        type="button"
        className="admin-btn admin-btn--danger"
        onClick={handleDelete}
        disabled={deleting}
      >
        {deleting ? 'Eliminando…' : 'Sí, eliminar'}
      </button>
    </>
  ) : (
    <button
      type="button"
      className="admin-btn admin-btn--danger"
      onClick={() => setConfirmDelete(true)}
      disabled={busy}
    >
      Eliminar integrante
    </button>
  )

  return (
    <div
      className="admin-modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-member-title"
      onClick={(e) => e.target === e.currentTarget && handleClose()}
    >
      <div className="admin-modal">
        <button
          type="button"
          className="admin-modal__close"
          onClick={handleClose}
          aria-label="Cerrar"
          disabled={busy}
        >
          ✕
        </button>
        <p className="admin-modal__eyebrow">Equipo</p>
        <h2 id="edit-member-title" className="admin-modal__title">
          Editar integrante
        </h2>
        <p className="admin-modal__role">{member.name}</p>
        {confirmDelete ? (
          <p className="edit-member-form__confirm-text">
            ¿Eliminar a <strong>{member.name}</strong>? No se puede deshacer.
          </p>
        ) : null}
        <MemberFormFields
          form={form}
          onChange={handleChange}
          error={error}
          saving={busy}
          submitLabel="Guardar cambios"
          onCancel={handleClose}
          onSubmit={handleSubmit}
          footerLeading={deleteControl}
          hideSubmit={confirmDelete}
        />
      </div>
    </div>
  )
}
