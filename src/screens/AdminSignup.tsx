import { useEffect, useState } from 'react'
import { ArrowLeft, Eye, EyeOff, Landmark } from 'lucide-react'
import { ApiError, ApiUnavailableError } from './customer/api/apiClient'
import { resendAdminSignupOtp, signupAdmin, verifyAdminOtp } from './customer/api/adminAuthApi'

interface AdminSignupProps { onSignupSuccess: () => void; onBackToLogin: () => void }

function getPasswordError(password: string) {
  if (password.length < 8) return 'Use at least 8 characters.'
  if (!/[A-Z]/.test(password) || !/[0-9]/.test(password) || !/[!@#$%^&*]/.test(password)) return 'Include an uppercase letter, number, and special character.'
  return null
}

export default function AdminSignup({ onSignupSuccess, onBackToLogin }: AdminSignupProps) {
  const [step, setStep] = useState<'signup' | 'otp'>('signup')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [otp, setOtp] = useState(['', '', '', '', '', ''])
  const [showPassword, setShowPassword] = useState(false)
  const [expiresAt, setExpiresAt] = useState<Date | null>(null)
  const [secondsRemaining, setSecondsRemaining] = useState(300)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!expiresAt) return
    const timer = window.setInterval(() => setSecondsRemaining(Math.max(0, Math.ceil((expiresAt.getTime() - Date.now()) / 1000))), 1000)
    return () => window.clearInterval(timer)
  }, [expiresAt])

  function startTimer() { setExpiresAt(new Date(Date.now() + 5 * 60 * 1000)); setSecondsRemaining(300) }
  function errorMessage(cause: unknown, fallback: string) { return cause instanceof ApiError || cause instanceof ApiUnavailableError || cause instanceof Error ? cause.message : fallback }

  async function createAccount(event: React.FormEvent) {
    event.preventDefault()
    const normalizedEmail = email.trim().toLowerCase()
    const passwordError = getPasswordError(password)
    if (!normalizedEmail || !password || !confirmPassword) return setError('Complete all fields.')
    if (!/^\S+@\S+\.\S+$/.test(normalizedEmail)) return setError('Please enter a valid email address.')
    if (passwordError) return setError(passwordError)
    if (password !== confirmPassword) return setError('Passwords do not match.')
    setError(''); setIsLoading(true)
    try {
      await signupAdmin(normalizedEmail, password)
      setEmail(normalizedEmail); setOtp(['', '', '', '', '', '']); startTimer(); setStep('otp')
    } catch (cause) { setError(errorMessage(cause, 'Unable to create the administrator account.')) } finally { setIsLoading(false) }
  }

  function updateOtp(index: number, value: string) {
    if (!/^\d*$/.test(value)) return
    const next = [...otp]; next[index] = value.slice(-1); setOtp(next)
    if (value && index < 5) document.getElementById(`admin-signup-otp-${index + 1}`)?.focus()
  }

  async function verifyOtp() {
    const code = otp.join('')
    if (code.length !== 6) return setError('Enter all six OTP digits.')
    if (secondsRemaining <= 0) return setError('OTP has expired. Please resend it.')
    setError(''); setIsLoading(true)
    try {
      const response = await verifyAdminOtp(email, code)
      if (!response.verified) throw new Error(response.message)
      onSignupSuccess()
    } catch (cause) { setOtp(['', '', '', '', '', '']); setError(errorMessage(cause, 'Invalid OTP.')) } finally { setIsLoading(false) }
  }

  async function resendOtp() {
    setError(''); setIsLoading(true)
    try { await resendAdminSignupOtp(email); setOtp(['', '', '', '', '', '']); startTimer() }
    catch (cause) { setError(errorMessage(cause, 'Unable to resend the OTP.')) }
    finally { setIsLoading(false) }
  }

  const timeRemaining = `${Math.floor(secondsRemaining / 60)}:${String(secondsRemaining % 60).padStart(2, '0')}`
  return (
    <main className="min-h-screen bg-[#08090d] flex items-center justify-center p-4 font-sans">
      <section className="w-full max-w-md rounded-xl border border-[#1a2333] bg-[#0d1017] p-8">
        <button type="button" onClick={step === 'signup' ? onBackToLogin : () => setStep('signup')} className="text-[#698199] hover:text-white" aria-label="Back"><ArrowLeft size={20} /></button>
        <div className="mb-8 mt-4 flex flex-col items-center"><div className="mb-4 flex h-12 w-12 items-center justify-center rounded bg-[#1c9be8]"><Landmark size={24} color="#fff" /></div><h1 className="text-2xl font-bold text-white">{step === 'signup' ? 'Create Admin Account' : 'Verify Your Email'}</h1><p className="mt-2 text-center text-sm text-[#698199]">{step === 'signup' ? 'Create your account, then confirm it with an email OTP.' : `Enter the code sent to ${email}.`}</p></div>
        {error && <p role="alert" className="mb-4 rounded border border-[#f0455f44] bg-[#f0455f18] p-3 text-xs text-[#f0455f]">{error}</p>}
        {step === 'signup' ? <form onSubmit={createAccount} className="space-y-4">
          <label className="block text-sm text-[#8c9bab]">Email address<input type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} className="mt-1.5 w-full rounded-md border border-[#1a2333] bg-[#121620] px-4 py-2.5 text-sm text-white outline-none focus:border-[#1c9be8]" /></label>
          <label className="block text-sm text-[#8c9bab]">Password<span className="relative mt-1.5 block"><input type={showPassword ? 'text' : 'password'} autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} className="w-full rounded-md border border-[#1a2333] bg-[#121620] px-4 py-2.5 pr-11 text-sm text-white outline-none focus:border-[#1c9be8]" /><button type="button" onClick={() => setShowPassword((value) => !value)} className="absolute right-3 top-1/2 -translate-y-1/2 text-[#698199] hover:text-white" aria-label={showPassword ? 'Hide password' : 'Show password'}>{showPassword ? <EyeOff size={18} /> : <Eye size={18} />}</button></span></label>
          <label className="block text-sm text-[#8c9bab]">Confirm password<input type={showPassword ? 'text' : 'password'} autoComplete="new-password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} className="mt-1.5 w-full rounded-md border border-[#1a2333] bg-[#121620] px-4 py-2.5 text-sm text-white outline-none focus:border-[#1c9be8]" /></label>
          <p className="text-xs text-[#698199]">At least 8 characters, including an uppercase letter, number, and special character.</p>
          <button type="submit" disabled={isLoading} className="w-full rounded-md bg-[#1c9be8] py-2.5 text-sm font-semibold text-white hover:bg-[#1580c4] disabled:opacity-60">{isLoading ? 'Creating...' : 'Create account and send OTP'}</button>
        </form> : <div><div className="mb-4 flex justify-center gap-2">{otp.map((digit, index) => <input key={index} id={`admin-signup-otp-${index}`} inputMode="numeric" maxLength={1} value={digit} onChange={(event) => updateOtp(index, event.target.value)} className="h-11 w-10 rounded-md border border-[#1a2333] bg-[#121620] text-center text-lg font-bold text-white outline-none focus:border-[#1c9be8]" disabled={isLoading} />)}</div><div className="mb-5 flex items-center justify-between text-xs text-[#698199]"><span>Expires in: {timeRemaining}</span><button type="button" onClick={resendOtp} disabled={isLoading} className="text-[#1c9be8] hover:underline disabled:text-[#3a5060]">Resend OTP</button></div><button type="button" onClick={verifyOtp} disabled={isLoading || otp.join('').length !== 6} className="w-full rounded-md bg-[#1c9be8] py-2.5 text-sm font-semibold text-white hover:bg-[#1580c4] disabled:bg-[#0a1a2a]">{isLoading ? 'Verifying...' : 'Verify and continue'}</button></div>}
      </section>
    </main>
  )
}
