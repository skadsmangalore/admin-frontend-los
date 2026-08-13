import type { Customer, LoanProduct, LoanApplication, AuditLog } from './types'

export const CUSTOMERS: Customer[] = [
 
]

export const LOAN_PRODUCTS: LoanProduct[] = [
  { id: 'LP001', name: 'HomeSure Prime', type: 'Home', minAmount: 500000, maxAmount: 50000000, minTenure: 12, maxTenure: 360, rateType: 'Floating', rate: 8.65, processingFee: 0.5, status: 'Active' },
  { id: 'LP002', name: 'AutoDrive Loan', type: 'Auto', minAmount: 100000, maxAmount: 3000000, minTenure: 12, maxTenure: 84, rateType: 'Fixed', rate: 9.25, processingFee: 1.0, status: 'Active' },
  { id: 'LP003', name: 'QuickCash Personal', type: 'Personal', minAmount: 50000, maxAmount: 2500000, minTenure: 6, maxTenure: 60, rateType: 'Fixed', rate: 12.50, processingFee: 2.0, status: 'Active' },
  { id: 'LP004', name: 'BizGrow Term Loan', type: 'Business', minAmount: 1000000, maxAmount: 100000000, minTenure: 12, maxTenure: 120, rateType: 'Floating', rate: 10.75, processingFee: 1.5, status: 'Active' },
  { id: 'LP005', name: 'HomeSure Classic', type: 'Home', minAmount: 300000, maxAmount: 20000000, minTenure: 12, maxTenure: 240, rateType: 'Fixed', rate: 9.10, processingFee: 0.75, status: 'Active' },
  { id: 'LP006', name: 'MicroBiz Loan', type: 'Business', minAmount: 100000, maxAmount: 2000000, minTenure: 6, maxTenure: 60, rateType: 'Fixed', rate: 14.00, processingFee: 2.5, status: 'Inactive' },
]

export const LOAN_APPLICATIONS: LoanApplication[] = [
  { id: 'A001', applicationNo: 'LMS/2026/00001', customerId: 'C001', customerName: 'Rajesh Kumar Sharma', productName: 'HomeSure Prime', amount: 4500000, tenure: 240, purpose: 'Home Purchase', status: 'Sanctioned', appliedDate: '2026-07-16', branch: 'Mumbai Main', emi: 39842, creditScore: 742, assignedTo: 'Amit Desai' },
  { id: 'A002', applicationNo: 'LMS/2026/00002', customerId: 'C005', customerName: 'Vikram Patel', productName: 'BizGrow Term Loan', amount: 12500000, tenure: 84, purpose: 'Business Expansion', status: 'Approved', appliedDate: '2026-07-06', branch: 'Ahmedabad CG Road', emi: 204178, creditScore: 789, assignedTo: 'Sunita Rao' },
  { id: 'A003', applicationNo: 'LMS/2026/00003', customerId: 'C007', customerName: 'Deepak Verma', productName: 'QuickCash Personal', amount: 800000, tenure: 36, purpose: 'Medical Emergency', status: 'Under Review', appliedDate: '2026-07-21', branch: 'Delhi Connaught Place', emi: 26689, creditScore: 755, assignedTo: 'Ravi Shankar' },
  { id: 'A004', applicationNo: 'LMS/2026/00004', customerId: 'C003', customerName: 'Suresh Textiles Pvt Ltd', productName: 'BizGrow Term Loan', amount: 35000000, tenure: 120, purpose: 'Machinery Purchase', status: 'Appraised', appliedDate: '2026-07-11', branch: 'Chennai Anna Nagar', emi: 468302, creditScore: 718, assignedTo: 'Pradeep Nair' },
  { id: 'A005', applicationNo: 'LMS/2026/00005', customerId: 'C002', customerName: 'Priya Nair', productName: 'AutoDrive Loan', amount: 850000, tenure: 60, purpose: 'Vehicle Purchase', status: 'Submitted', appliedDate: '2026-07-19', branch: 'Bangalore Koramangala', emi: 17936, creditScore: 681, assignedTo: 'Meena Iyer' },
  { id: 'A006', applicationNo: 'LMS/2026/00006', customerId: 'C007', customerName: 'Deepak Verma', productName: 'HomeSure Classic', amount: 6800000, tenure: 180, purpose: 'Home Construction', status: 'Recommended', appliedDate: '2026-07-14', branch: 'Delhi Connaught Place', emi: 69382, creditScore: 755, assignedTo: 'Amit Desai' },
  { id: 'A007', applicationNo: 'LMS/2026/00007', customerId: 'C008', customerName: 'Kavitha Rajan', productName: 'QuickCash Personal', amount: 300000, tenure: 24, purpose: 'Education', status: 'Draft', appliedDate: '2026-07-25', branch: 'Pune FC Road', emi: 14129, creditScore: 658, assignedTo: '' },
  { id: 'A008', applicationNo: 'LMS/2026/00008', customerId: 'C001', customerName: 'Rajesh Kumar Sharma', productName: 'AutoDrive Loan', amount: 1200000, tenure: 48, purpose: 'Vehicle Purchase', status: 'Disbursed', appliedDate: '2026-06-20', branch: 'Mumbai Main', emi: 30046, creditScore: 742, assignedTo: 'Sunita Rao' },
]

export const AUDIT_LOGS: AuditLog[] = [
 // { id: 'AL001', timestamp: '2026-07-27 14:32:11', user: 'amit.desai', action: 'SANCTION_LETTER_GENERATED', entity: 'LoanApplication', entityId: 'A001', details: 'Sanction letter v2 generated for LMS/2026/00001 — ₹45,00,000 at 8.65%', ipAddress: '10.0.1.45', severity: 'Info' },
  //{ id: 'AL002', timestamp: '2026-07-27 13:55:04', user: 'sunita.rao', action: 'LOAN_APPROVED', entity: 'LoanApplication', entityId: 'A002', details: 'Final approval granted for LMS/2026/00002 — ₹1,25,00,000', ipAddress: '10.0.1.22', severity: 'Info' },
 // { id: 'AL003', timestamp: '2026-07-27 13:10:32', user: 'admin', action: 'ROLE_MODIFIED', entity: 'Role', entityId: 'R004', details: 'Permission "LOAN_APPROVE_L3" added to role "Senior Credit Manager"', ipAddress: '10.0.0.1', severity: 'Warning' },
 // { id: 'AL004', timestamp: '2026-07-27 12:45:18', user: 'pradeep.nair', action: 'KYC_VERIFIED', entity: 'Customer', entityId: 'C003', details: 'KYC verification completed for Suresh Textiles Pvt Ltd — PAN, GST, Bank statements confirmed', ipAddress: '10.0.1.67', severity: 'Info' },
 // { id: 'AL005', timestamp: '2026-07-27 11:30:55', user: 'ravi.shankar', action: 'LOGIN_FAILED', entity: 'User', entityId: 'ravi.shankar', details: 'Failed login attempt #3 from IP 203.145.67.89 — account temporarily locked', ipAddress: '203.145.67.89', severity: 'Critical' },
 // { id: 'AL006', timestamp: '2026-07-27 10:22:43', user: 'meena.iyer', action: 'DOCUMENT_UPLOADED', entity: 'Customer', entityId: 'C002', details: 'Income proof (Form 16) uploaded for Priya Nair — KYC status moved to In Review', ipAddress: '10.0.1.38', severity: 'Info' },
 // { id: 'AL007', timestamp: '2026-07-27 09:15:29', user: 'admin', action: 'USER_CREATED', entity: 'User', entityId: 'kavya.reddy', details: 'New user kavya.reddy created with role "Loan Officer" — Branch: Hyderabad Banjara Hills', ipAddress: '10.0.0.1', severity: 'Info' },
 // { id: 'AL008', timestamp: '2026-07-26 18:44:01', user: 'pradeep.nair', action: 'APPRAISAL_SUBMITTED', entity: 'LoanApplication', entityId: 'A004', details: 'Credit appraisal completed for LMS/2026/00004 — Risk Grade: BB+, DSCR: 1.42', ipAddress: '10.0.1.67', severity: 'Info' },
]

export const USERS = [
  { id: 'U001', name: 'Amit Desai', username: 'amit.desai', email: 'amit.desai@lmsbank.in', role: 'Senior Credit Manager', branch: 'Mumbai Main', status: 'Active', lastLogin: '2026-07-27 14:30' },
  { id: 'U002', name: 'Sunita Rao', username: 'sunita.rao', email: 'sunita.rao@lmsbank.in', role: 'Branch Manager', branch: 'Ahmedabad CG Road', status: 'Active', lastLogin: '2026-07-27 13:50' },
  { id: 'U003', name: 'Ravi Shankar', username: 'ravi.shankar', email: 'ravi.shankar@lmsbank.in', role: 'Loan Officer', branch: 'Delhi Connaught Place', status: 'Locked', lastLogin: '2026-07-27 11:28' },
  { id: 'U004', name: 'Pradeep Nair', username: 'pradeep.nair', email: 'pradeep.nair@lmsbank.in', role: 'Credit Analyst', branch: 'Chennai Anna Nagar', status: 'Active', lastLogin: '2026-07-27 09:10' },
  { id: 'U005', name: 'Meena Iyer', username: 'meena.iyer', email: 'meena.iyer@lmsbank.in', role: 'Loan Officer', branch: 'Bangalore Koramangala', status: 'Active', lastLogin: '2026-07-26 17:45' },
  { id: 'U006', name: 'Kavya Reddy', username: 'kavya.reddy', email: 'kavya.reddy@lmsbank.in', role: 'Loan Officer', branch: 'Hyderabad Banjara Hills', status: 'Active', lastLogin: 'Never' },
  { id: 'U007', name: 'Admin', username: 'admin', email: 'admin@lmsbank.in', role: 'System Administrator', branch: 'HQ', status: 'Active', lastLogin: '2026-07-27 09:00' },
]

export const ROLES = [
  { id: 'R001', name: 'System Administrator', permissions: 14, users: 1, description: 'Full system access including user management and configuration' },
  { id: 'R002', name: 'Branch Manager', permissions: 11, users: 6, description: 'Branch-level approval authority up to ₹50L, user management within branch' },
  { id: 'R003', name: 'Senior Credit Manager', permissions: 9, users: 8, description: 'Credit appraisal, approval up to ₹5Cr, sanction letter generation' },
  { id: 'R004', name: 'Credit Analyst', permissions: 7, users: 14, description: 'Credit appraisal and financial analysis, no approval authority' },
  { id: 'R005', name: 'Loan Officer', permissions: 5, users: 32, description: 'Customer onboarding, loan application initiation, KYC management' },
  { id: 'R006', name: 'Operations Executive', permissions: 4, users: 18, description: 'Disbursement processing and post-disbursement operations' },
  { id: 'R007', name: 'Viewer', permissions: 2, users: 11, description: 'Read-only access to reports and dashboards' },
]

export function formatINR(amount: number) {
  if (amount >= 10000000) return `₹${(amount / 10000000).toFixed(2)}Cr`
  if (amount >= 100000) return `₹${(amount / 100000).toFixed(2)}L`
  if (amount >= 1000) return `₹${(amount / 1000).toFixed(1)}K`
  return `₹${amount}`
}

export function calculateEMI(principal: number, ratePercent: number, tenureMonths: number) {
  const r = ratePercent / 100 / 12
  if (r === 0) return principal / tenureMonths
  return Math.round((principal * r * Math.pow(1 + r, tenureMonths)) / (Math.pow(1 + r, tenureMonths) - 1))
}

// Add mock OTP for testing
export const MOCK_OTP = '123456'
export const MOCK_USERS = [
  {
    id: 'USR001',
    email: 'officer@bank.com',
    name: 'John Doe',
    role: 'Loan Officer',
    branch: 'Mumbai Main',
    isActive: true,
    isEmailVerified: true,
  },
  // Add more test users
]