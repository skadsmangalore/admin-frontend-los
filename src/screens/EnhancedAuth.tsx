import { useState } from 'react'
import { ArrowLeft, Eye, EyeOff, Landmark } from 'lucide-react'
import { ApiError, ApiUnavailableError } from './customer/api/apiClient'
import { signinAdmin, type AdminAuthResponse } from './customer/api/adminAuthApi'

interface EnhancedAuthProps {
  mode: 'login' | 'forgot-password'
  onLoginSuccess: (account?: AdminAuthResponse) => void
  onBack: () => void
  onNavigateForgot: () => void
  onNavigateLogin: () => void
  isAdmin?: boolean
  onNavigateSignup?: () => void
}

export default function EnhancedAuth({ mode, onLoginSuccess, onBack, onNavigateForgot, onNavigateLogin, isAdmin = false, onNavigateSignup }: EnhancedAuthProps) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    const normalizedEmail = email.trim().toLowerCase()
    if (!normalizedEmail || !password) return setError('Please enter your email and password.')
    if (!/^\S+@\S+\.\S+$/.test(normalizedEmail)) return setError('Please enter a valid email address.')

    setError('')
    setIsLoading(true)
    try {
      if (isAdmin) {
        onLoginSuccess(await signinAdmin(normalizedEmail, password))
      } else if (normalizedEmail.endsWith('@bank.com') && password.length >= 6) {
        // Staff API integration will be added with the staff backend module.
        onLoginSuccess()
      } else {
        setError('Invalid email or password.')
      }
    } catch (cause) {
      setError(cause instanceof ApiError || cause instanceof ApiUnavailableError || cause instanceof Error ? cause.message : 'Unable to sign in. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <main className="min-h-screen bg-[#08090d] flex items-center justify-center p-4 font-sans">
      <section className="relative w-full max-w-md rounded-xl border border-[#1a2333] bg-[#0d1017] p-8">
        <button type="button" onClick={onBack} className="absolute left-6 top-6 text-[#698199] hover:text-white" aria-label="Back"><ArrowLeft size={20} /></button>
        <div className="flex flex-col items-center pb-8 pt-4"><div className="mb-4 flex h-12 w-12 items-center justify-center rounded bg-[#1c9be8]"><Landmark size={24} color="#fff" /></div><h1 className="text-2xl font-bold text-white">{isAdmin ? 'Admin Login' : 'Staff Login'}</h1><p className="mt-2 text-center text-sm text-[#698199]">Login with your email and password.</p></div>
        {isAdmin && mode === 'login' && <div className="mb-6 flex justify-center gap-3">{onNavigateSignup && <button type="button" onClick={onNavigateSignup} className="rounded-full bg-[#1a2030] px-6 py-2 text-sm font-semibold text-white hover:bg-[#1580c4]">Sign up</button>}<button type="button" onClick={onNavigateLogin} className="rounded-full border border-[#1c9be8] bg-[#1a2030] px-6 py-2 text-sm font-semibold text-white hover:bg-[#1580c4]">Login</button></div>}
        {error && <p role="alert" className="mb-4 rounded border border-[#f0455f44] bg-[#f0455f18] p-3 text-xs text-[#f0455f]">{error}</p>}
        <form onSubmit={submit} className="flex flex-col gap-4">
          <label className="text-sm font-medium text-[#8c9bab]">Email address<input type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} className="mt-1.5 w-full rounded-md border border-[#1a2333] bg-[#121620] px-4 py-2.5 text-sm text-white outline-none focus:border-[#1c9be8]" placeholder={isAdmin ? 'admin@bank.com' : 'officer@bank.com'} /></label>
          <label className="text-sm font-medium text-[#8c9bab]">Password<span className="relative mt-1.5 block"><input type={showPassword ? 'text' : 'password'} autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} className="w-full rounded-md border border-[#1a2333] bg-[#121620] px-4 py-2.5 pr-12 text-sm text-white outline-none focus:border-[#1c9be8]" /><button type="button" onClick={() => setShowPassword((value) => !value)} className="absolute right-3 top-1/2 -translate-y-1/2 text-[#698199] hover:text-white" aria-label={showPassword ? 'Hide password' : 'Show password'}>{showPassword ? <EyeOff size={18} /> : <Eye size={18} />}</button></span></label>
          <button type="submit" disabled={isLoading} className="mt-2 w-full rounded-md bg-[#1c9be8] py-2.5 text-sm font-medium text-white hover:bg-[#1580c4] disabled:bg-[#0a1a2a]">{isLoading ? 'Signing in...' : 'Sign in'}</button>
        </form>
        <div className="mt-6 text-center"><button type="button" onClick={mode === 'login' ? onNavigateForgot : onNavigateLogin} className="text-xs font-medium text-[#1c9be8] hover:underline">{mode === 'login' ? 'Forgot Password?' : 'Back to Login'}</button></div>
      </section>
    </main>
  )
}
