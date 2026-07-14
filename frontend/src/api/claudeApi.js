import { apiFetch } from './config'

async function parseErrorResponse(response, fallback) {
  let detail = response.statusText
  try {
    const body = await response.json()
    if (body?.detail) {
      detail = typeof body.detail === 'string' ? body.detail : JSON.stringify(body.detail)
    }
  } catch {
    /* ignore */
  }
  throw new Error(detail || fallback || `HTTP ${response.status}`)
}

/**
 * Lee un stream NDJSON de Claude (delta + done).
 * @returns {Promise<object>} payload del evento `done`
 */
export async function readClaudeNdjsonStream(response, { onDelta, signal } = {}) {
  if (response.status === 429) {
    throw new Error('Límite de uso de Anthropic; reintentá más tarde.')
  }
  if (response.status === 402) {
    await parseErrorResponse(
      response,
      'Saldo insuficiente en Anthropic. Cargá créditos o actualizá la API key.',
    )
  }
  if (!response.ok) {
    await parseErrorResponse(response, 'Error en la consulta a Claude.')
  }

  const reader = response.body?.getReader()
  if (!reader) {
    throw new Error('El navegador no soporta lectura del stream.')
  }

  const dec = new TextDecoder()
  let buf = ''
  let accumulated = ''
  let donePayload = null

  try {
    while (true) {
      const { value, done } = await reader.read()
      if (done) break
      buf += dec.decode(value, { stream: true })
      const parts = buf.split('\n')
      buf = parts.pop() ?? ''
      for (const line of parts) {
        const s = line.trim()
        if (!s) continue
        let ev
        try {
          ev = JSON.parse(s)
        } catch {
          continue
        }
        if (ev.type === 'delta' && typeof ev.text === 'string') {
          accumulated += ev.text
          onDelta?.(ev.text, accumulated)
        } else if (ev.type === 'done') {
          donePayload = ev
        } else if (ev.type === 'error') {
          throw new Error(ev.detail || 'Error en el stream de Claude.')
        }
      }
      if (signal?.aborted) {
        reader.cancel()
        throw new DOMException('Consulta cancelada', 'AbortError')
      }
    }
  } catch (err) {
    if (err?.name === 'AbortError') throw err
    if (
      err instanceof Error &&
      err.message &&
      !/failed to fetch|networkerror|network error|load failed/i.test(err.message)
    ) {
      throw err
    }
    throw new Error(
      'Se cortó la respuesta de Claude. Revisá el saldo de Anthropic e intentá de nuevo.',
    )
  }

  const tail = buf.trim()
  if (tail) {
    try {
      const ev = JSON.parse(tail)
      if (ev.type === 'done') donePayload = ev
      if (ev.type === 'error') throw new Error(ev.detail || 'Error en el stream de Claude.')
    } catch (e) {
      if (e instanceof Error && (e.message.includes('stream') || e.message.includes('Saldo') || e.message.includes('Error'))) {
        throw e
      }
    }
  }

  if (!donePayload) {
    throw new Error('La respuesta de Claude terminó sin evento de cierre. Revisá el saldo de Anthropic.')
  }

  return {
    text: String(donePayload.text ?? accumulated).trim(),
    model: donePayload.model ?? null,
    stop_reason: donePayload.stop_reason ?? null,
    input_tokens: Number(donePayload.input_tokens ?? 0),
    output_tokens: Number(donePayload.output_tokens ?? 0),
    cost_usd: Number(donePayload.cost_usd ?? 0),
  }
}

export function queryClaudeMemberStream(payload, options = {}) {
  const { onDelta, signal } = options
  return fetch('/api/claude/members/query/stream', {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify(payload),
    signal,
  })
    .catch((err) => {
      if (err?.name === 'AbortError') throw err
      throw new Error(
        'No se pudo conectar con el servidor. Si acabás de generar un reporte, revisá el saldo de Anthropic.',
      )
    })
    .then((res) => readClaudeNdjsonStream(res, { onDelta, signal }))
}

export function queryClaudeTeamStream(payload, options = {}) {
  const { onDelta, signal } = options
  return fetch('/api/claude/team/query/stream', {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify(payload),
    signal,
  })
    .catch((err) => {
      if (err?.name === 'AbortError') throw err
      throw new Error(
        'No se pudo conectar con el servidor. Si acabás de generar un reporte, revisá el saldo de Anthropic.',
      )
    })
    .then((res) => readClaudeNdjsonStream(res, { onDelta, signal }))
}

export function queryClaudeMember(payload) {
  return apiFetch('/api/claude/members/query', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
}

export function queryClaudeTeam(payload) {
  return apiFetch('/api/claude/team/query', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
}

export function testClaudePrompt(payload) {
  return apiFetch('/api/claude/test', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
}

export function fetchClaudeStats(days = 14) {
  return apiFetch(`/api/claude/stats?days=${days}`)
}

export function fetchClaudeBalance() {
  return apiFetch('/api/claude/balance')
}

export function resetClaudeBalance(balanceUsd) {
  return apiFetch('/api/claude/balance/reset', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ balance_usd: balanceUsd }),
  })
}

export function fetchClaudeAreaPrompts() {
  return apiFetch('/api/claude/area-prompts')
}

export function updateClaudeAreaPrompts(items) {
  return apiFetch('/api/claude/area-prompts', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ items }),
  })
}

export function fetchClaudePromptPresets() {
  return apiFetch('/api/claude/prompt-presets')
}

export function updateClaudePromptPresets(items) {
  return apiFetch('/api/claude/prompt-presets', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ items }),
  })
}
