import ClaudeAnalysisModal from './ClaudeAnalysisModal'

export default function ClaudeModal({ member, month, year, onClose }) {
  return (
    <ClaudeAnalysisModal
      open={Boolean(member)}
      mode="member"
      member={member}
      month={month}
      year={year}
      onClose={onClose}
      area="integrante"
      eyebrow="Claude · Análisis individual"
      title={member?.name ?? 'Integrante'}
    />
  )
}
