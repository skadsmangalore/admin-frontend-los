// ═══════════════════════════════════════════════════════════════════════════════
// TOP-LEVEL TYPE BARREL
// Customer types now live in src/screens/customer/customer.types.ts.
// They are re-exported here so every existing import of the form
//   import type { Customer, ... } from './types'          (from src/)
//   import type { Customer, ... } from '../../types'      (from screens/customer/)
// continues to work with no changes.
// ═══════════════════════════════════════════════════════════════════════════════

export type {
  // Primitives / enums
  CustomerType,
  CustomerSource,
  CustomerActiveStatus,
  Gender,
  MaritalStatus,
  ResidentialStatus,
  ResidenceType,
  AddressType,
  EmploymentType,
  OccupationType,
  IncomeSource,
  KYCStatus,
  DocumentStatus,
  OrgConstitution,
  NomineeRelationship,
  ESignStatus,
  // Sub-interfaces
  CustomerAddress,
  CustomerEmployment,
  CustomerFinancial,
  CustomerKYCDetails,
  CustomerDocumentRecord,
  CustomerActivityEntry,
  CustomerAccountDetails,
  NomineeDetails,
  BeneficialOwnerDetails,
  KeyPerson,
  AuthorizedSignatory,
  OrganisationDetails,
  LocationVerification,
  // Master interface
  Customer,
} from './screens/customer/customer.types'

// ═══════════════════════════════════════════════════════════════════════════════
// SCREEN TYPES
// ═══════════════════════════════════════════════════════════════════════════════

export type Screen =
  | 'dashboard'
  | 'customer-creation'
  | 'onboarding-requests'
  | 'customer-details'
  | 'loan-product-master'
  | 'loan-application'
  | 'document-management'
  | 'kyc-ekyc'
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
  | 'branch-management'

// ═══════════════════════════════════════════════════════════════════════════════
// LOAN PRODUCT TYPES
// ═══════════════════════════════════════════════════════════════════════════════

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

// ═══════════════════════════════════════════════════════════════════════════════
// LOAN APPLICATION TYPES
// ═══════════════════════════════════════════════════════════════════════════════

export interface LoanApplication {
  id: string;
  applicationNo: string;
  customerId: string;
  customerName: string;
  productName: string;
  amount: number;
  tenure: number;
  purpose: string;
  status:
    | "Draft"
    | "Submitted"
    | "Under Review"
    | "Appraised"
    | "Recommended"
    | "Approved"
    | "Rejected"
    | "Sanctioned"
    | "Disbursed";
  appliedDate: string;
  branch: string;
  emi: number;
  creditScore: number;
  assignedTo: string;
}

// ═══════════════════════════════════════════════════════════════════════════════
// AUDIT LOG TYPES
// ═══════════════════════════════════════════════════════════════════════════════

export interface AuditLog {
  id: string
  timestamp: string
  userId: string
  userName: string
  action: 'CUSTOMER_CREATED' | 'CUSTOMER_EDITED' | 'CUSTOMER_DEACTIVATED' | 'CUSTOMER_REACTIVATED'
    | 'CUSTOMER_DELETED' | 'CUSTOMER_RECOVERED' | 'USER_LOGIN_SUCCESS' | 'USER_LOGIN_FAILED'
    | 'USER_LOGOUT' | 'PASSWORD_RESET' | 'PASSWORD_CHANGED' | 'EMAIL_OTP_SENT'
    | 'EMAIL_OTP_VERIFIED' | 'SESSION_EXPIRED'
  entity: 'Customer' | 'User' | 'Loan' | 'Auth'
  entityId: string
  changes?: { field: string; oldValue?: string; newValue?: string }[]
  ipAddress?: string
  userAgent?: string
  notes?: string
}

// ═══════════════════════════════════════════════════════════════════════════════
// USER / AUTH TYPES
// ═══════════════════════════════════════════════════════════════════════════════

export type UserRole = 'Admin' | 'Branch Head' | 'Manager' | 'Loan Officer' | 'Credit Analyst'

export interface User {
  id: string
  email: string
  name: string
  passwordHash?: string
  role: UserRole
  branch: string
  isActive: boolean
  isEmailVerified: boolean
  createdAt: string
  createdBy: string
  lastLoginAt?: string
  lastLoginIp?: string
  passwordChangedAt?: string
  permissions?: string[]
}

export interface AuthSession {
  userId: string
  email: string
  name: string
  role: UserRole
  branch: string
  accessToken: string
  refreshToken?: string
  tokenType: 'Bearer'
  createdAt: string
  expiresAt: string
  lastActivityAt: string
  isEmailVerified: boolean
  isMfaVerified: boolean
  ipAddress: string
  userAgent: string
}

export interface OTPData {
  email: string
  otpCode: string
  purpose: 'login' | 'password-reset'
  attemptCount: number
  maxAttempts: number
  createdAt: string
  expiresAt: string
  verified: boolean
  verifiedAt?: string
  requestId: string
}

export interface LoginRequest { email: string; password: string; rememberMe?: boolean }
export interface OTPVerificationRequest { email: string; otpCode: string; purpose: 'login' | 'password-reset' }
export interface PasswordResetRequest { email: string; newPassword: string; otpCode: string }
export interface ChangePasswordRequest { userId: string; currentPassword: string; newPassword: string }

export interface LoginResponse {
  success: boolean
  message?: string
  session?: AuthSession
  user?: { id: string; email: string; name: string; role: UserRole }
}

export interface OTPResponse {
  success: boolean
  message?: string
  expiresIn: number
  attemptsRemaining?: number
  nextResendIn?: number
}

export interface PasswordRequirements {
  minLength: number
  requireUppercase: boolean
  requireLowercase: boolean
  requireNumbers: boolean
  requireSpecial: boolean
  specialChars: string
}

export interface PasswordValidationResult {
  isValid: boolean
  errors: string[]
  score: number
}

export type AuthError = 'INVALID_CREDENTIALS' | 'USER_NOT_FOUND' | 'USER_INACTIVE' | 'EMAIL_NOT_VERIFIED'
  | 'OTP_INVALID' | 'OTP_EXPIRED' | 'OTP_MAX_ATTEMPTS' | 'SESSION_EXPIRED' | 'UNAUTHORIZED'
  | 'FORBIDDEN' | 'PASSWORD_INVALID' | 'PASSWORD_WEAK'

export interface ApiResponse<T> {
  success: boolean
  data?: T
  error?: { code: string; message: string; details?: Record<string, unknown> }
  timestamp: string
  requestId?: string
}

// ═══════════════════════════════════════════════════════════════════════════════
// BRANCH TYPES
// ═══════════════════════════════════════════════════════════════════════════════

export type BranchType = "Head Office" | "Sub Branch";

export type BranchStatus = "Active" | "Inactive";

export interface Branch {
  id: number;
  type: BranchType;
  branchId: string;
  bankName: string;
  branchName: string;
  ifscCode: string;
  location: string;
  branchContact: string;
  branchEmail: string;
  managerName: string;
  managerEmail: string;
  managerPassword: string;
  contactNumber: string;
  operatingHours: string;
  dateOpened: string;
  status: BranchStatus;
  fullAddress: string;
  city: string;
  state: string;
  pincode: string;
  country: string;
}

export interface BranchFormData {
  type: BranchType;
  branchId: string;
  bankName: string;
  branchName: string;
  ifscCode: string;
  location: string;
  branchContact: string;
  branchEmail: string;
  managerName: string;
  managerEmail: string;
  managerPassword: string;
  contactNumber: string;
  operatingHours: string;
  dateOpened: string;
  fullAddress: string;
  city: string;
  state: string;
  pincode: string;
  country: string;
}