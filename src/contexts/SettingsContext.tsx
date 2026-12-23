// Settings context — manages user settings and preferences
import { createContext, useContext, useEffect, useState, useCallback } from 'react'
import type { Settings } from '@/types'
import { persistence } from '@/services/persistence.service'

interface SettingsContextType {
  settings: Settings
  updateSettings: (updates: Partial<Settings>) => void
}

const SettingsContext = createContext<SettingsContextType | undefined>(undefined)

export function SettingsProvider({ children }: { children: React.ReactNode }) {
  const [settings, setSettings] = useState<Settings>(persistence.getSettings())

  useEffect(() => {
    setSettings(persistence.getSettings())
  }, [])

  const updateSettings = useCallback((updates: Partial<Settings>) => {
    const next = { ...settings, ...updates }
    persistence.saveSettings(next)
    setSettings(next)
  }, [settings])

  return (
    <SettingsContext.Provider value={{ settings, updateSettings }}>
      {children}
    </SettingsContext.Provider>
  )
}

export const useSettings = () => {
  const ctx = useContext(SettingsContext)
  if (!ctx) throw new Error('useSettings must be used within SettingsProvider')
  return ctx
}
