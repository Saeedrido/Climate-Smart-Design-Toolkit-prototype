// Login page — mock authentication. Any email and password combination works.
// Intended for demonstration: enter any name/email/password to enter the app.
// Split-screen layout: animated architectural visual on the left,
// floating login card on the right.
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '@/contexts/AuthContext'
import { Card } from '@/components/common/Card'
import { CardHeader, CardTitle, CardDescription, CardContent } from '@/components/common/Card'
import { Button } from '@/components/common/Button'
import { Building2, Mail, Lock, AlertCircle } from 'lucide-react'
import { AnimatedBuilding } from '@/components/animated-building/AnimatedBuilding'

export default function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [error, setError] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const { login } = useAuth()
  const navigate = useNavigate()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setIsLoading(true)
    try {
      await login(email, password, name || undefined)
      navigate('/', { replace: true })
    } catch {
      setError('Login failed. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="relative flex flex-col h-screen bg-neutral-50 overflow-hidden">
      {/* Left panel: animated architectural visual */}
      <div
        className="hidden lg:flex lg:w-1/2 relative bg-[#080c14] overflow-hidden"
      >
        <AnimatedBuilding />
      </div>

      {/* Right panel: login card */}
      <div className="flex-1 flex items-center justify-center px-6 py-12 lg:w-1/2 bg-white/60 backdrop-blur-sm relative z-10">
        <div className="w-full max-w-md">
          <Card className="overflow-hidden shadow-xl border border-neutral-100">
            <CardHeader className="text-center pb-6">
              <div className="flex items-center justify-center gap-2 mb-3">
                <Building2 className="w-7 h-7 text-navy-900" />
                <span className="text-sm font-semibold text-navy-900 tracking-tight">
                  Climate<span className="text-navy-900/80">Smart</span>
                </span>
              </div>
              <CardTitle className="text-navy-900">Sign in</CardTitle>
              <CardDescription className="text-neutral-500 text-sm">
                Access your projects and building models.
              </CardDescription>
            </CardHeader>
            <CardContent className="pt-0">
              {error && (
                <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-100 text-red-800 text-sm flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 flex-shrink-0" /> {error}
                </div>
              )}
              <form onSubmit={handleSubmit} className="space-y-5">
                <div className="space-y-2">
                  <label className="text-xs font-medium text-navy-700 uppercase tracking-wider">
                    Full Name
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Alex Morgan"
                    className="w-full px-4 py-3 bg-neutral-50 border border-neutral-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-navy-900/50 focus:border-navy-900/30 transition-all"
                  />
                </div>
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <Mail className="w-4 h-4 text-neutral-400" />
                    <label className="text-xs font-medium text-navy-700 uppercase tracking-wider">
                      Email
                    </label>
                  </div>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full px-4 py-3 bg-neutral-50 border border-neutral-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-navy-900/50 focus:border-navy-900/30 transition-all"
                  />
                </div>
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <Lock className="w-4 h-4 text-neutral-400" />
                    <label className="text-xs font-medium text-navy-700 uppercase tracking-wider">
                      Password
                    </label>
                  </div>
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full px-4 py-3 bg-neutral-50 border border-neutral-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-navy-900/50 focus:border-navy-900/30 transition-all"
                  />
                </div>
                <p className="text-[10px] text-neutral-400 text-center leading-relaxed">
                  Any email and password works — this is a demonstration prototype.
                </p>
                <Button
                  variant="primary"
                  type="submit"
                  className="w-full py-3 text-sm font-semibold"
                  disabled={isLoading}
                >
                  {isLoading ? 'Signing in...' : 'Sign In'}
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Mobile: animated building above card */}
      <div className="lg:hidden h-64 relative bg-[#080c14] overflow-hidden">
        <AnimatedBuilding />
      </div>
    </div>
  )
}
