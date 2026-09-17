import { useState, useEffect } from "react";
import { ArrowLeft, Landmark, CheckCircle, AlertCircle } from "lucide-react";
import {
  requestAdminPasswordReset,
  resetAdminPassword,
  verifyAdminPasswordResetOtp,
} from "./customer/api/adminAuthApi";

interface PasswordResetProps {
  onResetSuccess: () => void;
  onBackToLogin: () => void;
}

export default function PasswordResetScreen({
  onResetSuccess,
  onBackToLogin,
}: PasswordResetProps) {
  const [step, setStep] = useState<"email" | "otp" | "password" | "success">(
    "email",
  );
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState(["", "", "", "", "", ""]);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [otpAttempts, setOtpAttempts] = useState(0);
  const [passwordErrors, setPasswordErrors] = useState<string[]>([]);
  const [otpExpiry, setOtpExpiry] = useState<Date | null>(null);

  const [secondsRemaining, setSecondsRemaining] = useState(300);
  const canResendOtp = secondsRemaining <= 0;

  useEffect(() => {
    if (!otpExpiry) return;

    const timer = setInterval(() => {
      setSecondsRemaining(
        Math.max(0, Math.ceil((otpExpiry.getTime() - Date.now()) / 1000)),
      );
    }, 1000);

    return () => clearInterval(timer);
  }, [otpExpiry]);

  // ──────────────────────────────────────────────────────────────
  // Password Validation Rules
  // ──────────────────────────────────────────────────────────────

  function validatePassword(pwd: string) {
    const errors: string[] = [];
    if (pwd.length < 8) errors.push("Min 8 characters");
    if (!/[A-Z]/.test(pwd)) errors.push("1 uppercase letter");
    if (!/[0-9]/.test(pwd)) errors.push("1 number");
    if (!/[!@#$%^&*]/.test(pwd)) errors.push("1 special character (!@#$%^&*)");
    return errors;
  }

  function handlePasswordChange(e: React.ChangeEvent<HTMLInputElement>) {
    const pwd = e.target.value;
    setNewPassword(pwd);
    if (pwd) {
      setPasswordErrors(validatePassword(pwd));
    } else {
      setPasswordErrors([]);
    }
  }

  // ──────────────────────────────────────────────────────────────
  // STEP 1: Email Entry
  // ──────────────────────────────────────────────────────────────

  async function handleEmailSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setIsLoading(true);

    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail) {
      setError("Please enter your email address");
      setIsLoading(false);
      return;
    }

    if (!/^\S+@\S+\.\S+$/.test(normalizedEmail)) {
      setError("Invalid email format");
      setIsLoading(false);
      return;
    }

    try {
      await requestAdminPasswordReset(normalizedEmail);
      setEmail(normalizedEmail);
      setStep("otp");
      setOtpExpiry(new Date(Date.now() + 1 * 60 * 1000));
      setSecondsRemaining(300);
      setOtpAttempts(0);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to send reset code",
      );
    } finally {
      setIsLoading(false);
    }
  }
  // ──────────────────────────────────────────────────────────────
  // STEP 2: OTP Verification
  // ──────────────────────────────────────────────────────────────

  function handleOtpInput(index: number, value: string) {
    if (!/^\d*$/.test(value)) return;
    const newOtp = [...otp];
    newOtp[index] = value.slice(-1);
    setOtp(newOtp);

    if (value && index < 5) {
      const nextInput = document.getElementById(`reset-otp-${index + 1}`);
      nextInput?.focus();
    }
  }

  async function handleOtpVerify() {
    setError("");
    setIsLoading(true);
    const otpCode = otp.join("");

    if (otpCode.length !== 6) {
      setError("Please enter all 6 digits");
      setIsLoading(false);
      return;
    }
    if (otpAttempts >= 3) {
      setError("Too many failed attempts. Request a new OTP.");
      setIsLoading(false);
      return;
    }
    console.log("otpExpiry =", otpExpiry);
    console.log("current =", new Date());
    if (otpExpiry && new Date() > otpExpiry) {
      setError("OTP has expired. Please request a new one.");
      setIsLoading(false);
      return;
    }

    try {
      const response = await verifyAdminPasswordResetOtp(email, otpCode);
      console.log("VERIFY RESPONSE:", response);
      if (!response.verified)
        throw new Error(response.message || "Invalid OTP");
      setStep("password");
    } catch (err) {
      setOtpAttempts((attempts) => attempts + 1);
      setError(err instanceof Error ? err.message : "Invalid OTP");
      setOtp(["", "", "", "", "", ""]);
    } finally {
      setIsLoading(false);
    }
  }
  async function handleResendOtp() {
    setIsLoading(true);
    setOtp(["", "", "", "", "", ""]);
    setError("");
    try {
      await requestAdminPasswordReset(email);
      setOtpAttempts(0);
      setOtpExpiry(new Date(Date.now() + 5 * 60 * 1000));
      setSecondsRemaining(300);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to resend reset code",
      );
    } finally {
      setIsLoading(false);
    }
  }
  // ──────────────────────────────────────────────────────────────
  // STEP 3: New Password Entry
  // ──────────────────────────────────────────────────────────────

  async function handlePasswordReset(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setIsLoading(true);

    if (!newPassword || !confirmPassword) {
      setError("Please fill in all password fields");
      setIsLoading(false);
      return;
    }
    if (passwordErrors.length > 0) {
      setError("Password does not meet requirements");
      setIsLoading(false);
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("Passwords do not match");
      setIsLoading(false);
      return;
    }

    try {
      await resetAdminPassword(email, otp.join(""), newPassword);
      setStep("success");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to reset password");
    } finally {
      setIsLoading(false);
    }
  }
  // ──────────────────────────────────────────────────────────────
  // RENDER: Email Entry (STEP 1)
  // ──────────────────────────────────────────────────────────────

  if (step === "email") {
    return (
      <div className="min-h-screen bg-[#08090d] flex items-center justify-center p-4 font-sans">
        <div className="w-full max-w-md bg-[#0d1017] border border-[#1a2333] rounded-xl p-8">
          <div className="flex flex-col items-center mb-8">
            <div className="w-12 h-12 bg-[#1c9be8] rounded mb-4 flex items-center justify-center">
              <Landmark size={24} color="#fff" />
            </div>
            <h2 className="text-2xl font-bold text-white mb-2">
              Reset Password
            </h2>
            <p className="text-[#698199] text-sm text-center">
              Enter your email address to receive a reset code
            </p>
          </div>

          {error && (
            <div className="mb-4 p-3 bg-[#f0455f18] border border-[#f0455f44] rounded text-[#f0455f] text-xs font-mono flex gap-2">
              <AlertCircle size={14} className="shrink-0 mt-0.5" />
              {error}
            </div>
          )}

          <form onSubmit={handleEmailSubmit} className="flex flex-col gap-4">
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

            <button
              type="submit"
              disabled={isLoading}
              className="w-full bg-[#1c9be8] hover:bg-[#1580c4] disabled:bg-[#0a1a2a] text-white font-medium py-2.5 rounded-md mt-2 transition-colors text-sm"
            >
              {isLoading ? "Sending..." : "Send Reset Code"}
            </button>
          </form>

          <button
            onClick={onBackToLogin}
            className="w-full mt-4 text-[#1c9be8] hover:underline text-xs font-medium"
          >
            Back to Login
          </button>
        </div>
      </div>
    );
  }

  // ──────────────────────────────────────────────────────────────
  // RENDER: OTP Verification (STEP 2)
  // ──────────────────────────────────────────────────────────────

  if (step === "otp") {
    const timeRemaining = `${Math.floor(secondsRemaining / 60)}:${String(
      secondsRemaining % 60,
    ).padStart(2, "0")}`;

    return (
      <div className="min-h-screen bg-[#08090d] flex items-center justify-center p-4 font-sans">
        <div className="w-full max-w-md bg-[#0d1017] border border-[#1a2333] rounded-xl p-8">
          <div className="flex flex-col items-center mb-8">
            <div className="w-12 h-12 bg-[#1c9be8] rounded mb-4 flex items-center justify-center">
              <Landmark size={24} color="#fff" />
            </div>
            <h2 className="text-2xl font-bold text-white mb-2">Verify Email</h2>
            <p className="text-[#698199] text-sm text-center">
              We've sent a 6-digit code to
              <br />
              <span className="font-mono text-[#1c9be8]">{email}</span>
            </p>
          </div>

          {error && (
            <div className="mb-4 p-3 bg-[#f0455f18] border border-[#f0455f44] rounded text-[#f0455f] text-xs font-mono flex gap-2">
              <AlertCircle size={14} className="shrink-0 mt-0.5" />
              {error}
            </div>
          )}

          <div className="mb-6">
            <label className="block text-sm font-medium text-[#8c9bab] mb-4 text-center">
              Enter verification code
            </label>

            <div className="flex gap-2 justify-center mb-4">
              {otp.map((digit, index) => (
                <input
                  key={index}
                  id={`reset-otp-${index}`}
                  type="text"
                  maxLength={1}
                  value={digit}
                  onChange={(e) => handleOtpInput(index, e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Backspace" && !digit && index > 0) {
                      const prevInput = document.getElementById(
                        `reset-otp-${index - 1}`,
                      );
                      prevInput?.focus();
                    }
                  }}
                  className="w-10 h-10 text-center font-bold text-lg bg-[#121620] border border-[#1a2333] rounded-md focus:outline-none focus:border-[#1c9be8] text-white"
                  disabled={isLoading}
                />
              ))}
            </div>

            <div className="flex items-center justify-between text-xs text-[#698199] mb-4">
              <span>Expires in: {timeRemaining}</span>

              {canResendOtp ? (
                <button
                  type="button"
                  onClick={handleResendOtp}
                  disabled={isLoading}
                  className="text-[#1c9be8] hover:underline"
                >
                  Resend Code
                </button>
              ) : (
                <span>Resend</span>
              )}
            </div>
          </div>

          <button
            onClick={handleOtpVerify}
            disabled={isLoading || otp.join("").length !== 6}
            className="w-full bg-[#1c9be8] hover:bg-[#1580c4] disabled:bg-[#0a1a2a] text-white font-medium py-2.5 rounded-md transition-colors text-sm"
          >
            {isLoading ? "Verifying..." : "Verify Code"}
          </button>

          <button
            type="button"
            onClick={() => {
              setStep("email");
              setOtp(["", "", "", "", "", ""]);
              setError("");
            }}
            className="w-full mt-3 text-[#1c9be8] hover:underline text-xs font-medium"
          >
            Back
          </button>
        </div>
      </div>
    );
  }

  // ──────────────────────────────────────────────────────────────
  // RENDER: New Password (STEP 3)
  // ──────────────────────────────────────────────────────────────

  if (step === "password") {
    const isPasswordValid = newPassword && passwordErrors.length === 0;
    const passwordsMatch =
      newPassword && confirmPassword && newPassword === confirmPassword;

    return (
      <div className="min-h-screen bg-[#08090d] flex items-center justify-center p-4 font-sans">
        <div className="w-full max-w-md bg-[#0d1017] border border-[#1a2333] rounded-xl p-8">
          <div className="flex flex-col items-center mb-8">
            <div className="w-12 h-12 bg-[#1c9be8] rounded mb-4 flex items-center justify-center">
              <Landmark size={24} color="#fff" />
            </div>
            <h2 className="text-2xl font-bold text-white mb-2">
              Create New Password
            </h2>
            <p className="text-[#698199] text-sm text-center">
              Enter a strong password to secure your account
            </p>
          </div>

          {error && (
            <div className="mb-4 p-3 bg-[#f0455f18] border border-[#f0455f44] rounded text-[#f0455f] text-xs font-mono flex gap-2">
              <AlertCircle size={14} className="shrink-0 mt-0.5" />
              {error}
            </div>
          )}

          <form onSubmit={handlePasswordReset} className="flex flex-col gap-4">
            <div>
              <label className="block text-sm font-medium text-[#8c9bab] mb-1.5">
                New Password
              </label>
              <input
                type="password"
                value={newPassword}
                onChange={handlePasswordChange}
                className="w-full bg-[#121620] border border-[#1a2333] rounded-md px-4 py-2.5 text-white focus:outline-none focus:border-[#1c9be8] text-sm"
                placeholder="••••••••"
              />

              {/* Password Requirements */}
              {newPassword && (
                <div className="mt-3 space-y-1">
                  <div className="text-xs font-mono text-[#8c9bab]">
                    Requirements:
                  </div>
                  {[
                    { req: "Min 8 characters", met: newPassword.length >= 8 },
                    {
                      req: "1 uppercase letter",
                      met: /[A-Z]/.test(newPassword),
                    },
                    { req: "1 number", met: /[0-9]/.test(newPassword) },
                    {
                      req: "1 special character (!@#$%^&*)",
                      met: /[!@#$%^&*]/.test(newPassword),
                    },
                  ].map((item) => (
                    <div
                      key={item.req}
                      className="flex items-center gap-2 text-xs"
                    >
                      {item.met ? (
                        <CheckCircle size={12} className="text-[#22c55e]" />
                      ) : (
                        <div className="w-3 h-3 rounded-full border border-[#3a5060]" />
                      )}
                      <span style={{ color: item.met ? "#22c55e" : "#698199" }}>
                        {item.req}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-[#8c9bab] mb-1.5">
                Confirm Password
              </label>
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full bg-[#121620] border border-[#1a2333] rounded-md px-4 py-2.5 text-white focus:outline-none focus:border-[#1c9be8] text-sm"
                placeholder="••••••••"
              />

              {confirmPassword && newPassword && (
                <div className="mt-2 flex items-center gap-2 text-xs">
                  {passwordsMatch ? (
                    <>
                      <CheckCircle size={12} className="text-[#22c55e]" />
                      <span className="text-[#22c55e]">Passwords match</span>
                    </>
                  ) : (
                    <>
                      <AlertCircle size={12} className="text-[#f0455f]" />
                      <span className="text-[#f0455f]">
                        Passwords do not match
                      </span>
                    </>
                  )}
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={isLoading || !isPasswordValid || !passwordsMatch}
              className="w-full bg-[#1c9be8] hover:bg-[#1580c4] disabled:bg-[#0a1a2a] text-white font-medium py-2.5 rounded-md mt-2 transition-colors text-sm"
            >
              {isLoading ? "Resetting..." : "Reset Password"}
            </button>
          </form>

          <button
            onClick={onBackToLogin}
            className="w-full mt-4 text-[#1c9be8] hover:underline text-xs font-medium"
          >
            Back to Login
          </button>
        </div>
      </div>
    );
  }

  // ──────────────────────────────────────────────────────────────
  // RENDER: Success (STEP 4)
  // ──────────────────────────────────────────────────────────────

  return (
    <div className="min-h-screen bg-[#08090d] flex items-center justify-center p-4 font-sans">
      <div className="w-full max-w-md bg-[#0d1017] border border-[#1a2333] rounded-xl p-8 text-center">
        <div className="flex justify-center mb-6">
          <div className="w-16 h-16 bg-[#22c55e18] rounded-full flex items-center justify-center">
            <CheckCircle size={32} className="text-[#22c55e]" />
          </div>
        </div>

        <h2 className="text-2xl font-bold text-white mb-2">
          Password Reset Successful
        </h2>
        <p className="text-[#698199] text-sm mb-8">
          Your password has been updated successfully. You can now log in with
          your new password.
        </p>

        <button
          onClick={onResetSuccess}
          className="w-full bg-[#1c9be8] hover:bg-[#1580c4] text-white font-medium py-2.5 rounded-md transition-colors text-sm"
        >
          Go to Login
        </button>
      </div>
    </div>
  );
}
