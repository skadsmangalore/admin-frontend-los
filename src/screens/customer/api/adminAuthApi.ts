import { apiRequest } from "./apiClient";

export interface AdminAuthResponse {
  id: string;
  email: string;
  role: "ADMIN";
  createdAt: string;
  token: string;
}

export interface ForgotPasswordResponse {
  message: string;
}

export interface VerifyOtpResponse {
  message: string;
  verified: boolean;
}

export function signupAdmin(
  email: string,
  password: string,
): Promise<AdminAuthResponse> {
  return apiRequest<AdminAuthResponse>("/api/auth/admin/signup", {
    method: "POST",
    body: { email, password },
  });
}

export function signinAdmin(
  email: string,
  password: string,
): Promise<AdminAuthResponse> {
  return apiRequest<AdminAuthResponse>("/api/auth/admin/signin", {
    method: "POST",
    body: { email, password },
  });
}

export function requestAdminPasswordReset(
  email: string,
): Promise<ForgotPasswordResponse> {
  return apiRequest<ForgotPasswordResponse>("/api/auth/admin/forgot-password", {
    method: "POST",
    body: { email },
  });
}

export function verifyAdminOtp(
  email: string,
  otp: string,
): Promise<VerifyOtpResponse> {
  return apiRequest<VerifyOtpResponse>("/api/auth/admin/verify-otp", {
    method: "POST",
    body: { email, otp },
  });
}

export function resendAdminSignupOtp(
  email: string,
): Promise<ForgotPasswordResponse> {
  return apiRequest<ForgotPasswordResponse>(
    "/api/auth/admin/signup/resend-otp",
    {
      method: "POST",
      body: { email },
    },
  );
}

export function resetAdminPassword(
  email: string,
  otp: string,
  newPassword: string,
): Promise<ForgotPasswordResponse> {
  return apiRequest<ForgotPasswordResponse>("/api/auth/admin/reset-password", {
    method: "POST",
    body: { email, otp, newPassword },
  });
}

export function verifyAdminPasswordResetOtp(
  email: string,
  otp: string,
): Promise<VerifyOtpResponse> {
  return apiRequest<VerifyOtpResponse>(
    "/api/auth/admin/forgot-password/verify-otp",
    {
      method: "POST",
      body: { email, otp },
    }
  );
}