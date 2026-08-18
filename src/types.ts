// ═════════════════════════════════════════════════════════════════════════════
// SCREEN TYPES
// ═════════════════════════════════════════════════════════════════════════════

export type Screen =
  | 'dashboard'
  | 'customer-creation'
  | 'onboarding-requests'
  | 'customer-details'
  | 'loan-product-master'
  | 'loan-application'
  | 'document-management'
  | 'kyc-ckyc'
  | 'credit-bureau-integration'
  | 'ai-underwriting'
  | 'eligibility-calculator'
  | 'loan-approval-workflow'
  | 'sanction-letter'
  | 'loan-agreement'
  | 'disbursement'
  | 'repayment-schedule'
  | 'audit-trail'
  | 'reports-mis'
  | 'user-role-management'
  'branch-management'

// ═════════════════════════════════════════════════════════════════════════════
// CUSTOMER TYPES (ENHANCED)
// ═════════════════════════════════════════════════════════════════════════════

export type CustomerType = 'Individual' | 'Organisation'
export type CustomerSource = 'Consumer App' | 'Web Portal' | 'Branch' | 'Agent/DSA' | 'Employee'
export type CustomerActiveStatus = 'Active' | 'Inactive'
export type Gender = 'Male' | 'Female' | 'Other' | 'Prefer not to say'
export type EmploymentType = 'Salaried' | 'Self-Employed' | 'Business' | 'Professional' | 'Pensioner' | 'Other'
export type AddressType = 'Permanent' | 'Current' | 'Office'
// NOTE: kept the exact same values KYC.tsx already depends on ('Pending' | 'In Review' | 'Verified' | 'Rejected');
// only 'Expired' is newly added, which is additive and safe for that module's existing comparisons.
export type KYCStatus = 'Pending' | 'In Review' | 'Verified' | 'Rejected' | 'Expired'
export type DocumentStatus = 'Verified' | 'Pending' | 'Missing' | 'Rejected'

export interface CustomerAddress {
  type: AddressType
  line1: string
  line2?: string
  city: string
  district?: string
  state: string
  country: string
  pincode: string
}

export interface CustomerEmployment {
  type: EmploymentType
  employerOrBusinessName: string
  designationOrBusinessType?: string
  startDate?: string
}

export interface CustomerFinancial {
  monthlyNetIncome: number
  otherMonthlyIncome: number
  existingMonthlyObligations: number
}

export interface CustomerKYCDetails {
  verificationDate?: string
  verificationSource?: string
  referenceNumber?: string
  remarks?: string
}

export interface CustomerDocumentRecord {
  id: string
  type: string
  reference?: string
  status: DocumentStatus
  uploadedDate?: string
  verifiedDate?: string
  verifiedBy?: string
  remarks?: string
}

export interface CustomerActivityEntry {
  id: string
  date: string
  description: string
  actor?: string
}

export interface Customer {
  // ── System / Identity ──────────────────────────────────────────────
  id: string                          // Customer ID — system generated
  type: CustomerType                  // Customer Type *
  status: CustomerActiveStatus        // Customer Status * (Active/Inactive)
  statusReason?: string
  statusChangedDate?: string
  statusChangedBy?: string
  source: CustomerSource              // Customer Source *
  consumerAppCustomerId?: string      // present only when source = Consumer App
  registeredBranch?: string           // present when source = Branch
  createdAt: string                   // Registration Date [SYSTEM]
  createdBy: string                   // Created By [SYSTEM]
  updatedAt?: string                  // Last Updated Date [SYSTEM]
  updatedBy?: string

  // ── Personal / Legal Information ───────────────────────────────────
  name: string                        // Full Name / Legal Name *
  dob: string                         // DOB / Incorporation Date *
  gender?: Gender
  pan: string                         // PAN *
  aadhaar: string                     // Aadhaar / VID Reference *

  // ── Contact Information ─────────────────────────────────────────────
  mobile: string                      // Mobile Number *
  email: string                       // Email *

  // ── Address ──────────────────────────────────────────────────────────
  address: CustomerAddress

  // ── Employment / Business Profile ───────────────────────────────────
  employment: CustomerEmployment

  // ── Financial Profile ────────────────────────────────────────────────
  financial: CustomerFinancial

  // ── KYC ──────────────────────────────────────────────────────────────
  kycStatus: KYCStatus                // flat — depended on by KYC.tsx, kept unchanged in name
  kycDetails: CustomerKYCDetails      // supplementary KYC Summary fields

  // ── Documents & Activity ─────────────────────────────────────────────
  documents: CustomerDocumentRecord[]
  activity: CustomerActivityEntry[]
}

// ═════════════════════════════════════════════════════════════════════════════
// LOAN PRODUCT TYPES
// ═════════════════════════════════════════════════════════════════════════════

export interface LoanProduct {
  id: string
  name: string
  type: 'Home' | 'Auto' | 'Personal' | 'Business'
  minAmount: number
  maxAmount: number
  minTenure: number
  maxTenure: number
  rateType: 'Fixed' | 'Floating'
  rate: number
  processingFee: number
  status: 'Active' | 'Inactive'
}

// ═════════════════════════════════════════════════════════════════════════════
// LOAN APPLICATION TYPES
// ═════════════════════════════════════════════════════════════════════════════

export interface LoanApplication {
  id: string
  applicationNo: string
  customerId: string
  customerName: string
  productName: string
  amount: number
  tenure: number
  purpose: string
  status: 'Draft' | 'Submitted' | 'Under Review' | 'Appraised' | 'Recommended' | 'Approved' | 'Rejected' | 'Sanctioned' | 'Disbursed'
  appliedDate: string
  branch: string
  emi: number
  creditScore: number
  assignedTo: string
}

// ═════════════════════════════════════════════════════════════════════════════
// AUDIT LOG TYPES (ENHANCED)
// ═════════════════════════════════════════════════════════════════════════════

export interface AuditLog {
  id: string
  timestamp: string             // ISO format
  userId: string
  userName: string

  // Action Types
  action: 'CUSTOMER_CREATED'
    | 'CUSTOMER_EDITED'
    | 'CUSTOMER_DEACTIVATED'
    | 'CUSTOMER_REACTIVATED'
    | 'CUSTOMER_DELETED'
    | 'CUSTOMER_RECOVERED'
    | 'USER_LOGIN_SUCCESS'
    | 'USER_LOGIN_FAILED'
    | 'USER_LOGOUT'
    | 'PASSWORD_RESET'
    | 'PASSWORD_CHANGED'
    | 'EMAIL_OTP_SENT'
    | 'EMAIL_OTP_VERIFIED'
    | 'SESSION_EXPIRED'

  entity: 'Customer' | 'User' | 'Loan' | 'Auth'
  entityId: string

  // Change tracking
  previousValues?: Record<string, any>  // Old values (before change)
  newValues?: Record<string, any>       // New values (after change)
  changedFields?: string[]              // Which fields changed

  // Additional context
  details: string
  reason?: string                       // Why the action was taken
  ipAddress: string
  userAgent?: string
  severity: 'Info' | 'Warning' | 'Critical'
  status: 'Success' | 'Failed'
}

// ═════════════════════════════════════════════════════════════════════════════
// AUTHENTICATION & USER MANAGEMENT TYPES (NEW)
// ═════════════════════════════════════════════════════════════════════════════

/**
 * User Account Type
 * Represents a system user (staff member)
 */
export interface User {
  id: string
  email: string
  name: string
  passwordHash?: string         // Never sent to frontend
  role: UserRole
  branch: string

  // Status
  isActive: boolean
  isEmailVerified: boolean

  // Audit
  createdAt: string
  createdBy: string             // Admin who created this user
  lastLoginAt?: string
  lastLoginIp?: string
  passwordChangedAt?: string

  // Permissions
  permissions?: string[]        // Role-based permissions
}

/**
 * User Roles
 * Defines access levels in the system
 */
export type UserRole = 'Admin' | 'Branch Head' | 'Manager' | 'Loan Officer' | 'Credit Analyst'

/**
 * Authentication Session Type
 * Represents an active user session
 */
export interface AuthSession {
  userId: string
  email: string
  name: string
  role: UserRole
  branch: string

  // Tokens
  accessToken: string           // JWT or session token
  refreshToken?: string
  tokenType: 'Bearer'

  // Session metadata
  createdAt: string             // ISO format
  expiresAt: string
  lastActivityAt: string

  // Verification status
  isEmailVerified: boolean
  isMfaVerified: boolean

  // Security
  ipAddress: string
  userAgent: string
}

/**
 * OTP Verification Data
 * Used during login and password reset flows
 */
export interface OTPData {
  email: string
  otpCode: string               // 6-digit code
  purpose: 'login' | 'password-reset'
  attemptCount: number          // Failed attempts
  maxAttempts: number           // Maximum allowed (typically 3)

  createdAt: string             // When OTP was generated
  expiresAt: string             // When OTP expires (5 min default)
  verified: boolean             // Whether verified
  verifiedAt?: string

  // For tracking
  requestId: string             // Unique request identifier
}

/**
 * Login Request
 * Data sent during login step 1
 */
export interface LoginRequest {
  email: string
  password: string
  rememberMe?: boolean
}

/**
 * OTP Verification Request
 * Data sent during login/reset step 2
 */
export interface OTPVerificationRequest {
  email: string
  otpCode: string
  purpose: 'login' | 'password-reset'
}

/**
 * Password Reset Request
 * Data sent during password reset step 3
 */
export interface PasswordResetRequest {
  email: string
  newPassword: string
  otpCode: string
}

/**
 * Change Password Request
 * Data sent when user changes password
 */
export interface ChangePasswordRequest {
  userId: string
  currentPassword: string
  newPassword: string
}

/**
 * Login Response
 * Returned after successful login (step 2)
 */
export interface LoginResponse {
  success: boolean
  message?: string
  session?: AuthSession
  user?: {
    id: string
    email: string
    name: string
    role: UserRole
  }
}

/**
 * OTP Response
 * Status of OTP operations
 */
export interface OTPResponse {
  success: boolean
  message?: string
  expiresIn: number            // Seconds until expiry
  attemptsRemaining?: number
  nextResendIn?: number         // Seconds until can resend
}

// ═════════════════════════════════════════════════════════════════════════════
// PASSWORD VALIDATION TYPES
// ═════════════════════════════════════════════════════════════════════════════

/**
 * Password validation rules
 */
export interface PasswordRequirements {
  minLength: number             // Minimum characters
  requireUppercase: boolean
  requireLowercase: boolean
  requireNumbers: boolean
  requireSpecial: boolean
  specialChars: string          // Allowed special characters
}

/**
 * Password validation result
 */
export interface PasswordValidationResult {
  isValid: boolean
  errors: string[]             // Human-readable error messages
  score: number                // 0-100 password strength score
}

// ═════════════════════════════════════════════════════════════════════════════
// ERROR & RESPONSE TYPES
// ═════════════════════════════════════════════════════════════════════════════

/**
 * Standard API Response
 */
export interface ApiResponse<T> {
  success: boolean
  data?: T
  error?: {
    code: string
    message: string
    details?: Record<string, any>
  }
  timestamp: string
  requestId?: string
}

/**
 * Authentication Error Types
 */
export type AuthError =
  | 'INVALID_CREDENTIALS'
  | 'USER_NOT_FOUND'
  | 'USER_INACTIVE'
  | 'EMAIL_NOT_VERIFIED'
  | 'OTP_INVALID'
  | 'OTP_EXPIRED'
  | 'OTP_MAX_ATTEMPTS'
  | 'SESSION_EXPIRED'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'PASSWORD_INVALID'
  | 'PASSWORD_WEAK'

// ═════════════════════════════════════════════════════════════════════════════
// CUSTOMER MANAGEMENT STATE TYPES
// ═════════════════════════════════════════════════════════════════════════════

// ═════════════════════════════════════════════════════════════════════════════
// EXPORT SUMMARY
// ═════════════════════════════════════════════════════════════════════════════

/*
 * BREAKING CHANGES from v1:
 * - Customer interface now includes audit fields (createdBy, modifiedAt, etc.)
 * - Added User and AuthSession types for authentication
 * - Added OTP related types for 2FA
 * - Added password reset types
 * - Enhanced AuditLog with more action types
 * - Added PasswordRequirements and validation types
 *
 * MIGRATION:
 * 1. Update all Customer objects to include new audit fields
 * 2. Initialize createdBy and modifiedBy on all operations
 * 3. Update backend to generate and verify OTP codes
 * 4. Implement session token management
 * 5. Add password strength validation
 */

export type BranchType =
  | 'Head Office'
  | 'Sub Branch'


export type BranchStatus =
  | 'Active'
  | 'Inactive'

export interface Branch {
  id: number
  type: BranchType
  branchId: string
  bankName: string
  ifscCode: string
  location: string
  branchContact: string
  branchEmail: string
  managerName: string
  managerEmail: string
  contactNumber: string
   operatingHours: string
  dateOpened: string
  status: BranchStatus
}

export interface BranchFormData {
  type: BranchType
  branchId: string
  bankName: string
  ifscCode: string
  location: string
  branchContact: string
  branchEmail: string
  managerName: string
  managerEmail: string
  contactNumber: string
  operatingHours: string
  dateOpened: string
}