import ClaudeAnalysisModal from './ClaudeAnalysisModal'

export default function ClaudeModal({ member, onClose }) {
  return (
    <ClaudeAnalysisModal
      open={Boolean(member)}
      mode="member"
      member={member}
      onClose={onClose}
      area="integrante"
      eyebrow="Claude · Análisis individual"
      title={member?.name ?? 'Integrante'}
    />
  )
}
