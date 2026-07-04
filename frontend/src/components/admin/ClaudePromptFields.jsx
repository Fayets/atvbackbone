import './admin.css'

export default function ClaudePromptFields({
  systemInstruction,
  userPrompt,
  onSystemChange,
  onUserChange,
  disabled,
  compact,
}) {
  return (
    <div className={`claude-prompt-fields${compact ? ' claude-prompt-fields--compact' : ''}`}>
      <label className="claude-prompt-fields__label">
        Instrucción del sistema
        <span className="claude-prompt-fields__hint">
          Define el rol y el tono de Claude para este tipo de análisis.
        </span>
        <textarea
          className="claude-prompt-fields__textarea"
          rows={compact ? 4 : 6}
          value={systemInstruction}
          onChange={(e) => onSystemChange(e.target.value)}
          disabled={disabled}
          spellCheck
        />
      </label>
      <label className="claude-prompt-fields__label">
        Pregunta / pedido
        <span className="claude-prompt-fields__hint">
          Lo que Claude debe responder usando el contexto (PDFs semanales, docs de rol, etc.).
        </span>
        <textarea
          className="claude-prompt-fields__textarea"
          rows={compact ? 3 : 4}
          value={userPrompt}
          onChange={(e) => onUserChange(e.target.value)}
          disabled={disabled}
          spellCheck
        />
      </label>
    </div>
  )
}
