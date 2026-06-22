import { apiFetch } from './config'

export function fetchClaudeConfig() {
  return apiFetch('/api/settings/claude')
}

export function saveClaudeApiKey(apiKey) {
  return apiFetch('/api/settings/claude', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ api_key: apiKey }),
  })
}

export function deleteClaudeApiKey() {
  return apiFetch('/api/settings/claude', { method: 'DELETE' })
}

export function testClaudeConnection(apiKey) {
  const options = {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
  }
  if (apiKey?.trim()) {
    options.body = JSON.stringify({ api_key: apiKey.trim() })
  }
  return apiFetch('/api/settings/claude/test', options)
}
