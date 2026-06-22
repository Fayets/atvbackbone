import FormCard from './FormCard'
import './forms.css'

export default function FormsGrid({ members, submittedMemberIds, onSelect }) {
  return (
    <div className="forms-grid">
      {members.map((member) => (
        <FormCard
          key={member.id}
          member={member}
          hasSubmission={submittedMemberIds?.has(member.id)}
          onSelect={onSelect}
        />
      ))}
    </div>
  )
}
