import { useCallback, useEffect, useState } from 'react'
import Topbar from '../components/admin/Topbar'
import DocSidebar from '../components/docs/DocSidebar'
import DocViewer from '../components/docs/DocViewer'
import UploadModal from '../components/docs/UploadModal'
import RoleDocUploadModal from '../components/docs/RoleDocUploadModal'
import { useMembersContext } from '../context/MembersContext'
import { DataError, DataLoading } from '../components/shared/DataState'
import {
  deleteRoleDocument,
  fetchRoleDocuments,
  replaceRoleDocument,
  roleDocumentFileUrl,
  uploadRoleDocument,
} from '../api/roleDocumentsApi'
import '../components/admin/admin.css'
import '../components/docs/docs.css'

function roleDocKind(fileName) {
  const lower = (fileName || '').toLowerCase()
  if (lower.endsWith('.html') || lower.endsWith('.htm')) return 'html'
  if (lower.endsWith('.pdf')) return 'pdf'
  return 'file'
}

function roleDocToViewer(doc, member) {
  const fileName = doc?.file_name
  return {
    type: 'role',
    id: doc?.id ?? `member-${member.id}`,
    memberId: member.id,
    memberName: member.name,
    role: member.role,
    fileName,
    fileKind: roleDocKind(fileName),
    fileUrl: doc ? roleDocumentFileUrl(doc.file_url) : null,
    uploadedAt: doc?.uploaded_at,
    empty: !doc,
  }
}

export default function DocsPage({ onMenuClick, theme, onToggleTheme }) {
  const { members, loading, error, reload: reloadMembers } = useMembersContext()
  const [madreDocs, setMadreDocs] = useState([])
  const [selectedDoc, setSelectedDoc] = useState(null)
  const [selectedMemberId, setSelectedMemberId] = useState(null)
  const [roleDocsByMember, setRoleDocsByMember] = useState({})
  const [roleDocsLoading, setRoleDocsLoading] = useState(true)
  const [uploadModalOpen, setUploadModalOpen] = useState(false)
  const [roleUploadOpen, setRoleUploadOpen] = useState(false)

  const loadRoleDocuments = useCallback(async () => {
    setRoleDocsLoading(true)
    try {
      const list = await fetchRoleDocuments()
      const map = {}
      for (const doc of list ?? []) {
        map[doc.member_id] = doc
      }
      setRoleDocsByMember(map)
    } catch {
      setRoleDocsByMember({})
    } finally {
      setRoleDocsLoading(false)
    }
  }, [])

  useEffect(() => {
    loadRoleDocuments()
  }, [loadRoleDocuments])

  const membersWithDocStatus = members.map((m) => ({
    ...m,
    doc: Boolean(roleDocsByMember[m.id]) || m.doc,
  }))

  function handleUploadConfirm({ month, file }) {
    if (!file) return

    const fileUrl = URL.createObjectURL(file)

    setMadreDocs((prev) => {
      const exists = prev.some((doc) => doc.month === month)
      let next = prev.map((doc) => ({
        ...doc,
        current: doc.month === month,
        fileName: doc.month === month ? file.name : doc.fileName,
        fileUrl: doc.month === month ? fileUrl : doc.fileUrl,
      }))

      if (!exists) {
        next = [
          {
            id: Date.now(),
            type: 'madre',
            month,
            date: '01-06-2026',
            current: true,
            fileName: file.name,
            fileUrl,
          },
          ...next.map((doc) => ({ ...doc, current: false })),
        ]
      }

      const selected = next.find((doc) => doc.month === month)
      setSelectedMemberId(null)
      setSelectedDoc(
        selected ?? {
          id: Date.now(),
          type: 'madre',
          month,
          date: '01-06-2026',
          current: true,
          fileName: file.name,
          fileUrl,
        },
      )

      return next
    })
  }

  function handleSelectMadreDoc(doc) {
    setSelectedMemberId(null)
    setSelectedDoc({ type: 'madre', ...doc })
  }

  function handleSelectMember(member) {
    setSelectedMemberId(member.id)
    const doc = roleDocsByMember[member.id]
    setSelectedDoc(roleDocToViewer(doc, member))
  }

  function openRoleUpload() {
    if (!selectedMemberId) {
      const first = members[0]
      if (first) {
        setSelectedMemberId(first.id)
        setSelectedDoc(roleDocToViewer(roleDocsByMember[first.id], first))
      }
    }
    setRoleUploadOpen(true)
  }

  const selectedMember = members.find((m) => m.id === selectedMemberId) ?? null
  const selectedHasRoleDoc = selectedMemberId ? Boolean(roleDocsByMember[selectedMemberId]) : false

  async function handleRoleUpload(file) {
    if (!selectedMember) return
    const hasDoc = Boolean(roleDocsByMember[selectedMember.id])
    const saved = hasDoc
      ? await replaceRoleDocument(selectedMember.id, file)
      : await uploadRoleDocument(selectedMember.id, file)

    setRoleDocsByMember((prev) => ({ ...prev, [saved.member_id]: saved }))
    setSelectedDoc(roleDocToViewer(saved, selectedMember))
    await reloadMembers()
  }

  async function handleDeleteRoleDoc() {
    if (!selectedMember) return
    await deleteRoleDocument(selectedMember.id)
    setRoleDocsByMember((prev) => {
      const next = { ...prev }
      delete next[selectedMember.id]
      return next
    })
    setSelectedDoc(roleDocToViewer(null, selectedMember))
    await reloadMembers()
  }

  const pageLoading = loading || roleDocsLoading

  return (
    <div className="docs-layout">
      <Topbar
        onMenuClick={onMenuClick}
        theme={theme}
        onToggleTheme={onToggleTheme}
        sectionTitle="Documentación"
        showConclusions={false}
        showUploadDoc
        onUploadDoc={() => setUploadModalOpen(true)}
      />

      <div className="docs-body">
        {pageLoading ? <DataLoading message="Cargando documentación…" /> : null}
        {error ? <DataError message={error} onRetry={reloadMembers} /> : null}
        {!pageLoading && !error ? (
          <>
            <DocSidebar
              madreDocs={madreDocs}
              selectedDoc={selectedDoc}
              selectedMemberId={selectedMemberId}
              onSelectMadreDoc={handleSelectMadreDoc}
              onSelectMember={handleSelectMember}
              members={membersWithDocStatus}
            />
            <DocViewer
              selectedDoc={selectedDoc}
              onOpenUpload={() => {
                if (selectedDoc?.type === 'role') {
                  setRoleUploadOpen(true)
                } else {
                  setUploadModalOpen(true)
                }
              }}
              onDeleteRoleDoc={
                selectedDoc?.type === 'role' && !selectedDoc.empty ? handleDeleteRoleDoc : null
              }
            />
          </>
        ) : null}
      </div>

      <UploadModal
        open={uploadModalOpen}
        onClose={() => setUploadModalOpen(false)}
        onConfirm={handleUploadConfirm}
      />

      <RoleDocUploadModal
        open={roleUploadOpen}
        member={selectedMember}
        replacing={selectedHasRoleDoc}
        onClose={() => setRoleUploadOpen(false)}
        onConfirm={handleRoleUpload}
      />
    </div>
  )
}
