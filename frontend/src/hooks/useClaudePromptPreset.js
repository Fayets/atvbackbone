import { useCallback, useEffect, useState } from 'react'
import { fetchClaudePromptPresets, updateClaudePromptPresets } from '../api/claudeApi'

export function useClaudePromptPreset(area) {
  const [systemInstruction, setSystemInstruction] = useState('')
  const [userPrompt, setUserPrompt] = useState('')
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)

  const load = useCallback(async () => {
    if (!area) return
    setLoading(true)
    setError(null)
    try {
      const data = await fetchClaudePromptPresets()
      const item = data.items?.find((row) => row.area === area)
      if (item) {
        setSystemInstruction(item.system_instruction)
        setUserPrompt(item.user_prompt)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudieron cargar los prompts')
    } finally {
      setLoading(false)
    }
  }, [area])

  useEffect(() => {
    load()
  }, [load])

  const saveAsDefault = useCallback(async () => {
    if (!area) return false
    setSaving(true)
    setError(null)
    try {
      const current = await fetchClaudePromptPresets()
      const items = (current.items ?? []).map((row) =>
        row.area === area
          ? {
              area,
              system_instruction: systemInstruction.trim(),
              user_prompt: userPrompt.trim(),
            }
          : row,
      )
      await updateClaudePromptPresets(items)
      return true
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudieron guardar los prompts')
      return false
    } finally {
      setSaving(false)
    }
  }, [area, systemInstruction, userPrompt])

  return {
    systemInstruction,
    userPrompt,
    setSystemInstruction,
    setUserPrompt,
    loading,
    saving,
    error,
    load,
    saveAsDefault,
  }
}
