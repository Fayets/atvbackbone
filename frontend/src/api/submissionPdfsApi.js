import { apiFetch } from './config'

export function fetchSubmissionPdfsByMonth(month, year) {
  return apiFetch(`/api/submission-pdfs/month?month=${month}&year=${year}`)
}

export function fetchSubmissionPdfByWeek(memberId, week, month, year) {
  const params = new URLSearchParams({
    week: String(week),
    month: String(month),
    year: String(year),
  })
  return apiFetch(`/api/submission-pdfs/member/${memberId}/week?${params}`)
}

export async function tryFetchSubmissionPdfByWeek(memberId, week, month, year) {
  const params = new URLSearchParams({
    week: String(week),
    month: String(month),
    year: String(year),
  })
  const response = await fetch(`/api/submission-pdfs/member/${memberId}/week?${params}`, {
    credentials: 'include',
    headers: { Accept: 'application/json' },
  })
  if (response.status === 404) return null
  if (!response.ok) {
    let detail = response.statusText
    try {
      const body = await response.json()
      if (body?.detail) {
        detail = typeof body.detail === 'string' ? body.detail : JSON.stringify(body.detail)
      }
    } catch {
      /* ignore */
    }
    throw new Error(detail || `HTTP ${response.status}`)
  }
  return response.json()
}

export async function uploadSubmissionPdf(memberId, week, month, year, file) {
  const params = new URLSearchParams({
    week: String(week),
    month: String(month),
    year: String(year),
  })
  const form = new FormData()
  form.append('file', file)

  const response = await fetch(`/api/submission-pdfs/member/${memberId}/week?${params}`, {
    method: 'POST',
    credentials: 'include',
    body: form,
  })

  if (!response.ok) {
    let detail = response.statusText
    try {
      const body = await response.json()
      if (body?.detail) {
        detail = typeof body.detail === 'string' ? body.detail : JSON.stringify(body.detail)
      }
    } catch {
      /* ignore */
    }
    throw new Error(detail || `HTTP ${response.status}`)
  }

  return response.json()
}

export async function replaceSubmissionPdf(memberId, week, month, year, file) {
  const params = new URLSearchParams({
    week: String(week),
    month: String(month),
    year: String(year),
  })
  const form = new FormData()
  form.append('file', file)

  const response = await fetch(`/api/submission-pdfs/member/${memberId}/week?${params}`, {
    method: 'PUT',
    credentials: 'include',
    body: form,
  })

  if (!response.ok) {
    let detail = response.statusText
    try {
      const body = await response.json()
      if (body?.detail) {
        detail = typeof body.detail === 'string' ? body.detail : JSON.stringify(body.detail)
      }
    } catch {
      /* ignore */
    }
    throw new Error(detail || `HTTP ${response.status}`)
  }

  return response.json()
}

export function deleteSubmissionPdf(memberId, week, month, year) {
  const params = new URLSearchParams({
    week: String(week),
    month: String(month),
    year: String(year),
  })
  return apiFetch(`/api/submission-pdfs/member/${memberId}/week?${params}`, {
    method: 'DELETE',
  })
}

export function submissionPdfFileUrl(fileUrl) {
  if (!fileUrl) return ''
  return fileUrl
}
