import { useState } from 'react'
import { ArrowLeft, Landmark, Eye } from 'lucide-react'
import { ApiError, ApiUnavailableError } from './customer/api/apiClient'
import { signinAdmin } from './customer/api/adminAuthApi'

interface EnhancedAuthProps {
  mode: 'login' | 'forgot-password'
  onLoginSuccess: () => void
  onBack: () => void
  onNavigateForgot: () => void
  onNavigateLogin: () => void

  // NEW:
  // true when this login screen is being used for Admin
  // false when this login screen is being used for Staff
  isAdmin?: boolean

  // NEW:
  // Called when Admin clicks Signup
  onNavigateSignup?: () => void
}

export default function EnhancedAuth({
  mode,
  onLoginSuccess,
  onBack,
  onNavigateForgot,
  onNavigateLogin,
  isAdmin = false,
  onNavigateSignup,
}: EnhancedAuthProps) {
  const [step, setStep] = useState<'email-password' | 'otp-verify'>(
    'email-password'
  )

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const[showPassword,setShowPassword]=useState(false)

  const [otp, setOtp] = useState(['', '', '', '', '', ''])

  const [otpSent, setOtpSent] = useState(false)

  const [isLoading, setIsLoading] = useState(false)

  const [error, setError] = useState('')

  const [otpAttempts, setOtpAttempts] = useState(0)

  const [otpExpiry, setOtpExpiry] = useState<Date | null>(null)

  // ──────────────────────────────────────────────────────────────
  // STEP 1: Email & Password Entry
  // ──────────────────────────────────────────────────────────────

  async function handleLoginSubmit(e: React.FormEvent) {
  e.preventDefault()

  setIsLoading(true)
  setError('')

  // Validation
  if (!email || !password) {
    setError('Please enter email and password')
    setIsLoading(false)
    return
  }

  if (!email.includes('@')) {
    setError('Invalid email format')
    setIsLoading(false)
    return
  }

  if (isAdmin) {
    try {
      await signinAdmin(email, password)
      onLoginSuccess()
    } catch (err) {
      if (err instanceof ApiError || err instanceof ApiUnavailableError) {
        setError(err.message)
      } else {
        setError('Unable to sign in. Please try again.')
      }
    } finally {
      setIsLoading(false)
    }
    return
  }

  // Simulate API call to validate credentials
  setTimeout(() => {
    // Mock login validation
    if (email.endsWith('@bank.com') && password.length >= 6) {
      console.log('AUDIT: LOGIN_SUCCESS', {
        email,
        timestamp: new Date().toISOString(),
      })

      setIsLoading(false)

      // Directly go to dashboard
      onLoginSuccess()
    } else {
      setError('Invalid email or password')
      setIsLoading(false)
    }
  }, 800)
}

  // ──────────────────────────────────────────────────────────────
  // STEP 2: OTP Verification
  // ──────────────────────────────────────────────────────────────

  function handleOtpInput(index: number, value: string) {
    if (!/^\d*$/.test(value)) return

    const newOtp = [...otp]

    newOtp[index] = value.slice(-1)

    setOtp(newOtp)

    // Auto-focus next field
    if (value && index < 5) {
      const nextInput = document.getElementById(`otp-${index + 1}`)

      nextInput?.focus()
    }
  }

  function handleOtpVerify() {
    setError('')
    setIsLoading(true)

    const otpCode = otp.join('')

    if (otpCode.length !== 6) {
      setError('Please enter all 6 digits')
      setIsLoading(false)
      return
    }

    if (otpAttempts >= 3) {
      setError('Too many failed attempts. Request a new OTP.')
      setIsLoading(false)
      return
    }

    // Check if OTP expired
    if (otpExpiry && new Date() > otpExpiry) {
      setError('OTP has expired. Please request a new one.')
      setIsLoading(false)
      return
    }

    // Simulate OTP verification
    // In real app, would verify against sent OTP
    setTimeout(() => {
      if (otpCode === '123456') {
        // OTP valid - login successful

        console.log('AUDIT: LOGIN_SUCCESS', {
          email,
          timestamp: new Date().toISOString(),
          ipAddress: '192.168.1.1',
        })

        setStep('email-password')

        setEmail('')

        setPassword('')

        setOtp(['', '', '', '', '', ''])

        onLoginSuccess()
      } else {
        setOtpAttempts((prev) => prev + 1)

        setError(
          `Invalid OTP. ${3 - otpAttempts - 1} attempts remaining.`
        )

        setOtp(['', '', '', '', '', ''])
      }

      setIsLoading(false)
    }, 800)
  }

  // ──────────────────────────────────────────────────────────────
  // RESEND OTP
  // ──────────────────────────────────────────────────────────────

  function handleResendOtp() {
    setOtp(['', '', '', '', '', ''])

    setOtpAttempts(0)

    setOtpExpiry(new Date(Date.now() + 5 * 60 * 1000))

    setError('')

    console.log('AUDIT: OTP_RESENT', {
      email,
      timestamp: new Date().toISOString(),
    })
  }

  // ──────────────────────────────────────────────────────────────
  // OTP TIMER
  // ──────────────────────────────────────────────────────────────

  function getOtpTimeRemaining() {
    if (!otpExpiry) return '5:00'

    const now = new Date()

    const diff = otpExpiry.getTime() - now.getTime()

    if (diff <= 0) return '0:00'

    const mins = Math.floor(diff / 60000)

    const secs = Math.floor((diff % 60000) / 1000)

    return `${mins}:${secs.toString().padStart(2, '0')}`
  }

  // ──────────────────────────────────────────────────────────────
  // RENDER: EMAIL + PASSWORD
  // ──────────────────────────────────────────────────────────────

  if (step === 'email-password') {
    return (
      <div className="min-h-screen bg-[#08090d] flex items-center justify-center p-4 font-sans">

        <div className="w-full max-w-md bg-[#0d1017] border border-[#1a2333] rounded-xl p-8 relative">

          {/* Back Button */}

          <button
            onClick={onBack}
            className="absolute top-6 left-6 text-[#698199] hover:text-white transition-colors"
          >
            <ArrowLeft size={20} />
          </button>

          {/* Header */}

          <div className="flex flex-col items-center mb-8 pt-4">

            <div className="w-12 h-12 bg-[#1c9be8] rounded mb-4 flex items-center justify-center">
              <Landmark size={24} color="#fff" />
            </div>

            <h2 className="text-2xl font-bold text-white mb-2">
              Login
            </h2>

            <p className="text-[#698199] text-sm text-center">
              {mode === 'login'
                ? 'Login with your email and password'
                : 'Enter your email to reset password'}
            </p>

          </div>

          {/* ─────────────────────────────────────────────── */}
          {/* ADMIN SIGNUP / LOGIN TOGGLE */}
          {/* ─────────────────────────────────────────────── */}

          {isAdmin && mode === 'login' && (
            <div className="flex justify-center gap-3 mb-8">

              {/* SIGNUP BUTTON */}

              <button
                type="button"
                onClick={onNavigateSignup}
                className="px-8 py-3 rounded-full bg-[#1a2030] text-white font-semibold transition-colors hover:bg-[#1580c4]"
              >
                Signup
              </button>

              {/* LOGIN BUTTON */}

              <button
                type="button"
                onClick={onNavigateLogin}
                className="px-8 py-3 rounded-full bg-[#1a2030] text-white font-semibold border border-[#1c9be8] transition-colors hover:bg-[#1580c4]"
              >
                Login
              </button>

            </div>
          )}

          {/* Error */}

          {error && (
            <div className="mb-4 p-3 bg-[#f0455f18] border border-[#f0455f44] rounded text-[#f0455f] text-xs font-mono">
              {error}
            </div>
          )}

          {/* Login Form */}

          <form
            onSubmit={handleLoginSubmit}
            className="flex flex-col gap-4"
          >

            {/* Email */}

            <div>

              <label className="block text-sm font-medium text-[#8c9bab] mb-1.5">
                Email Address
              </label>

              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-[#121620] border border-[#1a2333] rounded-md px-4 py-2.5 text-white focus:outline-none focus:border-[#1c9be8] text-sm"
                placeholder="officer@bank.com"
              />

            </div>

            {/* Password */}

            {mode === 'login' && (
              <div>
  <label className="block text-sm font-medium text-[#8c9bab] mb-1.5">
    Password
  </label>

  <div className="relative">
    <input
      type={showPassword ? 'text' : 'password'}
      value={password}
      onChange={(e) => setPassword(e.target.value)}
      className="w-full bg-[#121620] border border-[#1a2333] rounded-md px-4 py-2.5 pr-12 text-white focus:outline-none focus:border-[#1c9be8] text-sm"
      placeholder="••••••••"
    />

    <button
      type="button"
      onClick={() => setShowPassword((prev) => !prev)}
      className="absolute right-3 top-1/2 -translate-y-1/2 text-[#698199] hover:text-white"
    >
      {showPassword ? <Eye size={18} /> : <Eye size={18} />}
    </button>
  </div>
</div>
            )}

            {/* Login Button */}

            <button
              type="submit"
              disabled={isLoading}
              className="w-full bg-[#1c9be8] hover:bg-[#1580c4] disabled:bg-[#0a1a2a] text-white font-medium py-2.5 rounded-md mt-2 transition-colors text-sm"
            >
              {isLoading
                ? 'Signing in...'
                : mode === 'login'
                  ? 'Sign in'
                  : 'Send Reset Link'}
            </button>

          </form>

          {/* Forgot Password */}

          <div className="mt-6 text-center">

            {mode === 'login' && (
              <button
                onClick={onNavigateForgot}
                className="text-[#1c9be8] hover:underline text-xs font-medium"
              >
                Forgot Password?
              </button>
            )}

            {mode === 'forgot-password' && (
              <button
                onClick={onNavigateLogin}
                className="text-[#1c9be8] hover:underline text-xs font-medium"
              >
                Back to Login
              </button>
            )}

          </div>
        </div>
      </div>
    )
  }

  // ──────────────────────────────────────────────────────────────
  // RENDER: OTP VERIFICATION
  // ──────────────────────────────────────────────────────────────

  return (
    <div className="min-h-screen bg-[#08090d] flex items-center justify-center p-4 font-sans">

      <div className="w-full max-w-md bg-[#0d1017] border border-[#1a2333] rounded-xl p-8">

        {/* Header */}

        <div className="flex flex-col items-center mb-8">

          <div className="w-12 h-12 bg-[#1c9be8] rounded mb-4 flex items-center justify-center">
            <Landmark size={24} color="#fff" />
          </div>

          <h2 className="text-2xl font-bold text-white mb-2">
            Verify Email
          </h2>

          <p className="text-[#698199] text-sm text-center">

            We've sent a 6-digit code to
            <br />

            <span className="font-mono text-[#1c9be8]">
              {email}
            </span>

          </p>

        </div>

        {/* Error */}

        {error && (
          <div className="mb-4 p-3 bg-[#f0455f18] border border-[#f0455f44] rounded text-[#f0455f] text-xs font-mono">
            {error}
          </div>
        )}

        {/* OTP */}

        <div className="mb-6">

          <label className="block text-sm font-medium text-[#8c9bab] mb-4 text-center">
            Enter verification code
          </label>

          <div className="flex gap-2 justify-center mb-4">

            {otp.map((digit, index) => (
              <input
                key={index}
                id={`otp-${index}`}
                type="text"
                maxLength={1}
                value={digit}
                onChange={(e) =>
                  handleOtpInput(index, e.target.value)
                }
                onKeyDown={(e) => {

                  if (
                    e.key === 'Backspace' &&
                    !digit &&
                    index > 0
                  ) {
                    const prevInput = document.getElementById(
                      `otp-${index - 1}`
                    )

                    prevInput?.focus()
                  }

                }}
                className="w-10 h-10 text-center font-bold text-lg bg-[#121620] border border-[#1a2333] rounded-md focus:outline-none focus:border-[#1c9be8] text-white"
                disabled={isLoading}
              />
            ))}

          </div>

          {/* OTP Timer */}

          <div className="flex items-center justify-between text-xs text-[#698199] mb-4">

            <span>
              Expires in: {getOtpTimeRemaining()}
            </span>

            <button
              type="button"
              onClick={handleResendOtp}
              disabled={isLoading}
              className="text-[#1c9be8] hover:underline disabled:text-[#3a5060]"
            >
              Resend Code
            </button>

          </div>

        </div>

        {/* Verify Button */}

        <button
          onClick={handleOtpVerify}
          disabled={
            isLoading ||
            otp.join('').length !== 6
          }
          className="w-full bg-[#1c9be8] hover:bg-[#1580c4] disabled:bg-[#0a1a2a] text-white font-medium py-2.5 rounded-md transition-colors text-sm"
        >
          {isLoading
            ? 'Verifying...'
            : 'Verify & Sign In'}
        </button>

        {/* Back to Login */}

        <button
          type="button"
          onClick={() => {

            setStep('email-password')

            setOtp(['', '', '', '', '', ''])

            setError('')

          }}
          className="w-full mt-3 text-[#1c9be8] hover:underline text-xs font-medium"
        >
          Back to Login
        </button>

      </div>

    </div>
  )
}
