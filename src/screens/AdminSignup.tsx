import { useEffect, useState } from 'react'
import { ArrowLeft, Landmark, Eye } from 'lucide-react'

interface AdminSignupProps {
  onSignupSuccess: () => void
  onBackToLogin: () => void
}

export default function AdminSignup({
  onSignupSuccess,
  onBackToLogin,
}: AdminSignupProps) {
  // ──────────────────────────────────────────────────────────────
  // SIGNUP / OTP STEP
  // ──────────────────────────────────────────────────────────────

  const [step, setStep] = useState<'signup' | 'otp'>('signup')

  // ──────────────────────────────────────────────────────────────
  // SIGNUP FORM
  // ──────────────────────────────────────────────────────────────

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
 const [showPassword, setShowPassword] = useState(false)
const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  

  // ──────────────────────────────────────────────────────────────
  // OTP
  // ──────────────────────────────────────────────────────────────

  const [otp, setOtp] = useState(['', '', '', '', '', ''])

  const [otpExpiry, setOtpExpiry] = useState<Date | null>(null)

  const [otpAttempts, setOtpAttempts] = useState(0)

  const [otpTimeRemaining, setOtpTimeRemaining] = useState('5:00')

  // ──────────────────────────────────────────────────────────────
  // COMMON STATES
  // ──────────────────────────────────────────────────────────────

  const [error, setError] = useState('')

  const [isLoading, setIsLoading] = useState(false)

  // ──────────────────────────────────────────────────────────────
  // OTP TIMER
  // ──────────────────────────────────────────────────────────────

  useEffect(() => {
    if (!otpExpiry || step !== 'otp') {
      return
    }

    const timer = setInterval(() => {
      const now = new Date()

      const difference =
        otpExpiry.getTime() - now.getTime()

      if (difference <= 0) {
        setOtpTimeRemaining('0:00')
        clearInterval(timer)
        return
      }

      const minutes = Math.floor(difference / 60000)

      const seconds = Math.floor(
        (difference % 60000) / 1000
      )

      setOtpTimeRemaining(
        `${minutes}:${seconds
          .toString()
          .padStart(2, '0')}`
      )
    }, 1000)

    return () => clearInterval(timer)
  }, [otpExpiry, step])

  // ──────────────────────────────────────────────────────────────
  // GENERATE OTP
  // ──────────────────────────────────────────────────────────────

  function handleGenerateOtp(e: React.FormEvent) {
    e.preventDefault()

    setError('')
    setIsLoading(true)

    // Validate email
    if (!email) {
      setError('Please enter your email address')
      setIsLoading(false)
      return
    }

    if (!email.includes('@')) {
      setError('Invalid email format')
      setIsLoading(false)
      return
    }

    // Validate password
    if (!password) {
      setError('Please enter your password')
      setIsLoading(false)
      return
    }

    if (password.length < 6) {
      setError(
        'Password must contain at least 6 characters'
      )
      setIsLoading(false)
      return
    }

    // Validate confirm password
    if (!confirmPassword) {
      setError('Please confirm your password')
      setIsLoading(false)
      return
    }

    // Password matching validation
    if (password !== confirmPassword) {
      setError('Passwords do not match')
      setIsLoading(false)
      return
    }

    // Simulate OTP generation
    setTimeout(() => {
      const expiry = new Date(
        Date.now() + 5 * 60 * 1000
      )

      setOtpExpiry(expiry)

      setOtp([
        '',
        '',
        '',
        '',
        '',
        '',
      ])

      setOtpAttempts(0)

      setOtpTimeRemaining('5:00')

      setStep('otp')

      setError('')

      setIsLoading(false)

      // Demo OTP
      console.log('ADMIN SIGNUP OTP: 123456')

      console.log(
        'AUDIT: ADMIN_SIGNUP_OTP_GENERATED',
        {
          email,
          timestamp:
            new Date().toISOString(),
        }
      )
    }, 800)
  }

  // ──────────────────────────────────────────────────────────────
  // OTP INPUT
  // ──────────────────────────────────────────────────────────────

  function handleOtpInput(
    index: number,
    value: string
  ) {
    // Only allow numbers
    if (!/^\d*$/.test(value)) {
      return
    }

    const newOtp = [...otp]

    newOtp[index] = value.slice(-1)

    setOtp(newOtp)

    // Move to next input
    if (value && index < 5) {
      const nextInput =
        document.getElementById(
          `admin-signup-otp-${index + 1}`
        )

      nextInput?.focus()
    }
  }

  // ──────────────────────────────────────────────────────────────
  // OTP VERIFY
  // ──────────────────────────────────────────────────────────────

  function handleOtpVerify() {
    setError('')

    const otpCode = otp.join('')

    // Check OTP length
    if (otpCode.length !== 6) {
      setError(
        'Please enter all 6 digits'
      )
      return
    }

    // Check maximum attempts
    if (otpAttempts >= 3) {
      setError(
        'Too many failed attempts. Please request a new OTP.'
      )
      return
    }

    // Check OTP expiry
    if (
      otpExpiry &&
      new Date() > otpExpiry
    ) {
      setError(
        'OTP has expired. Please request a new one.'
      )
      return
    }

    setIsLoading(true)

    // Simulate OTP verification
    setTimeout(() => {
      // Demo OTP
      if (otpCode === '123456') {
        console.log(
          'AUDIT: ADMIN_SIGNUP_SUCCESS',
          {
            email,
            timestamp:
              new Date().toISOString(),
          }
        )

        setIsLoading(false)

        // Clear signup data
        setEmail('')
        setPassword('')
        setConfirmPassword('')

        setOtp([
          '',
          '',
          '',
          '',
          '',
          '',
        ])

        // IMPORTANT:
        // This sends the user back to Admin Login
        onSignupSuccess()
      } else {
        const newAttempts =
          otpAttempts + 1

        setOtpAttempts(newAttempts)

        const remaining =
          3 - newAttempts

        if (remaining <= 0) {
          setError(
            'Too many failed attempts. Please request a new OTP.'
          )
        } else {
          setError(
            `Invalid OTP. ${remaining} attempts remaining.`
          )
        }

        setOtp([
          '',
          '',
          '',
          '',
          '',
          '',
        ])

        setIsLoading(false)
      }
    }, 800)
  }

  // ──────────────────────────────────────────────────────────────
  // RESEND OTP
  // ──────────────────────────────────────────────────────────────

  function handleResendOtp() {
    if (isLoading) {
      return
    }

    setOtp([
      '',
      '',
      '',
      '',
      '',
      '',
    ])

    setOtpAttempts(0)

    const newExpiry = new Date(
      Date.now() + 5 * 60 * 1000
    )

    setOtpExpiry(newExpiry)

    setOtpTimeRemaining('5:00')

    setError('')

    console.log('ADMIN SIGNUP OTP: 123456')

    console.log(
      'AUDIT: ADMIN_SIGNUP_OTP_RESENT',
      {
        email,
        timestamp:
          new Date().toISOString(),
      }
    )
  }

  // ──────────────────────────────────────────────────────────────
  // BACK TO SIGNUP
  // ──────────────────────────────────────────────────────────────

  function handleBackToSignup() {
    setStep('signup')

    setOtp([
      '',
      '',
      '',
      '',
      '',
      '',
    ])

    setError('')

    setOtpAttempts(0)

    setOtpExpiry(null)

    setOtpTimeRemaining('5:00')
  }

  // ──────────────────────────────────────────────────────────────
  // RENDER: SIGNUP PAGE
  // ──────────────────────────────────────────────────────────────

  if (step === 'signup') {
    return (
      <div className="min-h-screen bg-[#08090d] flex items-center justify-center p-4 font-sans">

        <div className="w-full max-w-md bg-[#0d1017] border border-[#1a2333] rounded-xl p-8 relative">

          {/* Back Button */}

          <button
            onClick={onBackToLogin}
            className="absolute top-6 left-6 text-[#698199] hover:text-white transition-colors"
          >
            <ArrowLeft size={20} />
          </button>

          {/* Header */}

          <div className="flex flex-col items-center mb-8 pt-4">

            <div className="w-12 h-12 bg-[#1c9be8] rounded mb-4 flex items-center justify-center">
              <Landmark
                size={24}
                color="#fff"
              />
            </div>

            <h2 className="text-2xl font-bold text-white mb-2">
              Sign Up
            </h2>

            <p className="text-[#698199] text-sm text-center">
              Sign Up with your email and password
            </p>

          </div>

          {/* SIGNUP / LOGIN TOGGLE */}

          <div className="flex justify-center gap-3 mb-8">

            {/* Signup Active */}

            <button
              type="button"
              className="px-8 py-3 rounded-full bg-[#1c9be8] text-white font-semibold transition-colors"
            >
              Signup
            </button>

            {/* Login */}

            <button
              type="button"
              onClick={onBackToLogin}
              className="px-8 py-3 rounded-full bg-[#1a2030] text-[#8c9bab] hover:bg-[#2a3040] hover:text-white font-semibold transition-colors"
            >
              Login
            </button>

          </div>

          {/* Error */}

          {error && (
            <div className="mb-4 p-3 bg-[#f0455f18] border border-[#f0455f44] rounded text-[#f0455f] text-xs font-mono">
              {error}
            </div>
          )}

          {/* Signup Form */}

          <form
            onSubmit={handleGenerateOtp}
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
                onChange={(e) =>
                  setEmail(e.target.value)
                }
                className="w-full bg-[#121620] border border-[#1a2333] rounded-md px-4 py-2.5 text-white focus:outline-none focus:border-[#1c9be8] text-sm"
                placeholder="admin@bank.com"
              />

            </div>

            {/* Password */}

            {/* Password */}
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

            {/* Confirm Password */}

{/* Confirm Password */}
<div>
  <label className="block text-sm font-medium text-[#8c9bab] mb-1.5">
    Confirm Password
  </label>

  <div className="relative">
    <input
      type={showConfirmPassword ? 'text' : 'password'}
      value={confirmPassword}
      onChange={(e) => setConfirmPassword(e.target.value)}
      className="w-full bg-[#121620] border border-[#1a2333] rounded-md px-4 py-2.5 pr-12 text-white focus:outline-none focus:border-[#1c9be8] text-sm"
      placeholder="••••••••"
    />

    <button
      type="button"
      onClick={() => setShowConfirmPassword((prev) => !prev)}
      className="absolute right-3 top-1/2 -translate-y-1/2 text-[#698199] hover:text-white"
    >
      {showConfirmPassword ? <Eye size={18} /> : <Eye size={18} />}
    </button>
  </div>
</div>

            {/* Generate OTP */}

            <button
              type="submit"
              disabled={isLoading}
              className="w-full bg-[#1c9be8] hover:bg-[#1580c4] disabled:bg-[#0a1a2a] text-white font-semibold py-2.5 rounded-md mt-2 transition-colors text-sm"
            >
              {isLoading
                ? 'Generating OTP...'
                : 'Generate OTP'}
            </button>

          </form>

          {/* Footer */}

          <p className="text-center text-[#698199] text-xs mt-4">
            * You must verify your email with OTP before logging in
          </p>

        </div>
      </div>
    )
  }

  // ──────────────────────────────────────────────────────────────
  // RENDER: VERIFY EMAIL / OTP PAGE
  // ──────────────────────────────────────────────────────────────

  return (
    <div className="min-h-screen bg-[#08090d] flex items-center justify-center p-4 font-sans">

      <div className="w-full max-w-md bg-[#0d1017] border border-[#1a2333] rounded-xl p-8">

        {/* Header */}

        <div className="flex flex-col items-center mb-8">

          <div className="w-12 h-12 bg-[#1c9be8] rounded mb-4 flex items-center justify-center">
            <Landmark
              size={24}
              color="#fff"
            />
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
                id={`admin-signup-otp-${index}`}
                type="text"
                inputMode="numeric"
                maxLength={1}
                value={digit}
                onChange={(e) =>
                  handleOtpInput(
                    index,
                    e.target.value
                  )
                }
                onKeyDown={(e) => {

                  if (
                    e.key === 'Backspace' &&
                    !digit &&
                    index > 0
                  ) {
                    const previousInput =
                      document.getElementById(
                        `admin-signup-otp-${index - 1}`
                      )

                    previousInput?.focus()
                  }

                }}
                className="w-10 h-10 text-center font-bold text-lg bg-[#121620] border border-[#1a2333] rounded-md focus:outline-none focus:border-[#1c9be8] text-white"
                disabled={isLoading}
              />
            ))}

          </div>

          {/* Timer + Resend */}

          <div className="flex items-center justify-between text-xs text-[#698199] mb-4">

            <span>
              Expires in: {otpTimeRemaining}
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

        {/* Verify & Sign Up */}

        <button
          type="button"
          onClick={handleOtpVerify}
          disabled={
            isLoading ||
            otp.join('').length !== 6
          }
          className="w-full bg-[#1c9be8] hover:bg-[#1580c4] disabled:bg-[#0a1a2a] text-white font-semibold py-2.5 rounded-md transition-colors text-sm"
        >
          {isLoading
            ? 'Verifying...'
            : 'Verify & Sign Up'}
        </button>

        {/* Back to Signup */}

        <button
          type="button"
          onClick={handleBackToSignup}
          className="w-full mt-3 text-[#1c9be8] hover:underline text-xs font-medium"
        >
          Back to Signup
        </button>

      </div>
    </div>
  )
}