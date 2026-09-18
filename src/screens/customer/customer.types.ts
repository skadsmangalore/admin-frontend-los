// ═══════════════════════════════════════════════════════════════════════════════
// CUSTOMER TYPES — single source of truth for the Customer Management module.
// All other modules that need customer types should import from here directly,
// or via the top-level src/types.ts barrel re-export.
// ═══════════════════════════════════════════════════════════════════════════════

// ─── Primitive / enum types ───────────────────────────────────────────────────

/** Only Branch and Consumer App are valid customer sources in this LOS. */
export type CustomerSource = 'Branch' | 'Consumer App'

export type CustomerType = 'Individual' | 'Organisation'
export type CustomerActiveStatus = 'Active' | 'Inactive'

export type Gender = 'Male' | 'Female' | 'Other' | 'Prefer not to say'
export type MaritalStatus = 'Single' | 'Married' | 'Divorced' | 'Widowed' | 'Separated'
export type ResidentialStatus = 'Resident Indian' | 'NRI' | 'PIO' | 'Foreign National'
export type ResidenceType = 'Owned' | 'Rented' | 'Company Provided' | 'Family Owned' | 'Other'
export type AddressType = 'Permanent' | 'Current'

export type EmploymentType = 'Salaried' | 'Self-Employed' | 'Business' | 'Professional' | 'Pensioner' | 'Other'
export type OccupationType =
  | "Salaried Employee"
  | "Self-Employed"
  | "Professional"
  | "Government Employee"
  | "Farmer / Agriculturist"
  | "Homemaker"
  | "Student"
  | "Retired / Pensioner"
  | "Other"
export type IncomeSource = 'Salary' | 'Business Income' | 'Rental Income' | 'Investment Income' | 'Pension' | 'Agriculture' | 'Other'
export type Profession = "Doctor" | "Lawyer" | "Chartered Accountant" | "Architect" | "Consultant" | "Engineer" | "Other"
export type AgricultureType = "Crop Farming" | "Horticulture" | "Dairy" | "Poultry" | "Fisheries" | "Mixed Agriculture" | "Other"
export type LandOwnershipType = "Owned" | "Leased" | "Family Owned" | "Other"
export type LandAreaUnit = "Acres" | "Hectares"
export type PensionType = "Government Pension" | "Private Pension" | "Family Pension" | "Other"
export type KYCStatus = 'Pending' | 'In Review' | 'Verified' | 'Rejected' 
export type DocumentStatus = 'Verified' | 'Pending' | 'Missing' | 'Rejected'

export type OrgConstitution = 'Proprietorship' | 'Partnership' | 'LLP' | 'Private Limited' | 'Public Limited' | 'Trust' | 'Society' | 'HUF' | 'Government' | 'Other'

export type NomineeRelationship = 'Spouse' | 'Father' | 'Mother' | 'Son' | 'Daughter' | 'Brother' | 'Sister' | 'Other'
export type ESignStatus = 'Not Started' | 'Pending' | 'Signed'


// ─── Sub-interfaces ───────────────────────────────────────────────────────────

export interface CustomerAddress {
  type: AddressType
  line1: string
  line2?: string
  landmark?: string
  city: string
  district?: string
  state: string
  country: string
  pincode: string
  residenceType?: ResidenceType
  yearsAtAddress?: number
  ownershipType?: string
}
export interface OccupationDetails {
  practiceName?: string
  natureOfWork?: string
  profession?: Profession
  practiceOrgName?: string
  yearsInProfession?: number
  agricultureType?: AgricultureType
  landOwnershipType?: LandOwnershipType
  landArea?: number
  landAreaUnit?: LandAreaUnit
  yearsInAgriculture?: number
  institutionName?: string
  courseProgram?: string
  expectedGraduationYear?: string
  previousOccupation?: string
  previousEmployer?: string
  pensionType?: PensionType
  occupationDescription?: string
   selfEmployedStartDate?: string
}
export interface CustomerEmployment {
  type: EmploymentType
  employerOrBusinessName: string
  designationOrBusinessType?: string
  startDate?: string
  // Salaried-specific fields collected during customer creation
  employeeId?: string
  department?: string
  monthlySalaryGross?: number
  salaryAccountBank?: string
  existingEmployerLoans?: number
  retirementDate?: string
}

export interface CustomerFinancial {
  monthlyNetIncome: number
  monthlySalaryGross?: number  // NEW - for salaried employees
  otherMonthlyIncome: number
  existingMonthlyObligations?: number
  agriculturalIncome?: number
  rentalIncome?: number
}

export interface CustomerKYCDetails {
  kycStatus?: KYCStatus
  verificationDate?: string
  verificationSource?: string
  ckycNumber?: string
  referenceNumber?: string
  remarks?: string
}

export interface CustomerDocumentRecord {
  /** Backend DOCUMENT_ID. Server generated and stable for the document record. */
  id: string
  /** Backend CUSTOMER_ID. Usually implied by /api/customers/{customerId}/documents. */
  customerId?: string
  /** Backend DOC_TYPE. */
  type: string
  /** Backend ORIGINAL_FILE_NAME. */
  originalFileName?: string
  /** Backend CONTENT_TYPE. */
  contentType?: string
  /** Backend FILE_SIZE in bytes. */
  fileSize?: number
  /** Backend REFERENCE. Frontend uses the document row id as the upload reference. */
  reference?: string
  status: DocumentStatus
  /** Backend UPLOADED_AT. */
  uploadedDate?: string
  /** Backend UPLOADED_BY. */
  uploadedBy?: string
  /** Backend VERIFIED_AT. */
  verifiedDate?: string
  /** Backend VERIFIED_BY. */
  verifiedBy?: string
  /** Backend REMARKS. */
  remarks?: string
  /** Optional DMS/download/preview URL returned by the backend. */
  fileUrl?: string
}

export interface CustomerActivityEntry {
  id: string
  date: string
  description: string
  actor?: string
}

export interface CustomerAccountDetails {
  bankName?: string
  branchName: string
  branchId: string
  ifscCode: string
}

export interface NomineeDetails {
  name: string
  relationship: NomineeRelationship | ''
}

// Nature of a beneficial owner's control over the entity, per RBI's Master
// Direction on KYC — Direct shareholding, Indirect (e.g. through another
// entity), or exercised Through a Nominee.
export type NatureOfControl = 'Direct' | 'Indirect' | 'Through Nominee'

export interface BeneficialOwnerDetails {
  name: string
  panOrId?: string
  aadhaar?: string
  dob?: string
  gender?: Gender
  nationality?: string
  address?: string
  mobile?: string
  email?: string
  sharePercentage?: number
  controlPercentage?: number
  natureOfControl?: NatureOfControl
  /** Politically Exposed Person screening flag — required RBI/AML disclosure. */
  isPEP?: boolean
  cersaiRegistrationNo?: string
  kycStatus?: KYCStatus
  existingCustomerId?: string
}

export interface KeyPerson {
  personId: string
  existingCustomerId?: string
  name: string
  role: string
  designation?: string
  pan?: string
  aadhaar?: string
  dob?: string
  gender?: Gender
  nationality?: string
  address?: string
  mobile?: string
  email?: string
  /** Director Identification Number — required by MCA when role is Director. */
  din?: string
  ownershipPercentage?: number
  dateOfAppointment?: string
  kycStatus?: KYCStatus
}

export interface AuthorizedSignatory {
  personId: string
  existingCustomerId?: string
  name: string
  designation?: string
  pan?: string
  aadhaar?: string
  mobile?: string
  email?: string
  authorityType?: string
  signingAuthority?: string
  /** What this signatory may sign for — loan agreements, disbursements, etc. */
  scopeOfAuthority?: string
  /** Board resolution number + date authorising this signatory. */
  boardResolutionRef?: string
  effectiveDate?: string
  expiryDate?: string
  kycStatus?: KYCStatus
}

export interface OrganisationDetails {
  entityName?: string
  primaryContactName?: string
  primaryContactDesignation?: string
  tradeName?: string
  countryOfIncorporation?: string
  stateOfRegistration?: string
  constitution?: OrgConstitution
  mcaRegistrationNo?: string
  llpin?: string
  cin?: string
  tanNumber?: string
  udyamRegistrationNo?: string
  industryType?: string
  subIndustry?: string
  productsServices?: string
  businessDescription?: string
  yearsInBusiness?: number
  numberOfEmployees?: number
  operatingLocations?: string
  annualTurnover?: number
  annualRevenue?: number
  annualProfit?: number
  netWorth?: number
  existingDebt?: number
  gstin?: string
  beneficialOwners?: BeneficialOwnerDetails[]
  keyPersons?: KeyPerson[]
  authorizedSignatories?: AuthorizedSignatory[]
}

export interface LocationVerification {
  verified: boolean
  latitude?: number
  longitude?: number
  checkedAt?: string
  address?: {
    line1?: string
    line2?: string
    landmark?: string
    city?: string
    district?: string
    state?: string
    country?: string
    pincode?: string
  }
  note?: string
}

// ─── Customer master interface ────────────────────────────────────────────────

export interface Customer {
  // System / Identity
  id: string                        // IND-XXXX for individuals, ORG-XXXX for organisations
  memberId?: string
  membershipNumber?: string
  type: CustomerType
  status: CustomerActiveStatus
  statusReason?: string
  statusChangedDate?: string
  statusChangedBy?: string
  source: CustomerSource
  consumerAppCustomerId?: string
  registeredBranch?: string
  createdAt: string
  createdBy: string
  updatedAt?: string
  updatedBy?: string

  // Personal / Legal
  name: string                      // Full Name (Individual) or Legal Name (Organisation)
  firstName?: string                // NEW - Individual first name
  middleName?: string               // NEW - Individual middle name
  lastName?: string                 // NEW - Individual last name
  dob: string                       // Date of Birth / Date of Incorporation
  gender?: Gender
  maritalStatus?: MaritalStatus
  fatherSpouseName?: string
  nationality?: string
  residentialStatus?: ResidentialStatus
  numberOfDependents?: number
  pan: string
  aadhaar: string

  // Contact
  mobile: string
  alternateMobile?: string
  email: string

  // Address
  address: CustomerAddress
  currentAddress?: CustomerAddress
  permanentAddress?: CustomerAddress

  // Employment / Business
  employment: CustomerEmployment
  occupationType?: OccupationType
  occupationDetails?: OccupationDetails
  sourceOfIncome?: IncomeSource
  annualIncome?: number

  // Financial
  financial: CustomerFinancial

  // KYC
  kycStatus: KYCStatus
  kycDetails: CustomerKYCDetails

  // Documents & Activity
  documents: CustomerDocumentRecord[]
  activity: CustomerActivityEntry[]

  // Organisation-specific
  organisation?: OrganisationDetails

  // Branch / Nominee / Signature / Liveness
  accountDetails?: CustomerAccountDetails
  nominee?: NomineeDetails
  eSignStatus?: ESignStatus
  locationVerification?: LocationVerification
}
