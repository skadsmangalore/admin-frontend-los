import type {
  Customer,
  CustomerSource,
  EmploymentType,
  AddressType,
  Gender,
  KYCStatus,
  DocumentStatus,
  CustomerActiveStatus,
  OccupationType,
  IncomeSource,
  OrgConstitution,
  OrgOperationType,
  BankAccountType,
  AccountHoldingType,
  NomineeRelationship,
} from '../../types'

export const CUSTOMER_TYPES = ['Individual', 'Organisation'] as const

// Customer Management:
// New customers can be created through these two sources only.
export const CUSTOMER_SOURCES: CustomerSource[] = [
  'Branch',
  'Consumer App',
]

export const OCCUPATION_TYPES: OccupationType[] = [
  'Salaried',
  'Self-Employed',
  'Business Owner',
  'Professional',
  'Homemaker',
  'Retired',
  'Student',
  'Other',
]

export const INCOME_SOURCES: IncomeSource[] = [
  'Salary',
  'Business Income',
  'Rental Income',
  'Investment Income',
  'Pension',
  'Agriculture',
  'Other',
]

export const ORG_CONSTITUTIONS: OrgConstitution[] = [
  'Proprietorship',
  'Partnership',
  'LLP',
  'Private Limited',
  'Public Limited',
  'Trust',
  'Society',
  'HUF',
  'Government',
  'Other',
]

export const ORG_OPERATION_TYPES: OrgOperationType[] = [
  'Single',
  'Joint',
  'Either or Survivor',
  'Any One or Survivor',
  'All Jointly',
]

export const INDUSTRY_TYPES = [
  'Manufacturing',
  'Trading',
  'Services',
  'Agriculture',
  'Construction',
  'IT / Software',
  'Healthcare',
  'Retail',
  'Hospitality',
  'Transportation',
  'Real Estate',
  'Financial Services',
  'Other',
]

export const BANK_ACCOUNT_TYPES: BankAccountType[] = [
  'Savings',
  'Current',
  'Overdraft',
  'Cash Credit',
]

export const ACCOUNT_HOLDING_TYPES: AccountHoldingType[] = [
  'Single',
  'Joint',
]

export const NOMINEE_RELATIONSHIPS: NomineeRelationship[] = [
  'Spouse',
  'Father',
  'Mother',
  'Son',
  'Daughter',
  'Brother',
  'Sister',
  'Other',
]

export const GENDERS: Gender[] = [
  'Male',
  'Female',
  'Other',
  'Prefer not to say',
]

export const EMPLOYMENT_TYPES: EmploymentType[] = [
  'Salaried',
  'Self-Employed',
  'Business',
  'Professional',
  'Pensioner',
  'Other',
]

export const ADDRESS_TYPES: AddressType[] = [
  'Permanent',
  'Current',
  'Office',
]

export const BRANCHES = [
  'Mumbai Main',
  'Bangalore Koramangala',
  'Chennai Anna Nagar',
  'Ahmedabad CG Road',
  'Delhi Connaught Place',
  'Pune FC Road',
  'Kochi Ernakulam',
  'Hyderabad Banjara Hills',
]

export const STATES = [
  'Maharashtra',
  'Karnataka',
  'Tamil Nadu',
  'Gujarat',
  'Delhi',
  'Kerala',
  'Telangana',
  'Uttar Pradesh',
  'West Bengal',
  'Rajasthan',
  'Punjab',
  'Haryana',
]

export const DOCUMENT_TYPES = [
  'PAN',
  'Aadhaar',
  'Address Proof',
  'Income Proof',
  'Bank Statement',
  'GST Certificate',
  'Director KYC',
]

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

// Statuses considered pending onboarding
export const ONBOARDING_PENDING_STATUSES: KYCStatus[] = [
  'Pending',
  'In Review',
]

// ─────────────────────────────────────────────────────────────────────────────
// GENERAL HELPERS
// ─────────────────────────────────────────────────────────────────────────────

export function formatCurrency(amount: number): string {
  return `₹${amount.toLocaleString('en-IN')}`
}

export function netAvailableIncome(financial: {
  monthlyNetIncome: number
  otherMonthlyIncome: number
  existingMonthlyObligations: number
}): number {
  return (
    financial.monthlyNetIncome +
    financial.otherMonthlyIncome -
    financial.existingMonthlyObligations
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// VALIDATION
// ─────────────────────────────────────────────────────────────────────────────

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
  // Accepts:
  // 1. 12-digit Aadhaar
  // 2. XXXX-XXXX-1234
  // 3. XXXX-XXXX-XXXX
  // 4. N/A
  return /^(\d{4}-\d{4}-\d{4}|XXXX-XXXX-\d{4}|\d{12}|N\/A)$/.test(
    aadhaar.trim()
  )
}

// 21-character MCA registration / CIN number
export function validateMCARegistrationNo(value: string): boolean {
  return /^[A-Za-z0-9]{21}$/.test(value.trim())
}

export function validateIFSC(ifsc: string): boolean {
  return /^[A-Z]{4}0[A-Z0-9]{6}$/.test(ifsc.toUpperCase().trim())
}

export function validateGSTIN(gstin: string): boolean {
  return /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(
    gstin.toUpperCase().trim()
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// DORMANCY
// Auto-Inactive after 12 months with no recorded activity
// ─────────────────────────────────────────────────────────────────────────────

export const DORMANCY_MONTHS = 12

/**
 * Returns the most recent activity date for a customer.
 *
 * Priority:
 * 1. Latest activity-log date
 * 2. Customer updatedAt
 * 3. Customer createdAt
 */
export function lastActivityDate(
  customer: Pick<Customer, 'activity' | 'updatedAt' | 'createdAt'>
): string {
  const activityDates = customer.activity.map((a) => a.date)

  const candidates = [
    ...activityDates,
    customer.updatedAt,
    customer.createdAt,
  ].filter(Boolean) as string[]

  return candidates.reduce(
    (latest, date) => (date > latest ? date : latest),
    candidates[0] ?? customer.createdAt
  )
}

/**
 * Returns true when the customer's last recorded activity
 * is 12 or more months old.
 */
export function isDormant(
  customer: Pick<Customer, 'activity' | 'updatedAt' | 'createdAt'>,
  asOf: Date = new Date()
): boolean {
  const last = new Date(lastActivityDate(customer))

  const cutoff = new Date(asOf)
  cutoff.setMonth(cutoff.getMonth() - DORMANCY_MONTHS)

  return last <= cutoff
}

/**
 * Automatically changes Active customers to Inactive
 * when they have been dormant for 12+ months.
 *
 * Already-Inactive customers are not changed.
 */
export function applyDormancyAutoInactivation(
  customers: Customer[],
  asOf: Date = new Date()
): {
  items: Customer[]
  changedIds: string[]
} {
  const today = asOf.toISOString().slice(0, 10)
  const changedIds: string[] = []

  const items = customers.map((customer) => {
    if (
      customer.status !== 'Active' ||
      !isDormant(customer, asOf)
    ) {
      return customer
    }

    changedIds.push(customer.id)

    return {
      ...customer,
      status: 'Inactive' as const,
      statusReason: `Auto-deactivated — no recorded activity for ${DORMANCY_MONTHS}+ months`,
      statusChangedDate: today,
      statusChangedBy: 'SYSTEM',
      activity: [
        ...customer.activity,
        {
          id: `AC-${customer.id}-${customer.activity.length + 1}`,
          date: today,
          description: `Customer status auto-changed to Inactive — dormant for ${DORMANCY_MONTHS}+ months`,
          actor: 'SYSTEM',
        },
      ],
    }
  })

  return {
    items,
    changedIds,
  }
}