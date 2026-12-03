import { useCallback, useEffect, useState } from 'react'

function readValue(key, fallback) {
  if (typeof window === 'undefined') return fallback
  try {
    const saved = window.localStorage.getItem(key)
    return saved === null ? fallback : JSON.parse(saved)
  } catch {
    return fallback
  }
}

export default function usePersistentState(key, initialValue) {
  const [entry, setEntry] = useState(() => ({ key, value: readValue(key, initialValue) }))
  const value = entry.key === key ? entry.value : readValue(key, initialValue)

  useEffect(() => {
    if (entry.key !== key) setEntry({ key, value: readValue(key, initialValue) })
  }, [key, initialValue, entry.key])

  useEffect(() => {
    if (entry.key !== key) return undefined
    try {
      window.localStorage.setItem(key, JSON.stringify(entry.value))
    } catch {
      return undefined
    }
    return undefined
  }, [key, entry.key, entry.value])

  useEffect(() => {
    const sync = (event) => {
      if (event.key !== key) return
      if (event.newValue === null) {
        setEntry({ key, value: initialValue })
        return
      }
      try {
        setEntry({ key, value: JSON.parse(event.newValue) })
      } catch {
        setEntry({ key, value: initialValue })
      }
    }
    window.addEventListener('storage', sync)
    return () => window.removeEventListener('storage', sync)
  }, [key, initialValue])

  const update = useCallback((nextValue) => {
    setEntry(current => {
      const currentValue = current.key === key ? current.value : readValue(key, initialValue)
      const resolvedValue = typeof nextValue === 'function' ? nextValue(currentValue) : nextValue
      return { key, value: resolvedValue }
    })
  }, [key, initialValue])

  const reset = useCallback(() => update(initialValue), [initialValue, update])

  return [value, update, reset]
}
