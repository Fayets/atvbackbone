import './admin.css'

export function memberFormFromApi(member) {
  if (!member) {
    return { name: '', initials: '', role: '', photo_url: '' }
  }
  return {
    name: member.name ?? '',
    initials: member.initials ?? '',
    role: member.role ?? '',
    photo_url: member.photo_url?.trim() ?? '',
  }
}

export function buildMemberPayload(form) {
  const payload = {
    name: form.name.trim(),
    initials: form.initials.trim().toUpperCase().slice(0, 3),
    role: form.role.trim(),
  }
  payload.photo_url = form.photo_url.trim()
  return payload
}

export default function MemberFormFields({
  form,
  onChange,
  error,
  saving,
  submitLabel,
  onCancel,
  onSubmit,
  footerLeading = null,
  hideSubmit = false,
}) {
  function handleChange(field) {
    return (e) => onChange(field, e.target.value)
  }

  return (
    <form className="add-member-form" onSubmit={onSubmit}>
      <label className="add-member-form__field">
        <span>Nombre</span>
        <input
          type="text"
          value={form.name}
          onChange={handleChange('name')}
          required
          autoComplete="off"
        />
      </label>
      <label className="add-member-form__field">
        <span>Iniciales (máx. 3)</span>
        <input
          type="text"
          value={form.initials}
          onChange={handleChange('initials')}
          required
          maxLength={3}
          className="font-mono-num"
          autoComplete="off"
        />
      </label>
      <label className="add-member-form__field">
        <span>Rol</span>
        <input
          type="text"
          value={form.role}
          onChange={handleChange('role')}
          required
          autoComplete="off"
        />
      </label>
      <label className="add-member-form__field">
        <span>URL de foto (opcional)</span>
        <input
          type="url"
          value={form.photo_url}
          onChange={handleChange('photo_url')}
          placeholder="https://… o vacío para foto local"
          autoComplete="off"
        />
      </label>
      {error ? <p className="add-member-form__error">{error}</p> : null}
      <div
        className={`add-member-form__actions${footerLeading ? ' add-member-form__actions--inline' : ''}`}
      >
        {footerLeading ? (
          <div className="add-member-form__actions-leading">{footerLeading}</div>
        ) : null}
        <button
          type="button"
          className="admin-btn admin-btn--ghost"
          onClick={onCancel}
          disabled={saving}
        >
          Cancelar
        </button>
        {hideSubmit ? null : (
          <button type="submit" className="admin-btn admin-btn--primary" disabled={saving}>
            {saving ? 'Guardando…' : submitLabel}
          </button>
        )}
      </div>
    </form>
  )
}
