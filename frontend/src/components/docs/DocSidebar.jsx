import './docs.css'

function DocIcon({ label = 'DOC' }) {
  return (
    <span className="doc-icon" aria-hidden="true">
      {label}
    </span>
  )
}

export default function DocSidebar({
  madreDocs,
  selectedDoc,
  selectedMemberId,
  onSelectMadreDoc,
  onSelectMember,
  members = [],
}) {
  return (
    <aside className="docs-left-panel">
      <div className="panel-header">
        <h2 className="panel-title">Documentos madre</h2>
      </div>
      <div className="docs-left-panel__scroll">
        <div className="docs-madre-list">
          {madreDocs.length === 0 ? (
            <p className="doc-date">Sin documentos madre cargados</p>
          ) : null}
          {madreDocs.map((doc) => {
            const isActive =
              selectedDoc?.type === 'madre' && selectedDoc?.id === doc.id && !selectedMemberId
            return (
              <button
                key={doc.id}
                type="button"
                className={`doc-item${isActive ? ' active' : ''}`}
                onClick={() => onSelectMadreDoc(doc)}
              >
                <DocIcon label="PDF" />
                <span className="doc-item__info">
                  <span className="doc-month">{doc.month}</span>
                  <span className="doc-date font-mono-num">{doc.date}</span>
                </span>
                <span className="doc-item__badge-wrap">
                  {doc.current ? (
                    <span className="badge-current">Actual</span>
                  ) : (
                    <span className="badge-past">Anterior</span>
                  )}
                </span>
              </button>
            )
          })}
        </div>

        <section className="individual-section" aria-label="Docs individuales">
          <h3 className="ind-title">Docs individuales</h3>
          {members.map((person) => {
            const isActive = selectedMemberId === person.id
            return (
              <button
                key={person.id}
                type="button"
                className={`ind-item${isActive ? ' ind-item--active' : ''}`}
                onClick={() => onSelectMember(person)}
              >
                <span className="ind-avatar">{person.initials}</span>
                <span className="ind-name">{person.name}</span>
                <span
                  className={`ind-status ${person.doc ? 'ind-ok' : 'ind-no'}`}
                  title={person.doc ? 'Documento cargado' : 'Sin documento'}
                />
              </button>
            )
          })}
        </section>
      </div>
    </aside>
  )
}
