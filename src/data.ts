import type { Customer } from './screens/customer/customer.types'
import type { LoanProduct, LoanApplication, AuditLog, Branch } from './types'

// Kept only as historical design/reference data. Customer Management must not
// consume this collection; live records are provided by the Customer API.
export const CUSTOMERS: Customer[] = [
  {
    id: 'C001', type: 'Individual', status: 'Active', source: 'Branch', registeredBranch: 'Mumbai Main',
    createdAt: '2026-05-12', createdBy: 'amit.desai',
    name: 'Rajesh Kumar Sharma', dob: '1985-03-14', gender: 'Male', pan: 'AAAPS1234K', aadhaar: 'XXXX-XXXX-4521',
    mobile: '9820045671', email: 'rajesh.sharma@gmail.com',
    address: { type: 'Permanent', line1: '204, Sunrise Apartments, Linking Road', city: 'Mumbai', district: 'Mumbai Suburban', state: 'Maharashtra', country: 'India', pincode: '400050' },
    employment: { type: 'Salaried', employerOrBusinessName: 'Tata Consultancy Services', designationOrBusinessType: 'Senior Manager', startDate: '2015-06-01' },
    financial: { monthlyNetIncome: 185000, otherMonthlyIncome: 12000, existingMonthlyObligations: 22000 },
    kycStatus: 'Verified', kycDetails: { verificationDate: '2026-05-20', verificationSource: 'CKYC', referenceNumber: 'KYC00010021', remarks: 'All documents matched NSDL/UIDAI records.' },
    documents: [
      { id: 'D001', type: 'PAN', reference: "https://example.com/incorporation.pdf", status: 'Verified', uploadedDate: '2026-05-12', verifiedDate: '2026-05-20', verifiedBy: 'amit.desai' },
      { id: 'D002', type: 'Aadhaar', reference: "https://example.com/incorporation.pdf", status: 'Verified', uploadedDate: '2026-05-12', verifiedDate: '2026-05-20', verifiedBy: 'amit.desai' },
      { id: 'D003', type: 'Address Proof', reference: "https://example.com/incorporation.pdf", status: 'Verified', uploadedDate: '2026-05-12', verifiedDate: '2026-05-20', verifiedBy: 'amit.desai' },
    ],
    activity: [
      { id: 'AC001', date: '2026-05-20', description: 'KYC verified', actor: 'amit.desai' },
      { id: 'AC002', date: '2026-05-12', description: 'Customer registered', actor: 'amit.desai' },
    ],
  },
  {
    id: 'C002', type: 'Individual', status: 'Active', source: 'Consumer App', consumerAppCustomerId: 'CA-100234',
    createdAt: '2026-07-19', createdBy: 'SYSTEM',
    name: 'Priya Nair', dob: '1992-11-02', gender: 'Female', pan: 'BBBPN5678L', aadhaar: 'XXXX-XXXX-7789',
    mobile: '9845123456', email: 'priya.nair@gmail.com',
    address: { type: 'Current', line1: '12th Cross, Koramangala 4th Block', city: 'Bangalore', district: 'Bangalore Urban', state: 'Karnataka', country: 'India', pincode: '560034' },
    employment: { type: 'Salaried', employerOrBusinessName: 'Infosys Ltd', designationOrBusinessType: 'Software Engineer', startDate: '2019-08-12' },
    financial: { monthlyNetIncome: 62000, otherMonthlyIncome: 0, existingMonthlyObligations: 8000 },
    kycStatus: 'In Review', kycDetails: { verificationSource: 'Manual', referenceNumber: 'KYC00010022', remarks: 'Income proof clear, PAN verified against NSDL. Awaiting bank statement review.' },
    documents: [
      { id: 'D004', type: 'PAN', reference: "https://example.com/incorporation.pdf", status: 'Verified', uploadedDate: '2026-07-19', verifiedDate: '2026-07-20', verifiedBy: 'meena.iyer' },
      { id: 'D005', type: 'Aadhaar', reference: "https://example.com/incorporation.pdf", status: 'Verified', uploadedDate: '2026-07-19', verifiedDate: '2026-07-20', verifiedBy: 'meena.iyer' },
      { id: 'D006', type: 'Bank Statement',reference: "https://example.com/incorporation.pdf", status: 'Pending', uploadedDate: '2026-07-19' },
    ],
    activity: [
      { id: 'AC003', date: '2026-07-20', description: 'Income proof (Form 16) uploaded — KYC moved to In Review', actor: 'meena.iyer' },
      { id: 'AC004', date: '2026-07-19', description: 'Customer registered', actor: 'Consumer App sync' },
    ],
  },
  {
    id: 'C003', type: 'Organisation', status: 'Active', source: 'Branch',
    createdAt: '2026-07-21', createdBy: 'SYSTEM',
    name: 'Suresh Textiles Pvt Ltd', dob: '2008-04-01', pan: 'CCCCT9012M', aadhaar: 'N/A',
    mobile: '9840556677', email: 'accounts@sureshtextiles.in',
    address: { type: 'Office', line1: 'Plot 14, Guindy Industrial Estate', city: 'Chennai', district: 'Chennai', state: 'Tamil Nadu', country: 'India', pincode: '600032' },
    employment: { type: 'Business', employerOrBusinessName: 'Suresh Textiles Pvt Ltd', designationOrBusinessType: 'Textile Manufacturing', startDate: '2008-04-01' },
    financial: { monthlyNetIncome: 950000, otherMonthlyIncome: 0, existingMonthlyObligations: 180000 },
    kycStatus: 'In Review', kycDetails: { verificationSource: 'Manual', referenceNumber: 'KYC00010023', remarks: 'GST and incorporation documents verified. Awaiting director KYC.' },
    documents: [
      { id: 'D007', type: 'PAN', reference: "https://example.com/incorporation.pdf", status: 'Verified', uploadedDate: '2026-07-21', verifiedDate: '2026-07-23', verifiedBy: 'pradeep.nair' },
      { id: 'D008', type: 'GST Certificate',reference: "https://example.com/incorporation.pdf", status: 'Verified', uploadedDate: '2026-07-21', verifiedDate: '2026-07-23', verifiedBy: 'pradeep.nair' },
      { id: 'D009', type: 'Director KYC', reference: "https://example.com/incorporation.pdf", status: 'Pending', uploadedDate: '2026-07-21',verifiedDate: '2026-07-23', verifiedBy: 'pradeep.nair' },
    ],
    activity: [
      { id: 'AC005', date: '2026-07-23', description: 'GST and incorporation documents verified', actor: 'pradeep.nair' },
      { id: 'AC006', date: '2026-07-21', description: 'Customer registered via Branch', actor: 'Branch staff' },
    ],
  },
  {
    id: 'C004', type: 'Individual', status: 'Active', source: 'Consumer App', consumerAppCustomerId: 'CA-100589',
    createdAt: '2026-08-08', createdBy: 'SYSTEM',
    name: 'Anita Desai', dob: '1990-07-22', gender: 'Female', pan: 'DDDPA3456N', aadhaar: 'XXXX-XXXX-3312',
    mobile: '9847012345', email: 'anita.desai@gmail.com',
    address: { type: 'Current', line1: 'MG Road, Ernakulam', city: 'Kochi', district: 'Ernakulam', state: 'Kerala', country: 'India', pincode: '682035' },
    employment: { type: 'Self-Employed', employerOrBusinessName: 'Desai Design Studio', designationOrBusinessType: 'Interior Designer', startDate: '2021-01-10' },
    financial: { monthlyNetIncome: 45000, otherMonthlyIncome: 5000, existingMonthlyObligations: 6000 },
    kycStatus: 'Pending', kycDetails: { remarks: 'Awaiting document upload.' },
    documents: [
      { id: 'D010', type: 'PAN', reference: 'DDDPA3456N', status: 'Pending', uploadedDate: '2026-08-08' },
    ],
    activity: [
      { id: 'AC007', date: '2026-08-08', description: 'Customer registered via Consumer App — awaiting KYC', actor: 'Consumer App sync' },
    ],
  },
  {
    id: 'C005', type: 'Individual', status: 'Active', source: 'Consumer App',
    createdAt: '2026-04-30', createdBy: 'sunita.rao',
    name: 'Vikram Patel', dob: '1980-01-18', gender: 'Male', pan: 'EEEPV7890P', aadhaar: 'XXXX-XXXX-8890',
    mobile: '9825098765', email: 'vikram.patel@gmail.com',
    address: { type: 'Permanent', line1: 'CG Road, Navrangpura', city: 'Ahmedabad', district: 'Ahmedabad', state: 'Gujarat', country: 'India', pincode: '380009' },
    employment: { type: 'Business', employerOrBusinessName: 'Patel Auto Components', designationOrBusinessType: 'Auto Ancillary Manufacturing', startDate: '2010-03-15' },
    financial: { monthlyNetIncome: 420000, otherMonthlyIncome: 30000, existingMonthlyObligations: 95000 },
    kycStatus: 'Verified', kycDetails: { verificationDate: '2026-05-05', verificationSource: 'CKYC', referenceNumber: 'KYC00010025', remarks: 'Verified via DSA-assisted onboarding.' },
    documents: [
      { id: 'D011', type: 'PAN', reference: "https://example.com/incorporation.pdf", status: 'Verified', uploadedDate: '2026-04-30', verifiedDate: '2026-05-05', verifiedBy: 'sunita.rao' },
      { id: 'D012', type: 'Aadhaar', reference: "https://example.com/incorporation.pdf", status: 'Verified', uploadedDate: '2026-04-30', verifiedDate: '2026-05-05', verifiedBy: 'sunita.rao' },
      { id: 'D013', type: 'Address Proof',reference: "https://example.com/incorporation.pdf", status: 'Verified', uploadedDate: '2026-04-30', verifiedDate: '2026-05-05', verifiedBy: 'sunita.rao' },
    ],
    activity: [
      { id: 'AC008', date: '2026-05-05', description: 'KYC verified', actor: 'sunita.rao' },
      { id: 'AC009', date: '2026-04-30', description: 'Customer registered by DSA partner', actor: 'sunita.rao' },
    ],
  },
  {
    id: 'C006', type: 'Individual', status: 'Active', source: 'Branch',
    createdAt: '2026-08-10', createdBy: 'SYSTEM',
    name: 'Manoj Kumar', dob: '1995-09-09', gender: 'Male', pan: 'FFFPK2345Q', aadhaar: 'XXXX-XXXX-1156',
    mobile: '9440123456', email: 'manoj.kumar@gmail.com',
    address: { type: 'Current', line1: 'Banjara Hills Road No. 12', city: 'Hyderabad', district: 'Hyderabad', state: 'Telangana', country: 'India', pincode: '500034' },
    employment: { type: 'Salaried', employerOrBusinessName: 'Wipro Technologies', designationOrBusinessType: 'Associate', startDate: '2022-02-01' },
    financial: { monthlyNetIncome: 38000, otherMonthlyIncome: 0, existingMonthlyObligations: 4000 },
    kycStatus: 'Pending', kycDetails: { remarks: 'Registered — no documents uploaded yet.' },
    documents: [
      { id: 'D010', type: 'PAN', reference: "https://example.com/incorporation.pdf", status: 'Pending', uploadedDate: '2026-08-08' },
    ],
    activity: [
      { id: 'AC010', date: '2026-08-10', description: 'Customer registered via Branch — awaiting KYC', actor: 'Branch staff' },
    ],
  },
  {
    id: 'C007', type: 'Individual', status: 'Active', source: 'Branch',
    createdAt: '2026-05-05', createdBy: 'ravi.shankar',
    name: 'Deepak Verma', dob: '1988-12-25', gender: 'Male', pan: 'GGGPV6789R', aadhaar: 'XXXX-XXXX-6634',
    mobile: '9811234567', email: 'deepak.verma@gmail.com',
    address: { type: 'Permanent', line1: 'Connaught Place, Block A', city: 'New Delhi', district: 'New Delhi', state: 'Delhi', country: 'India', pincode: '110001' },
    employment: { type: 'Salaried', employerOrBusinessName: 'HDFC Bank', designationOrBusinessType: 'Branch Operations Head', startDate: '2016-04-11' },
    financial: { monthlyNetIncome: 128000, otherMonthlyIncome: 8000, existingMonthlyObligations: 18000 },
    kycStatus: 'Verified', kycDetails: { verificationDate: '2026-05-12', verificationSource: 'CKYC', referenceNumber: 'KYC00010027' },
    documents: [
      { id: 'D014', type: 'PAN',reference: "https://example.com/incorporation.pdf", status: 'Verified', uploadedDate: '2026-05-05', verifiedDate: '2026-05-12', verifiedBy: 'ravi.shankar' },
      { id: 'D015', type: 'Aadhaar', reference: "https://example.com/incorporation.pdf", status: 'Verified', uploadedDate: '2026-05-05', verifiedDate: '2026-05-12', verifiedBy: 'ravi.shankar' },
      { id: 'D016', type: 'Address Proof',reference: "https://example.com/incorporation.pdf", status: 'Verified', uploadedDate: '2026-05-05', verifiedDate: '2026-05-12', verifiedBy: 'ravi.shankar' },
    ],
    activity: [
      { id: 'AC011', date: '2026-05-12', description: 'KYC verified', actor: 'ravi.shankar' },
      { id: 'AC012', date: '2026-05-05', description: 'Customer registered by employee', actor: 'ravi.shankar' },
    ],
  },
  {
    id: 'C008', type: 'Individual', status: 'Active', source: 'Branch', registeredBranch: 'Pune FC Road',
    createdAt: '2026-06-25', createdBy: 'meena.iyer',
    name: 'Kavitha Rajan', dob: '1993-06-30', gender: 'Female', pan: 'HHHPR0123S', aadhaar: 'XXXX-XXXX-9945',
    mobile: '9822345678', email: 'kavitha.rajan@gmail.com',
    address: { type: 'Current', line1: 'FC Road, Shivajinagar', city: 'Pune', district: 'Pune', state: 'Maharashtra', country: 'India', pincode: '411005' },
    employment: { type: 'Professional', employerOrBusinessName: 'Rajan & Associates', designationOrBusinessType: 'Chartered Accountant', startDate: '2018-09-01' },
    financial: { monthlyNetIncome: 42000, otherMonthlyIncome: 3000, existingMonthlyObligations: 5000 },
    kycStatus: 'In Review', kycDetails: { verificationSource: 'Manual', referenceNumber: 'KYC00010028', remarks: 'PAN and Aadhaar verified, address proof under review.' },
    documents: [
      { id: 'D017', type: 'PAN', reference: "https://example.com/incorporation.pdf", status: 'Verified', uploadedDate: '2026-06-25', verifiedDate: '2026-06-27', verifiedBy: 'meena.iyer' },
      { id: 'D018', type: 'Aadhaar', reference: "https://example.com/incorporation.pdf", status: 'Verified', uploadedDate: '2026-06-25', verifiedDate: '2026-06-27', verifiedBy: 'meena.iyer' },
      { id: 'D019', type: 'Address Proof',reference: "https://example.com/incorporation.pdf", status: 'Pending', uploadedDate: '2026-06-25' },
    ],
    activity: [
      { id: 'AC013', date: '2026-06-27', description: 'PAN and Aadhaar verified', actor: 'meena.iyer' },
      { id: 'AC014', date: '2026-06-25', description: 'Customer registered at branch', actor: 'meena.iyer' },
    ],
  },
  {
  id: "C009",
  type: "Organisation",
  status: "Active",
  source: "Branch",

  name: "ABC Technologies Private Limited",
  dob: "",
  pan: "AABCA1234F",
  aadhaar: "",

  mobile: "9876543210",
  email: "admin@abctech.com",

  address: {
    type: "Office",
    line1: "123 MG Road",
    line2: "Business Park",
    city: "Bengaluru",
    district: "Bengaluru Urban",
    state: "Karnataka",
    country: "India",
    pincode: "560001",
  },

  employment: {
    type: "Business",
    employerOrBusinessName: "ABC Technologies Private Limited",
    designationOrBusinessType: "Information Technology",
  },

  financial: {
    monthlyNetIncome: 500000,
    otherMonthlyIncome: 50000,
    existingMonthlyObligations: 100000,
  },

  kycStatus: "In Review",

  kycDetails: {
    verificationSource: "Branch",
    remarks: "Organisation KYC under review",
  },

    documents: [
      { id: 'D007', type: 'PAN', reference: "https://example.com/incorporation.pdf", status: 'Verified', uploadedDate: '2026-07-21', verifiedDate: '2026-07-23', verifiedBy: 'pradeep.nair' },
      { id: 'D008', type: 'GST Certificate', reference: "https://example.com/incorporation.pdf", status: 'Pending', uploadedDate: '2026-07-21', verifiedDate: '2026-07-23', verifiedBy: 'pradeep.nair' },
    ],

  entityDocuments: [
    {
      id: "ENT-DOC-001",
      type: "Certificate of Incorporation",
      reference: "https://example.com/incorporation.pdf",
      status: "Pending",
      uploadedDate: "2026-08-24",
    },
    {
      id: "ENT-DOC-002",
      type: "Company PAN",
      reference: "https://example.com/company-pan.pdf",
      status: "Verified",
      uploadedDate: "2026-08-24",
      verifiedDate: "2026-08-25",
      verifiedBy: "Admin User",
    },
    {
      id: "ENT-DOC-003",
      type: "MOA / AOA",
      reference: "https://example.com/moa-aoa.pdf",
      status: "Pending",
      uploadedDate: "2026-08-24",
    },
  ],

  signatories: [
    {
      id: "SIG-001",
      name: "Rajesh Kumar",
      designation: "Managing Director",
      pan: "ABCDE1234F",
      aadhaar: "XXXX-XXXX-1234",

      documents: [
        {
          id: "SIG1-DOC-001",
          type: "PAN",
          reference: "https://example.com/rajesh-pan.pdf",
          status: "Verified",
          uploadedDate: "2026-08-24",
          verifiedDate: "2026-08-25",
          verifiedBy: "Admin User",
        },
        {
          id: "SIG1-DOC-002",
          type: "Aadhaar",
          reference: "https://example.com/rajesh-aadhaar.pdf",
          status: "Pending",
          uploadedDate: "2026-08-24",
        },
        {
          id: "SIG1-DOC-003",
          type: "Address Proof",
          reference: "https://example.com/rajesh-address.pdf",
          status: "Pending",
          uploadedDate: "2026-08-24",
        },
      ],
    },

    {
      id: "SIG-002",
      name: "Priya Sharma",
      designation: "Director",
      pan: "PQRSX5678G",
      aadhaar: "XXXX-XXXX-5678",

      documents: [
        {
          id: "SIG2-DOC-001",
          type: "PAN",
          reference: "https://example.com/priya-pan.pdf",
          status: "Verified",
          uploadedDate: "2026-08-24",
          verifiedDate: "2026-08-25",
          verifiedBy: "Admin User",
        },
        {
          id: "SIG2-DOC-002",
          type: "Aadhaar",
          reference: "https://example.com/priya-aadhaar.pdf",
          status: "Verified",
          uploadedDate: "2026-08-24",
          verifiedDate: "2026-08-25",
          verifiedBy: "Admin User",
        },
        {
          id: "SIG2-DOC-003",
          type: "Address Proof",
          reference: "https://example.com/priya-address.pdf",
          status: "Pending",
          uploadedDate: "2026-08-24",
        },
      ],
    },
  ],

  activity: [
    {
      id: "ACT-001",
      date: "2026-08-24",
      description: "Organisation customer created",
      actor: "Branch User",
    },
  ],

  createdAt: "2026-08-24T10:00:00Z",
  createdBy: "USR-001",
}
]

/** No customer records are seeded into the application. */
export const CUSTOMERS1: Customer[] = []

// export const LOAN_PRODUCTS: LoanProduct[] = [
//   { id: 'LP001', name: 'HomeSure Prime', type: 'Home', minAmount: 500000, maxAmount: 50000000, minTenure: 12, maxTenure: 360, rateType: 'Floating', rate: 8.65, processingFee: 0.5, status: 'Active' },
//   { id: 'LP002', name: 'AutoDrive Loan', type: 'Auto', minAmount: 100000, maxAmount: 3000000, minTenure: 12, maxTenure: 84, rateType: 'Fixed', rate: 9.25, processingFee: 1.0, status: 'Active' },
//   { id: 'LP003', name: 'QuickCash Personal', type: 'Personal', minAmount: 50000, maxAmount: 2500000, minTenure: 6, maxTenure: 60, rateType: 'Fixed', rate: 12.50, processingFee: 2.0, status: 'Active' },
//   { id: 'LP004', name: 'BizGrow Term Loan', type: 'Business', minAmount: 1000000, maxAmount: 100000000, minTenure: 12, maxTenure: 120, rateType: 'Floating', rate: 10.75, processingFee: 1.5, status: 'Active' },
//   { id: 'LP005', name: 'HomeSure Classic', type: 'Home', minAmount: 300000, maxAmount: 20000000, minTenure: 12, maxTenure: 240, rateType: 'Fixed', rate: 9.10, processingFee: 0.75, status: 'Active' },
//   { id: 'LP006', name: 'MicroBiz Loan', type: 'Business', minAmount: 100000, maxAmount: 2000000, minTenure: 6, maxTenure: 60, rateType: 'Fixed', rate: 14.00, processingFee: 2.5, status: 'Inactive' },
// ]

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

// export const branchMockData: Branch[] = [ {
//     id: 1,
//     type: 'Head Office',
//     branchId: 'Bnk-0001',
//     bankName: 'Bank Name',
//     ifscCode: 'BANK00001',
//     location: 'Mumbai Main',
//     branchContact:'9876543218',
//     branchEmail:'branch@gmail.com',
//     managerName: 'Manager1',
//     managerEmail: 'manager1@gmail.com',
//     contactNumber: '9089097123',
//     status: 'Active',
//     operatingHours:'09:00 AM - 06:00 PM',              
//     dateOpened:'07-04-2003'
//   },
//   {
//     id: 2,
//     type: 'Sub Branch',
//     branchId: 'Bnk-0002',
//     bankName: 'Bank Name',
//     ifscCode: 'BANK00002',
//     location: 'Mangalore',
//     branchContact:'9876543218',
//     branchEmail:'branch@gmail.com',
//     managerName: 'Manager2',
//     managerEmail: 'manager2@gmail.com',
//     contactNumber: '9089097124',
//     status: 'Active',
//      operatingHours:'09:00 AM - 06:00 PM',              
//     dateOpened:'03-06-2009'
//   },
//   {
//     id: 3,
//     type: 'Sub Branch',
//     branchId: 'Bnk-0003',
//     bankName: 'Bank Name',
//     ifscCode: 'BANK00003',
//     location: 'Udupi',
//     branchContact:'9876543218',
//     branchEmail:'branch@gmail.com',
//     managerName: 'Manager3',
//     managerEmail: 'manager3@gmail.com',
//     contactNumber: '9089097125',
//     status: 'Active',
//          operatingHours:'09:00 AM - 06:00 PM',              
//     dateOpened:'03-06-2009'
//   },
//   {
//     id: 4,
//     type: 'Sub Branch',
//     branchId: 'Bnk-0004',
//     bankName: 'Bank Name',
//     ifscCode: 'BANK00004',
//     location: 'Bangalore',
//     branchContact:'9876543218',
//     branchEmail:'branch@gmail.com',
//     managerName: 'Manager4',
//     managerEmail: 'manager4@gmail.com',
//     contactNumber: '9089097126',
//     status: 'Inactive',
//     operatingHours:'09:00 AM - 06:00 PM',              
//     dateOpened:'03-06-2009'
//   }
// ]
