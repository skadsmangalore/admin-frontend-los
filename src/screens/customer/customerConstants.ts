import type { CustomerSource, EmploymentType, AddressType, Gender, KYCStatus, DocumentStatus, CustomerActiveStatus } from '../../types'

export const CUSTOMER_TYPES = ['Individual', 'Organisation'] as const

export const CUSTOMER_SOURCES: CustomerSource[] = ['Consumer App', 'Web Portal', 'Branch', 'Agent/DSA', 'Employee']

export const GENDERS: Gender[] = ['Male', 'Female', 'Other', 'Prefer not to say']

export const EMPLOYMENT_TYPES: EmploymentType[] = ['Salaried', 'Self-Employed', 'Business', 'Professional', 'Pensioner', 'Other']

export const ADDRESS_TYPES: AddressType[] = ['Permanent', 'Current', 'Office']

export const BRANCHES = [
  'Mumbai Main', 'Bangalore Koramangala', 'Chennai Anna Nagar', 'Ahmedabad CG Road',
  'Delhi Connaught Place', 'Pune FC Road', 'Kochi Ernakulam', 'Hyderabad Banjara Hills',
]

export const STATES = [
  'Maharashtra', 'Karnataka', 'Tamil Nadu', 'Gujarat', 'Delhi', 'Kerala', 'Telangana',
  'Uttar Pradesh', 'West Bengal', 'Rajasthan', 'Punjab', 'Haryana',
]

export const DOCUMENT_TYPES = ['PAN', 'Aadhaar', 'Address Proof', 'Income Proof', 'Bank Statement', 'GST Certificate', 'Director KYC']

export const KYC_STATUS_COLOR: Record<KYCStatus, string> = {
  Verified: '#22c55e',
  'In Review': '#f5a623',
  Pending: '#6a8298',
  Rejected: '#f0455f',
  Expired: '#8b5cf6',
}

export const DOCUMENT_STATUS_COLOR: Record<DocumentStatus, string> = {
  Verified: '#22c55e',
  Pending: '#f5a623',
  Missing: '#6a8298',
  Rejected: '#f0455f',
}

export const ACTIVE_STATUS_COLOR: Record<CustomerActiveStatus, string> = {
  Active: '#22c55e',
  Inactive: '#6a8298',
}

export const SOURCE_COLOR: Record<CustomerSource, string> = {
  'Consumer App': '#8b5cf6',
  'Web Portal': '#5ba3ff',
  Branch: '#1c9be8',
  'Agent/DSA': '#f5a623',
  Employee: '#22c55e',
}

// Statuses considered "pending onboarding" for the Onboarding Requests queue
export const ONBOARDING_PENDING_STATUSES: KYCStatus[] = ['Pending', 'In Review']

export function formatCurrency(amount: number): string {
  return `₹${amount.toLocaleString('en-IN')}`
}

export function netAvailableIncome(financial: { monthlyNetIncome: number; otherMonthlyIncome: number; existingMonthlyObligations: number }): number {
  return financial.monthlyNetIncome + financial.otherMonthlyIncome - financial.existingMonthlyObligations
}

export function validatePAN(pan: string): boolean {
  return /^[A-Z]{5}[0-9]{4}[A-Z]$/.test(pan.toUpperCase())
}

export function validateMobile(mobile: string): boolean {
  return /^[6-9][0-9]{9}$/.test(mobile)
}

export function validateEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
}

export function validatePincode(pincode: string): boolean {
  return /^[0-9]{6}$/.test(pincode)
}

export function validateAadhaar(aadhaar: string): boolean {
  // Accepts a masked/reference form (e.g. XXXX-XXXX-1234) or a raw 12-digit number
  return /^(\d{4}-\d{4}-\d{4}|XXXX-XXXX-\d{4}|\d{12}|N\/A)$/.test(aadhaar.trim())
}
