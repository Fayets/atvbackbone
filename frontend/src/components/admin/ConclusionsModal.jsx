import ClaudeAnalysisModal from './ClaudeAnalysisModal'

export default function ConclusionsModal({ open, onClose }) {
  return (
    <ClaudeAnalysisModal
      open={open}
      mode="team"
      onClose={onClose}
      area="equipo"
      eyebrow="Claude · Equipo"
      title="Análisis del equipo completo"
    />
  )
}
