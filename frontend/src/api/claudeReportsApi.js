import { apiFetch } from './config'

export function fetchClaudeReports() {
  return apiFetch('/api/claude/reports')
}

export function fetchClaudeReport(reportId) {
  return apiFetch(`/api/claude/reports/${reportId}`)
}

export function createClaudeReport(payload) {
  return apiFetch('/api/claude/reports', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
}

export function deleteClaudeReport(reportId) {
  return apiFetch(`/api/claude/reports/${reportId}`, { method: 'DELETE' })
}
