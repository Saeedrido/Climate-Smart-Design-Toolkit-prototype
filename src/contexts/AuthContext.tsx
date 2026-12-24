// Authentication context — mock authentication for the demonstration prototype.
// Any email/password combination works. On logout, all user-generated localStorage
// data is cleared so the seeded mock projects/models are restored on next load.
import { createContext, useContext, useState, useCallback, useEffect } from 'react'

interface User {
  name: string
  email: string
}

interface AuthContextType {
  user: User | null
  isAuthenticated: boolean
  isLoading: boolean
  login: (email: string, password: string, name?: string) => Promise<void>
  logout: () => void
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

// Keys cleared on logout so the app returns to its seeded mock-only state
const APP_STORAGE_KEYS = [
  'climate-toolkit-projects',
  'climate-toolkit-models',
  'climate-toolkit-analyses',
  'climate-toolkit-recommendations',
  'climate-toolkit-activities',
  'climate-toolkit-settings',
]
const AUTH_STORAGE_KEY = 'climate-toolkit-auth'

type AuthRenderProps = {
  user: User | null
  isAuthenticated: boolean
  isLoading: boolean
}

export function AuthProvider({
  children,
}: {
  children: (ctx: AuthRenderProps) => React.ReactNode
}) {
  const [user, setUser] = useState<User | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    // Restore session from localStorage on app load
    const raw = localStorage.getItem(AUTH_STORAGE_KEY)
    if (raw) {
      try {
        setUser(JSON.parse(raw))
      } catch {
        localStorage.removeItem(AUTH_STORAGE_KEY)
      }
    }
    setIsLoading(false)
  }, [])

  const login = useCallback((email: string, _password: string, name?: string) => {
    // Any credentials work — mock authentication suitable for demonstration
    const userData: User = { name: name || email.split('@')[0] || 'User', email }
    setUser(userData)
    localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(userData))
    return Promise.resolve()
  }, [])

  const logout = useCallback(() => {
    setUser(null)
    localStorage.removeItem(AUTH_STORAGE_KEY)
    // Wipe user data so only seeded mock data remains after re-login
    APP_STORAGE_KEYS.forEach((key) => localStorage.removeItem(key))
  }, [])

  const isAuthenticated = !!user

  return (
    <AuthContext.Provider value={{ user, isAuthenticated, isLoading, login, logout }}>
      {children({ user, isAuthenticated, isLoading })}
    </AuthContext.Provider>
  )
}

export const useAuth = () => {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
