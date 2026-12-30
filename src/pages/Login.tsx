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
    <div className="min-h-screen flex flex-col lg:flex-row bg-[#f5f7fa]">
      {/* Left panel: login card */}
      <div className="relative flex-1 flex items-center justify-center px-6 py-12 lg:py-0 bg-[#f7f8fa] order-2 lg:order-1">
        {/* subtle architectural grid backdrop */}
        <div className="pointer-events-none absolute inset-0 opacity-[0.55]" style={{ backgroundImage: 'linear-gradient(#e7eaee 1px, transparent 1px), linear-gradient(90deg, #e7eaee 1px, transparent 1px)', backgroundSize: '56px 56px' }} />
        <div className="pointer-events-none absolute inset-y-0 right-0 w-40 bg-gradient-to-l from-[#eef2f6] to-transparent hidden lg:block" />

        <div className="relative w-full max-w-md">
          <div className="mb-8 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-navy-900 flex items-center justify-center text-white shadow-sm">
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <span className="block text-base font-semibold text-navy-900 tracking-tight leading-none">
                Climate<span className="text-navy-900/70">Smart</span>
              </span>
              <span className="block text-[11px] text-neutral-500 mt-1 tracking-wide">Design Toolkit</span>
            </div>
          </div>

          <Card className="overflow-hidden shadow-[0_20px_60px_-20px_rgba(15,23,42,0.25)] border border-neutral-200/80 bg-white">
            <CardHeader className="pb-2 pt-8 px-8">
              <p className="text-[11px] font-semibold tracking-[0.18em] uppercase text-neutral-400 mb-3">Welcome back</p>
              <CardTitle className="text-2xl text-navy-900 tracking-tight">Sign in to your workspace</CardTitle>
              <CardDescription className="text-neutral-500 text-sm mt-2">
                Access your projects, 3D models, and climate analysis.
              </CardDescription>
            </CardHeader>
            <CardContent className="px-8 pb-8 pt-4">
              {error && (
                <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-100 text-red-800 text-sm flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 flex-shrink-0" /> {error}
                </div>
              )}
              <form onSubmit={handleSubmit} className="space-y-5">
                <div className="space-y-2">
                  <label className="text-xs font-medium text-navy-800 tracking-wide">
                    Full name
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Alex Morgan"
                    className="w-full px-4 py-3 bg-white border border-neutral-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-navy-900/10 focus:border-navy-900/40 transition-all placeholder:text-neutral-400"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-medium text-navy-800 tracking-wide flex items-center gap-2">
                    <Mail className="w-3.5 h-3.5 text-neutral-400" />
                    Email address
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@company.com"
                    className="w-full px-4 py-3 bg-white border border-neutral-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-navy-900/10 focus:border-navy-900/40 transition-all placeholder:text-neutral-400"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-medium text-navy-800 tracking-wide flex items-center gap-2">
                    <Lock className="w-3.5 h-3.5 text-neutral-400" />
                    Password
                  </label>
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full px-4 py-3 bg-white border border-neutral-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-navy-900/10 focus:border-navy-900/40 transition-all placeholder:text-neutral-400"
                  />
                </div>
                <p className="text-[11px] text-neutral-400 leading-relaxed">
                  Demonstration access — any email and password will sign you in.
                </p>
                <Button
                  variant="primary"
                  type="submit"
                  className="w-full py-3 text-sm font-semibold rounded-lg"
                  disabled={isLoading}
                >
                  {isLoading ? 'Signing in...' : 'Sign in'}
                </Button>
              </form>
            </CardContent>
          </Card>

          <p className="mt-6 text-[11px] text-neutral-400 text-center">
            Built for climate-aware architectural decisions.
          </p>
        </div>
      </div>

      {/* Right panel: real skyscraper showcase */}
      <div className="relative lg:flex-1 min-h-[360px] lg:min-h-screen order-1 lg:order-2 overflow-hidden bg-[#070b12]">
        <AnimatedBuilding />
      </div>
    </div>
  )
}
