import { useState } from 'react'
import { Check, AlertTriangle, ArrowRight, ArrowLeft, MapPin, Upload, PenTool, Plus, Trash2, LocateFixed } from 'lucide-react'
import { CUSTOMERS } from '../../data'
import type {
  Customer, CustomerType, CustomerSource, Gender, EmploymentType, AddressType,
  OccupationType, IncomeSource, OrgConstitution, OrgOperationType, BankAccountType, AccountHoldingType,
  NomineeRelationship, ESignStatus, CustomerAddress, BeneficialOwnerDetails,
} from '../../types'
import {
  CUSTOMER_SOURCES, GENDERS, EMPLOYMENT_TYPES, BRANCHES, STATES,
  OCCUPATION_TYPES, INCOME_SOURCES, ORG_CONSTITUTIONS, ORG_OPERATION_TYPES, INDUSTRY_TYPES,
  BANK_ACCOUNT_TYPES, ACCOUNT_HOLDING_TYPES, NOMINEE_RELATIONSHIPS,
  validatePAN, validateMobile, validateEmail, validatePincode, validateAadhaar, formatCurrency,
  validateMCARegistrationNo, validateIFSC, validateGSTIN,
} from './customerConstants'
import { createCustomer, ApiUnavailableError, type CreateCustomerPayload } from './api/customerApi'
import { useAppSelector, useAppDispatch } from '../../store/hooks'
import { customerAdded } from '../../store/customersSlice'

// Same wizard flow (steps, navigation, validation pattern, review) for both
// Individual and Organisation — only the field SET shown within each step
// differs, driven by `form.type`. This keeps one consistent UX while the
// underlying forms are effectively separate per the onboarding spec.
const STEP_LABELS = ['Basic Information', 'Contact & Address', 'Financial Details', 'Documents & Verification', 'Account & Nominee', 'Review']

const FIELD_LABEL_CLASS = "block text-[10px] font-mono mb-1.5"

/**
 * Hoisted to module scope (outside CustomerCreation) — this is the fix for
 * the "form loses focus after every character" bug. When a component like
 * this used to be defined INSIDE CustomerCreation's function body, React
 * saw a brand-new component type on every re-render (i.e. every keystroke,
 * since typing calls setForm → re-renders CustomerCreation → redefines
 * Field as a new function reference). A changed component type forces
 * React to unmount and remount the whole subtree, including the <input>
 * DOM node itself, which drops focus after each character. Defining Field
 * once, here, keeps its identity stable across renders so React just
 * updates props in place and focus is preserved while typing.
 */
function Field({ label, required, error, children }: { label: string; required?: boolean; error?: string; children: React.ReactNode }) {
  return (
    <div>
      <label className={FIELD_LABEL_CLASS} style={{ color: '#8c9bab' }}>
        {label}{required && <span style={{ color: '#f0455f' }}> *</span>}
      </label>
      {children}
      {error && <div className="text-[9px] font-mono mt-1" style={{ color: '#f0455f' }}>{error}</div>}
    </div>
  )
}

interface AddressState {
  line1: string
  line2: string
  city: string
  district: string
  state: string
  country: string
  pincode: string
}

const emptyAddress: AddressState = { line1: '', line2: '', city: '', district: '', state: STATES[0], country: 'India', pincode: '' }

interface BeneficialOwnerRow {
  name: string
  panOrId: string
  sharePercentage: string
}

interface FormState {
  type: CustomerType
  source: CustomerSource
  registeredBranch: string
  consumerAppCustomerId: string

  // ── Basic Information ──────────────────────────────────────────────
  name: string                          // Name as per Aadhaar (Individual) / Entity Name (Organisation)
  dob: string                           // Date of Birth (Individual) / Incorporation Date (Organisation)
  gender: Gender | ''
  pan: string
  aadhaar: string
  constitution: OrgConstitution | ''
  mcaRegistrationNo: string             // Organisation — 21-character MCA registration number

  // ── Contact & Address ───────────────────────────────────────────────
  mobile: string
  email: string
  currentAddress: AddressState
  permanentAddress: AddressState
  permanentSameAsCurrent: boolean

  // ── Financial Details ───────────────────────────────────────────────
  employmentType: EmploymentType
  employerOrBusinessName: string
  designationOrBusinessType: string
  employmentStartDate: string
  monthlyNetIncome: string
  otherMonthlyIncome: string
  existingMonthlyObligations: string
  occupationType: OccupationType | ''       // Individual
  sourceOfIncome: IncomeSource | ''         // Individual
  annualIncome: string                      // Individual
  industryType: string                      // Organisation
  annualTurnover: string                    // Organisation
  gstin: string                             // Organisation

  // ── Documents & Verification ─────────────────────────────────────────
  incomeProofFileName: string
  identityProofFileName: string
  addressProofFileName: string
  signatureFileName: string
  eSignStatus: ESignStatus
  locationVerified: boolean
  locationLat: number | null
  locationLng: number | null
  locationCheckedAt: string
  locationError: string
  locationChecking: boolean

  // ── Account & Nominee ─────────────────────────────────────────────────
  branchName: string
  branchIdCode: string
  ifscCode: string
  accountType: BankAccountType | ''
  operationType: OrgOperationType | ''      // Organisation — mode of operating the account
  holdingType: AccountHoldingType | ''      // Individual — Single / Joint
  nomineeName: string                       // Individual
  nomineeRelationship: NomineeRelationship | ''  // Individual
  beneficialOwners: BeneficialOwnerRow[]    // Organisation
}

const emptyBeneficialOwner: BeneficialOwnerRow = { name: '', panOrId: '', sharePercentage: '' }

const emptyForm: FormState = {
  type: 'Individual', source: 'Branch', registeredBranch: BRANCHES[0], consumerAppCustomerId: '',
  name: '', dob: '', gender: '', pan: '', aadhaar: '', constitution: '', mcaRegistrationNo: '',
  mobile: '', email: '',
  currentAddress: { ...emptyAddress }, permanentAddress: { ...emptyAddress }, permanentSameAsCurrent: true,
  employmentType: 'Salaried', employerOrBusinessName: '', designationOrBusinessType: '', employmentStartDate: '',
  monthlyNetIncome: '', otherMonthlyIncome: '', existingMonthlyObligations: '',
  occupationType: '', sourceOfIncome: '', annualIncome: '', industryType: '', annualTurnover: '', gstin: '',
  incomeProofFileName: '', identityProofFileName: '', addressProofFileName: '', signatureFileName: '',
  eSignStatus: 'Not Started',
  locationVerified: false, locationLat: null, locationLng: null, locationCheckedAt: '', locationError: '', locationChecking: false,
  branchName: BRANCHES[0], branchIdCode: '', ifscCode: '', accountType: '', operationType: '', holdingType: '',
  nomineeName: '', nomineeRelationship: '', beneficialOwners: [{ ...emptyBeneficialOwner }],
}

interface CustomerCreationProps {
  onCustomerCreated?: (customer: Customer) => void
  onViewCustomer?: (id: string) => void
  onCreateApplicationFor?: (customer: { id: string; name: string; pan: string; mobile: string; email: string }) => void
}

export default function CustomerCreation({ onCustomerCreated, onViewCustomer, onCreateApplicationFor }: CustomerCreationProps) {
  const dispatch = useAppDispatch()
  const customers = useAppSelector((s) => s.customers.items)
  const [step, setStep] = useState(1)
  const [form, setForm] = useState<FormState>(emptyForm)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [dupCustomer, setDupCustomer] = useState<Customer | null>(null)
  const [dupAcknowledged, setDupAcknowledged] = useState(false)
  const [createdCustomer, setCreatedCustomer] = useState<Customer | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState('')

  const isOrg = form.type === 'Organisation'
  const LAST_STEP = STEP_LABELS.length

  function set<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }))
    setErrors((prev) => ({ ...prev, [key]: '' }))
  }

  function setCurrentAddress(patch: Partial<AddressState>) {
    setForm((prev) => {
      const currentAddress = { ...prev.currentAddress, ...patch }
      return {
        ...prev,
        currentAddress,
        permanentAddress: prev.permanentSameAsCurrent ? { ...currentAddress } : prev.permanentAddress,
      }
    })
    setErrors((prev) => ({ ...prev, ...Object.fromEntries(Object.keys(patch).map((k) => [`current_${k}`, ''])) }))
  }

  function setPermanentAddress(patch: Partial<AddressState>) {
    setForm((prev) => ({ ...prev, permanentAddress: { ...prev.permanentAddress, ...patch } }))
    setErrors((prev) => ({ ...prev, ...Object.fromEntries(Object.keys(patch).map((k) => [`permanent_${k}`, ''])) }))
  }

  function togglePermanentSameAsCurrent(same: boolean) {
    setForm((prev) => ({ ...prev, permanentSameAsCurrent: same, permanentAddress: same ? { ...prev.currentAddress } : prev.permanentAddress }))
  }

  function updateBeneficialOwner(index: number, patch: Partial<BeneficialOwnerRow>) {
    setForm((prev) => ({
      ...prev,
      beneficialOwners: prev.beneficialOwners.map((row, i) => (i === index ? { ...row, ...patch } : row)),
    }))
  }

  function addBeneficialOwner() {
    setForm((prev) => ({ ...prev, beneficialOwners: [...prev.beneficialOwners, { ...emptyBeneficialOwner }] }))
  }

  function removeBeneficialOwner(index: number) {
    setForm((prev) => ({ ...prev, beneficialOwners: prev.beneficialOwners.filter((_, i) => i !== index) }))
  }

  // Ask for location access to determine whether the device/system is
  // "live" at the point of onboarding (a basic geolocation-based liveness
  // / presence check, done client-side via the browser's Geolocation API).
  function requestLocationAccess() {
    if (!('geolocation' in navigator)) {
      setForm((prev) => ({ ...prev, locationError: 'Location access is not supported on this device/browser.', locationVerified: false }))
      return
    }
    setForm((prev) => ({ ...prev, locationChecking: true, locationError: '' }))
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setForm((prev) => ({
          ...prev,
          locationChecking: false,
          locationVerified: true,
          locationLat: position.coords.latitude,
          locationLng: position.coords.longitude,
          locationCheckedAt: new Date().toISOString(),
          locationError: '',
        }))
      },
      (err) => {
        setForm((prev) => ({
          ...prev,
          locationChecking: false,
          locationVerified: false,
          locationError: err.message || 'Location access denied — unable to confirm the system is live.',
        }))
      },
      { enableHighAccuracy: true, timeout: 10000 },
    )
  }

  // ── Per-step validation (edge cases: required fields, format checks) ─────────
  function validateStep(n: number): boolean {
    const e: Record<string, string> = {}

    if (n === 1) {
      if (!form.name.trim()) e.name = isOrg ? 'Entity name is required' : 'Name as per Aadhaar is required'
      if (!form.dob) e.dob = isOrg ? 'Incorporation date is required' : 'Date of birth is required'
      else if (!isOrg && new Date(form.dob) > new Date(Date.now() - 18 * 365.25 * 86400000)) {
        e.dob = 'Customer must be at least 18 years old'
      }
      if (!form.pan.trim()) e.pan = 'PAN is required'
      else if (!validatePAN(form.pan)) e.pan = 'Invalid PAN format (e.g. ABCDE1234F)'
      if (!isOrg) {
        if (!form.aadhaar.trim()) e.aadhaar = 'Aadhaar is required'
        else if (!validateAadhaar(form.aadhaar)) e.aadhaar = 'Invalid Aadhaar reference format'
      }
      if (isOrg) {
        if (!form.constitution) e.constitution = 'Constitution is required'
        if (!form.mcaRegistrationNo.trim()) e.mcaRegistrationNo = 'MCA registration number is required'
        else if (!validateMCARegistrationNo(form.mcaRegistrationNo)) e.mcaRegistrationNo = 'MCA registration number must be exactly 21 characters'
      }
      if (form.source === 'Consumer App' && !form.consumerAppCustomerId.trim()) e.consumerAppCustomerId = 'Consumer App Customer ID is required for this source'
      if (form.source === 'Branch' && !form.registeredBranch) e.registeredBranch = 'Branch is required for this source'
    }

    if (n === 2) {
      if (!form.mobile.trim()) e.mobile = 'Mobile number is required'
      else if (!validateMobile(form.mobile)) e.mobile = 'Enter a valid 10-digit Indian mobile number'
      if (!form.email.trim()) e.email = 'Email is required'
      else if (!validateEmail(form.email)) e.email = 'Invalid email format'

      const cur = form.currentAddress
      if (!cur.line1.trim()) e.current_line1 = 'Current address line 1 is required'
      if (!cur.city.trim()) e.current_city = 'City is required'
      if (!cur.district.trim()) e.current_district = 'District is required'
      if (!cur.state.trim()) e.current_state = 'State is required'
      if (!cur.country.trim()) e.current_country = 'Country is required'
      if (!cur.pincode.trim()) e.current_pincode = 'PIN code is required'
      else if (!validatePincode(cur.pincode)) e.current_pincode = 'PIN code must be 6 digits'

      if (!form.permanentSameAsCurrent) {
        const perm = form.permanentAddress
        if (!perm.line1.trim()) e.permanent_line1 = 'Permanent address line 1 is required'
        if (!perm.city.trim()) e.permanent_city = 'City is required'
        if (!perm.district.trim()) e.permanent_district = 'District is required'
        if (!perm.state.trim()) e.permanent_state = 'State is required'
        if (!perm.country.trim()) e.permanent_country = 'Country is required'
        if (!perm.pincode.trim()) e.permanent_pincode = 'PIN code is required'
        else if (!validatePincode(perm.pincode)) e.permanent_pincode = 'PIN code must be 6 digits'
      }
    }

    if (n === 3) {
      if (!form.employerOrBusinessName.trim()) e.employerOrBusinessName = isOrg ? 'Business name is required' : 'Employer name is required'
      if (!form.monthlyNetIncome.trim()) e.monthlyNetIncome = 'Monthly net income is required'
      else if (isNaN(Number(form.monthlyNetIncome)) || Number(form.monthlyNetIncome) < 0) e.monthlyNetIncome = 'Enter a valid amount'
      if (form.otherMonthlyIncome && (isNaN(Number(form.otherMonthlyIncome)) || Number(form.otherMonthlyIncome) < 0)) e.otherMonthlyIncome = 'Enter a valid amount'
      if (form.existingMonthlyObligations && (isNaN(Number(form.existingMonthlyObligations)) || Number(form.existingMonthlyObligations) < 0)) e.existingMonthlyObligations = 'Enter a valid amount'

      if (!isOrg) {
        if (!form.occupationType) e.occupationType = 'Occupation type is required'
        if (!form.sourceOfIncome) e.sourceOfIncome = 'Source of income is required'
        if (!form.annualIncome.trim()) e.annualIncome = 'Annual income is required'
        else if (isNaN(Number(form.annualIncome)) || Number(form.annualIncome) < 0) e.annualIncome = 'Enter a valid amount'
      } else {
        if (!form.industryType) e.industryType = 'Industry type is required'
        if (!form.annualTurnover.trim()) e.annualTurnover = 'Annual turnover is required'
        else if (isNaN(Number(form.annualTurnover)) || Number(form.annualTurnover) < 0) e.annualTurnover = 'Enter a valid amount'
        if (form.gstin.trim() && !validateGSTIN(form.gstin)) e.gstin = 'Invalid GSTIN format'
      }
    }

    if (n === 4) {
      if (!form.identityProofFileName) e.identityProofFileName = 'Identity proof upload is required'
      if (!form.addressProofFileName) e.addressProofFileName = 'Address proof upload is required'
      if (!form.incomeProofFileName) e.incomeProofFileName = 'Income proof upload is required'
      if (!form.signatureFileName) e.signatureFileName = 'Signature / eSign is required'
    }

    if (n === 5) {
      if (!form.branchName.trim()) e.branchName = 'Branch name is required'
      if (!form.branchIdCode.trim()) e.branchIdCode = 'Branch ID is required'
      if (!form.ifscCode.trim()) e.ifscCode = 'IFSC code is required'
      else if (!validateIFSC(form.ifscCode)) e.ifscCode = 'Invalid IFSC format (e.g. HDFC0001234)'
      if (!form.accountType) e.accountType = 'Account type is required'
      if (!isOrg) {
        if (!form.holdingType) e.holdingType = 'Account holding type is required'
        if (!form.nomineeName.trim()) e.nomineeName = 'Nominee name is required'
        if (!form.nomineeRelationship) e.nomineeRelationship = 'Nominee relationship is required'
      } else {
        if (!form.operationType) e.operationType = 'Operation type is required'
        if (!form.beneficialOwners.some((b) => b.name.trim())) e.beneficialOwners = 'At least one beneficial owner is required'
      }
    }

    setErrors(e)
    return Object.keys(e).length === 0
  }

  function handleNext() {
    if (!validateStep(step)) return

    // Duplicate PAN check happens once, moving from step 1
    if (step === 1 && !dupAcknowledged) {
      const dup = customers.find((c) => c.pan.toUpperCase() === form.pan.toUpperCase())
      if (dup) {
        setDupCustomer(dup)
        return
      }
    }
    setDupCustomer(null)
    setStep((s) => Math.min(LAST_STEP, s + 1))
  }

  function handleBack() {
    setStep((s) => Math.max(1, s - 1))
  }

  function addressStateToCustomerAddress(a: AddressState, type: AddressType): CustomerAddress {
    return {
      type, line1: a.line1.trim(), line2: a.line2.trim() || undefined,
      city: a.city.trim(), district: a.district.trim() || undefined, state: a.state, country: a.country, pincode: a.pincode.trim(),
    }
  }

  async function handleSubmit() {
    if (!validateStep(1) || !validateStep(2) || !validateStep(3) || !validateStep(4) || !validateStep(5)) {
      // shouldn't happen if wizard was followed, but guards against edge case of direct submit
      return
    }

    setSubmitError('')

    const currentAddr = addressStateToCustomerAddress(form.currentAddress, 'Current')
    const permanentAddr = addressStateToCustomerAddress(
      form.permanentSameAsCurrent ? form.currentAddress : form.permanentAddress,
      'Permanent',
    )

    const beneficialOwners: BeneficialOwnerDetails[] = form.beneficialOwners
      .filter((b) => b.name.trim())
      .map((b) => ({ name: b.name.trim(), panOrId: b.panOrId.trim() || undefined, sharePercentage: b.sharePercentage ? Number(b.sharePercentage) : undefined }))

    // Payload the backend needs — everything except server-assigned fields
    // (id, createdAt, createdBy, kycStatus, documents, activity). See
    // POST /api/customers in api/CUSTOMER_API_CONTRACT.md.
    const payload: CreateCustomerPayload = {
      type: form.type,
      status: 'Active',
      source: form.source,
      consumerAppCustomerId: form.source === 'Consumer App' ? form.consumerAppCustomerId : undefined,
      registeredBranch: form.source === 'Branch' ? form.registeredBranch : undefined,
      name: form.name.trim(),
      dob: form.dob,
      gender: !isOrg && form.gender ? (form.gender as Gender) : undefined,
      pan: form.pan.toUpperCase(),
      aadhaar: isOrg ? 'N/A' : form.aadhaar.trim(),
      mobile: form.mobile.trim(),
      email: form.email.trim(),
      address: currentAddr,
      currentAddress: currentAddr,
      permanentAddress: permanentAddr,
      employment: {
        type: form.employmentType, employerOrBusinessName: form.employerOrBusinessName.trim(),
        designationOrBusinessType: form.designationOrBusinessType.trim() || undefined, startDate: form.employmentStartDate || undefined,
      },
      financial: {
        monthlyNetIncome: Number(form.monthlyNetIncome) || 0,
        otherMonthlyIncome: Number(form.otherMonthlyIncome) || 0,
        existingMonthlyObligations: Number(form.existingMonthlyObligations) || 0,
      },
      occupationType: !isOrg && form.occupationType ? (form.occupationType as OccupationType) : undefined,
      sourceOfIncome: !isOrg && form.sourceOfIncome ? (form.sourceOfIncome as IncomeSource) : undefined,
      annualIncome: !isOrg && form.annualIncome ? Number(form.annualIncome) : undefined,
      organisation: isOrg ? {
        entityName: form.name.trim(),
        operationType: form.operationType ? (form.operationType as OrgOperationType) : undefined,
        constitution: form.constitution ? (form.constitution as OrgConstitution) : undefined,
        mcaRegistrationNo: form.mcaRegistrationNo.trim(),
        industryType: form.industryType || undefined,
        annualTurnover: form.annualTurnover ? Number(form.annualTurnover) : undefined,
        gstin: form.gstin.trim() || undefined,
        beneficialOwners,
      } : undefined,
      accountDetails: {
        branchName: form.branchName.trim(),
        branchId: form.branchIdCode.trim(),
        ifscCode: form.ifscCode.toUpperCase().trim(),
        accountType: form.accountType as BankAccountType,
        holdingType: isOrg ? 'Single' : (form.holdingType as AccountHoldingType),
      },
      nominee: !isOrg ? { name: form.nomineeName.trim(), relationship: form.nomineeRelationship as NomineeRelationship } : undefined,
      eSignStatus: form.signatureFileName ? 'Signed' : 'Not Started',
      locationVerification: {
        verified: form.locationVerified,
        latitude: form.locationLat ?? undefined,
        longitude: form.locationLng ?? undefined,
        checkedAt: form.locationCheckedAt || undefined,
        note: form.locationVerified ? 'System verified live via device location at onboarding.' : (form.locationError || 'Location not verified.'),
      },
      kycDetails: { remarks: 'Newly registered — awaiting document upload.' },
    }

    setSubmitting(true)
    try {
      // Try the real backend first.
      const created = await createCustomer(payload)
      CUSTOMERS.push(created) // keep the shared data.ts array in sync — KYC.tsx and other modules read it directly
      dispatch(customerAdded(created))
      setCreatedCustomer(created)
      onCustomerCreated?.(created)
    } catch (err) {
      if (!(err instanceof ApiUnavailableError)) {
        // Real backend validation/duplicate-PAN error (e.g. 409) — surface it, don't fall back silently.
        setSubmitError(err instanceof Error ? err.message : 'Could not create the customer.')
        return
      }
      // No backend configured yet — build the record locally exactly as before.
      const id = `C${String(CUSTOMERS.length + 1).padStart(3, '0')}`
      const now = new Date().toISOString().slice(0, 10)
      const documents = [
        { id: `DOC-${id}-1`, type: 'Identity Proof', status: 'Pending' as const, uploadedDate: now, remarks: form.identityProofFileName },
        { id: `DOC-${id}-2`, type: 'Address Proof', status: 'Pending' as const, uploadedDate: now, remarks: form.addressProofFileName },
        { id: `DOC-${id}-3`, type: 'Income Proof', status: 'Pending' as const, uploadedDate: now, remarks: form.incomeProofFileName },
      ]
      const newCustomer: Customer = {
        ...payload,
        id,
        createdAt: now,
        createdBy: 'CURRENT_USER',
        kycStatus: 'Pending',
        documents,
        activity: [{ id: `AC-${id}-1`, date: now, description: `Customer registered via ${form.source}`, actor: 'CURRENT_USER' }],
      }
      CUSTOMERS.push(newCustomer)
      dispatch(customerAdded(newCustomer))
      setCreatedCustomer(newCustomer)
      onCustomerCreated?.(newCustomer)
    } finally {
      setSubmitting(false)
    }
  }

  function handleStartOver() {
    setForm(emptyForm)
    setErrors({})
    setDupCustomer(null)
    setDupAcknowledged(false)
    setCreatedCustomer(null)
    setStep(1)
  }

  const INPUT = "w-full px-3 py-2 rounded text-[11px] font-mono outline-none bg-[#121620] border border-[#1a2030] text-[#c8d8e8]"

  // ── SUCCESS STATE ──────────────────────────────────────────────────────────────
  if (createdCustomer) {
    return (
      <div className="flex items-center justify-center h-full p-6">
        <div className="w-full max-w-md rounded-lg p-8 text-center" style={{ background: '#0d1017', border: '1px solid #1a2333' }}>
          <div className="w-14 h-14 rounded-full flex items-center justify-center mx-auto mb-4" style={{ background: '#22c55e18' }}>
            <Check size={28} color="#22c55e" />
          </div>
          <h2 className="text-sm font-semibold mb-1" style={{ color: '#c8d8e8' }}>Customer Created Successfully</h2>
          <p className="text-[10px] font-mono mb-1" style={{ color: '#698199' }}>Customer ID</p>
          <p className="text-lg font-mono font-bold mb-6" style={{ color: '#5ba3ff' }}>{createdCustomer.id}</p>
          <div className="flex gap-2">
            <button
              onClick={() => onViewCustomer?.(createdCustomer.id)}
              className="flex-1 py-2 text-[11px] font-mono rounded"
              style={{ background: '#1a2030', color: '#c8d8e8', border: '1px solid #1a2030' }}
            >
              View Customer
            </button>
            <button
              onClick={() => onCreateApplicationFor?.({ id: createdCustomer.id, name: createdCustomer.name, pan: createdCustomer.pan, mobile: createdCustomer.mobile, email: createdCustomer.email })}
              className="flex-1 py-2 text-[11px] font-mono rounded font-bold"
              style={{ background: '#5ba3ff', color: '#000' }}
            >
              Create Loan Application
            </button>
          </div>
          <button onClick={handleStartOver} className="mt-4 text-[10px] font-mono" style={{ color: '#698199' }}>
            + Register another customer
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-col h-full">
      {/* Stepper header */}
      <div className="px-6 py-4" style={{ borderBottom: '1px solid #1a2030' }}>
        <div className="flex items-center gap-2 mb-1">
          {STEP_LABELS.map((label, i) => {
            const n = i + 1
            const isDone = n < step
            const isActive = n === step
            return (
              <div key={label} className="flex items-center gap-2 flex-1">
                <div className="flex items-center gap-2 flex-1">
                  <div
                    className="w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-mono font-bold shrink-0"
                    style={{
                      background: isDone ? '#22c55e' : isActive ? '#5ba3ff' : '#1a2030',
                      color: isDone || isActive ? '#000' : '#3a5060',
                    }}
                  >
                    {isDone ? <Check size={12} /> : n}
                  </div>
                  <span className="text-[10px] font-mono hidden md:block" style={{ color: isActive ? '#c8d8e8' : '#3a5060' }}>{label}</span>
                  {n < LAST_STEP && <div className="flex-1 h-px" style={{ background: isDone ? '#22c55e' : '#1a2030' }} />}
                </div>
              </div>
            )
          })}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-6 py-5">
        <div className="max-w-2xl mx-auto">

          {/* Duplicate PAN warning */}
          {dupCustomer && (
            <div className="mb-5 p-4 rounded" style={{ background: '#f5a62318', border: '1px solid #f5a62344' }}>
              <div className="flex gap-2 mb-2">
                <AlertTriangle size={16} color="#f5a623" className="shrink-0 mt-0.5" />
                <div>
                  <p className="text-[11px] font-mono font-medium" style={{ color: '#f5a623' }}>
                    A customer with this PAN already exists
                  </p>
                  <p className="text-[10px] font-mono mt-1" style={{ color: '#8c9bab' }}>
                    {dupCustomer.name} ({dupCustomer.id}) — registered {dupCustomer.createdAt}
                  </p>
                </div>
              </div>
              <div className="flex gap-2 mt-3">
                <button
                  onClick={() => onViewCustomer?.(dupCustomer.id)}
                  className="px-3 py-1.5 text-[10px] font-mono rounded"
                  style={{ background: '#1a2030', color: '#c8d8e8' }}
                >
                  View Existing Customer
                </button>
                <button
                  onClick={() => { setDupAcknowledged(true); setDupCustomer(null); setStep(2) }}
                  className="px-3 py-1.5 text-[10px] font-mono rounded"
                  style={{ background: '#f5a623', color: '#000' }}
                >
                  Continue Anyway
                </button>
              </div>
            </div>
          )}

          {/* ── STEP 1: Basic Information ── */}
          {step === 1 && !dupCustomer && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <Field label="Customer Type" required>
                  <div className="flex gap-2">
                    {(['Individual', 'Organisation'] as CustomerType[]).map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => set('type', t)}
                        className="flex-1 py-2 text-[11px] font-mono rounded"
                        style={{ background: form.type === t ? '#5ba3ff22' : '#121620', color: form.type === t ? '#5ba3ff' : '#8c9bab', border: `1px solid ${form.type === t ? '#5ba3ff44' : '#1a2030'}` }}
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                </Field>
                <Field label="Customer Source" required>
                  <select className={INPUT} value={form.source} onChange={(e) => set('source', e.target.value as CustomerSource)}>
                    {CUSTOMER_SOURCES.map((s) => <option key={s}>{s}</option>)}
                  </select>
                </Field>
              </div>

              {form.source === 'Branch' && (
                <Field label="Branch" required error={errors.registeredBranch}>
                  <select className={INPUT} value={form.registeredBranch} onChange={(e) => set('registeredBranch', e.target.value)}>
                    {BRANCHES.map((b) => <option key={b}>{b}</option>)}
                  </select>
                </Field>
              )}
              {form.source === 'Consumer App' && (
                <Field label="Consumer App Customer ID" required error={errors.consumerAppCustomerId}>
                  <input className={INPUT} placeholder="e.g. CA-100234" value={form.consumerAppCustomerId} onChange={(e) => set('consumerAppCustomerId', e.target.value)} />
                </Field>
              )}

              <Field label={isOrg ? 'Entity Name' : 'Name as per Aadhaar'} required error={errors.name}>
                <input className={INPUT} placeholder={isOrg ? 'Registered entity name' : 'Exactly as it appears on Aadhaar'} value={form.name} onChange={(e) => set('name', e.target.value)} />
              </Field>

              <div className="grid grid-cols-2 gap-4">
                <Field label={isOrg ? 'Incorporation Date' : 'Date of Birth'} required error={errors.dob}>
                  <input type="date" className={INPUT} value={form.dob} onChange={(e) => set('dob', e.target.value)} />
                </Field>
                {!isOrg && (
                  <Field label="Gender" required>
                    <select className={INPUT} value={form.gender} onChange={(e) => set('gender', e.target.value as Gender)}>
                      <option value="">Select</option>
                      {GENDERS.map((g) => <option key={g}>{g}</option>)}
                    </select>
                  </Field>
                )}
                {isOrg && (
                  <Field label="Constitution" required error={errors.constitution}>
                    <select className={INPUT} value={form.constitution} onChange={(e) => set('constitution', e.target.value as OrgConstitution)}>
                      <option value="">Select</option>
                      {ORG_CONSTITUTIONS.map((c) => <option key={c}>{c}</option>)}
                    </select>
                  </Field>
                )}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <Field label={isOrg ? 'Entity PAN' : 'PAN'} required error={errors.pan}>
                  <input className={INPUT} style={{ textTransform: 'uppercase' }} maxLength={10} placeholder="ABCDE1234F" value={form.pan} onChange={(e) => set('pan', e.target.value.toUpperCase())} />
                </Field>
                {!isOrg ? (
                  <Field label="Aadhaar" required error={errors.aadhaar}>
                    <input className={INPUT} placeholder="XXXX-XXXX-1234" value={form.aadhaar} onChange={(e) => set('aadhaar', e.target.value)} />
                  </Field>
                ) : (
                  <Field label="MCA Registration No." required error={errors.mcaRegistrationNo}>
                    <input className={INPUT} maxLength={21} placeholder="21-character registration number" value={form.mcaRegistrationNo} onChange={(e) => set('mcaRegistrationNo', e.target.value)} />
                  </Field>
                )}
              </div>
            </div>
          )}

          {/* ── STEP 2: Contact & Address ── */}
          {step === 2 && (
            <div className="space-y-4">
              <div className="text-[9px] font-mono uppercase tracking-wider" style={{ color: '#3a5060' }}>Contact Information</div>
              <div className="grid grid-cols-2 gap-4">
                <Field label="Mobile Number" required error={errors.mobile}>
                  <input className={INPUT} placeholder="10-digit mobile" maxLength={10} value={form.mobile} onChange={(e) => set('mobile', e.target.value.replace(/\D/g, ''))} />
                </Field>
                <Field label="Email" required error={errors.email}>
                  <input type="email" className={INPUT} placeholder="customer@email.com" value={form.email} onChange={(e) => set('email', e.target.value)} />
                </Field>
              </div>

              <div className="text-[9px] font-mono uppercase tracking-wider pt-2" style={{ color: '#3a5060' }}>
                {isOrg ? 'Company Current Address' : 'Current Address'}
              </div>
              <Field label="Address Line 1" required error={errors.current_line1}>
                <input className={INPUT} value={form.currentAddress.line1} onChange={(e) => setCurrentAddress({ line1: e.target.value })} />
              </Field>
              <Field label="Address Line 2">
                <input className={INPUT} value={form.currentAddress.line2} onChange={(e) => setCurrentAddress({ line2: e.target.value })} />
              </Field>
              <div className="grid grid-cols-2 gap-4">
                <Field label="City" required error={errors.current_city}>
                  <input className={INPUT} value={form.currentAddress.city} onChange={(e) => setCurrentAddress({ city: e.target.value })} />
                </Field>
                <Field label="District" required error={errors.current_district}>
                  <input className={INPUT} value={form.currentAddress.district} onChange={(e) => setCurrentAddress({ district: e.target.value })} />
                </Field>
              </div>
              <div className="grid grid-cols-3 gap-4">
                <Field label="State" required error={errors.current_state}>
                  <select className={INPUT} value={form.currentAddress.state} onChange={(e) => setCurrentAddress({ state: e.target.value })}>
                    {STATES.map((s) => <option key={s}>{s}</option>)}
                  </select>
                </Field>
                <Field label="Country" required error={errors.current_country}>
                  <input className={INPUT} value={form.currentAddress.country} onChange={(e) => setCurrentAddress({ country: e.target.value })} />
                </Field>
                <Field label="PIN Code" required error={errors.current_pincode}>
                  <input className={INPUT} maxLength={6} value={form.currentAddress.pincode} onChange={(e) => setCurrentAddress({ pincode: e.target.value.replace(/\D/g, '') })} />
                </Field>
              </div>

              <div className="flex items-center justify-between pt-2">
                <div className="text-[9px] font-mono uppercase tracking-wider" style={{ color: '#3a5060' }}>
                  {isOrg ? 'Company Permanent Address' : 'Permanent Address'}
                </div>
                <label className="flex items-center gap-1.5 text-[10px] font-mono" style={{ color: '#8c9bab' }}>
                  <input type="checkbox" checked={form.permanentSameAsCurrent} onChange={(e) => togglePermanentSameAsCurrent(e.target.checked)} />
                  Same as current address
                </label>
              </div>
              {!form.permanentSameAsCurrent && (
                <>
                  <Field label="Address Line 1" required error={errors.permanent_line1}>
                    <input className={INPUT} value={form.permanentAddress.line1} onChange={(e) => setPermanentAddress({ line1: e.target.value })} />
                  </Field>
                  <Field label="Address Line 2">
                    <input className={INPUT} value={form.permanentAddress.line2} onChange={(e) => setPermanentAddress({ line2: e.target.value })} />
                  </Field>
                  <div className="grid grid-cols-2 gap-4">
                    <Field label="City" required error={errors.permanent_city}>
                      <input className={INPUT} value={form.permanentAddress.city} onChange={(e) => setPermanentAddress({ city: e.target.value })} />
                    </Field>
                    <Field label="District" required error={errors.permanent_district}>
                      <input className={INPUT} value={form.permanentAddress.district} onChange={(e) => setPermanentAddress({ district: e.target.value })} />
                    </Field>
                  </div>
                  <div className="grid grid-cols-3 gap-4">
                    <Field label="State" required error={errors.permanent_state}>
                      <select className={INPUT} value={form.permanentAddress.state} onChange={(e) => setPermanentAddress({ state: e.target.value })}>
                        {STATES.map((s) => <option key={s}>{s}</option>)}
                      </select>
                    </Field>
                    <Field label="Country" required error={errors.permanent_country}>
                      <input className={INPUT} value={form.permanentAddress.country} onChange={(e) => setPermanentAddress({ country: e.target.value })} />
                    </Field>
                    <Field label="PIN Code" required error={errors.permanent_pincode}>
                      <input className={INPUT} maxLength={6} value={form.permanentAddress.pincode} onChange={(e) => setPermanentAddress({ pincode: e.target.value.replace(/\D/g, '') })} />
                    </Field>
                  </div>
                </>
              )}
            </div>
          )}

          {/* ── STEP 3: Financial Details ── */}
          {step === 3 && (
            <div className="space-y-4">
              <div className="text-[9px] font-mono uppercase tracking-wider" style={{ color: '#3a5060' }}>
                {isOrg ? 'Business Profile' : 'Employment Profile'}
              </div>
              <Field label="Employment Type" required>
                <select className={INPUT} value={form.employmentType} onChange={(e) => set('employmentType', e.target.value as EmploymentType)}>
                  {EMPLOYMENT_TYPES.map((t) => <option key={t}>{t}</option>)}
                </select>
              </Field>
              <Field label={isOrg ? 'Business Name' : 'Employer / Business Name'} required error={errors.employerOrBusinessName}>
                <input className={INPUT} value={form.employerOrBusinessName} onChange={(e) => set('employerOrBusinessName', e.target.value)} />
              </Field>
              <div className="grid grid-cols-2 gap-4">
                <Field label="Designation / Business Type">
                  <input className={INPUT} value={form.designationOrBusinessType} onChange={(e) => set('designationOrBusinessType', e.target.value)} />
                </Field>
                <Field label="Employment / Business Start Date">
                  <input type="date" className={INPUT} value={form.employmentStartDate} onChange={(e) => set('employmentStartDate', e.target.value)} />
                </Field>
              </div>

              {!isOrg ? (
                <>
                  <div className="text-[9px] font-mono uppercase tracking-wider pt-2" style={{ color: '#3a5060' }}>Occupation & Income</div>
                  <div className="grid grid-cols-2 gap-4">
                    <Field label="Occupation Type" required error={errors.occupationType}>
                      <select className={INPUT} value={form.occupationType} onChange={(e) => set('occupationType', e.target.value as OccupationType)}>
                        <option value="">Select</option>
                        {OCCUPATION_TYPES.map((o) => <option key={o}>{o}</option>)}
                      </select>
                    </Field>
                    <Field label="Source of Income" required error={errors.sourceOfIncome}>
                      <select className={INPUT} value={form.sourceOfIncome} onChange={(e) => set('sourceOfIncome', e.target.value as IncomeSource)}>
                        <option value="">Select</option>
                        {INCOME_SOURCES.map((s) => <option key={s}>{s}</option>)}
                      </select>
                    </Field>
                  </div>
                  <Field label="Annual Income (₹)" required error={errors.annualIncome}>
                    <input type="number" className={INPUT} value={form.annualIncome} onChange={(e) => set('annualIncome', e.target.value)} />
                  </Field>
                </>
              ) : (
                <>
                  <div className="text-[9px] font-mono uppercase tracking-wider pt-2" style={{ color: '#3a5060' }}>Industry & Turnover</div>
                  <div className="grid grid-cols-2 gap-4">
                    <Field label="Industry Type" required error={errors.industryType}>
                      <select className={INPUT} value={form.industryType} onChange={(e) => set('industryType', e.target.value)}>
                        <option value="">Select</option>
                        {INDUSTRY_TYPES.map((i) => <option key={i}>{i}</option>)}
                      </select>
                    </Field>
                    <Field label="Annual Turnover (₹)" required error={errors.annualTurnover}>
                      <input type="number" className={INPUT} value={form.annualTurnover} onChange={(e) => set('annualTurnover', e.target.value)} />
                    </Field>
                  </div>
                  <Field label="GSTIN" error={errors.gstin}>
                    <input className={INPUT} style={{ textTransform: 'uppercase' }} maxLength={15} placeholder="15-character GSTIN (optional)" value={form.gstin} onChange={(e) => set('gstin', e.target.value.toUpperCase())} />
                  </Field>
                </>
              )}

              <div className="text-[9px] font-mono uppercase tracking-wider pt-2" style={{ color: '#3a5060' }}>Financial Profile</div>
              <Field label="Monthly Net Income (₹)" required error={errors.monthlyNetIncome}>
                <input type="number" className={INPUT} value={form.monthlyNetIncome} onChange={(e) => set('monthlyNetIncome', e.target.value)} />
              </Field>
              <div className="grid grid-cols-2 gap-4">
                <Field label="Other Monthly Income (₹)" error={errors.otherMonthlyIncome}>
                  <input type="number" className={INPUT} value={form.otherMonthlyIncome} onChange={(e) => set('otherMonthlyIncome', e.target.value)} />
                </Field>
                <Field label="Existing Monthly Obligations (₹)" error={errors.existingMonthlyObligations}>
                  <input type="number" className={INPUT} value={form.existingMonthlyObligations} onChange={(e) => set('existingMonthlyObligations', e.target.value)} />
                </Field>
              </div>
            </div>
          )}

          {/* ── STEP 4: Documents, Signature & Location Verification ── */}
          {step === 4 && (
            <div className="space-y-4">
              <div className="text-[9px] font-mono uppercase tracking-wider" style={{ color: '#3a5060' }}>Document Uploads</div>

              {([
                ['identityProofFileName', 'Identity Proof Upload'],
                ['addressProofFileName', 'Address Proof Upload'],
                ['incomeProofFileName', 'Income Proof Upload'],
              ] as const).map(([key, label]) => (
                <Field key={key} label={label} required error={errors[key]}>
                  <label className="flex items-center gap-2 px-3 py-2 rounded text-[11px] font-mono cursor-pointer" style={{ background: '#121620', border: '1px solid #1a2030', color: form[key] ? '#c8d8e8' : '#698199' }}>
                    <Upload size={13} />
                    {form[key] || 'Choose file to upload…'}
                    <input
                      type="file"
                      className="hidden"
                      onChange={(e) => set(key, e.target.files?.[0]?.name ?? '')}
                    />
                  </label>
                </Field>
              ))}

              <div className="text-[9px] font-mono uppercase tracking-wider pt-2" style={{ color: '#3a5060' }}>Signature / eSign</div>
              <Field label="Signature or eSign" required error={errors.signatureFileName}>
                <div className="flex gap-2">
                  <label className="flex-1 flex items-center gap-2 px-3 py-2 rounded text-[11px] font-mono cursor-pointer" style={{ background: '#121620', border: '1px solid #1a2030', color: form.signatureFileName ? '#c8d8e8' : '#698199' }}>
                    <Upload size={13} />
                    {form.signatureFileName || 'Upload signature image…'}
                    <input type="file" className="hidden" onChange={(e) => { set('signatureFileName', e.target.files?.[0]?.name ?? ''); set('eSignStatus', e.target.files?.[0] ? 'Signed' : 'Not Started') }} />
                  </label>
                  <button
                    type="button"
                    onClick={() => { set('signatureFileName', 'eSign-request.pdf'); set('eSignStatus', 'Pending') }}
                    className="flex items-center gap-1.5 px-3 py-2 text-[10px] font-mono rounded"
                    style={{ background: '#1a2030', color: '#5ba3ff' }}
                  >
                    <PenTool size={12} /> Request eSign
                  </button>
                </div>
                {form.eSignStatus !== 'Not Started' && (
                  <p className="text-[9px] font-mono mt-1" style={{ color: form.eSignStatus === 'Signed' ? '#22c55e' : '#f5a623' }}>eSign status: {form.eSignStatus}</p>
                )}
              </Field>

              <div className="text-[9px] font-mono uppercase tracking-wider pt-2" style={{ color: '#3a5060' }}>Location Verification</div>
              <div className="rounded p-4" style={{ background: '#0d1017', border: '1px solid #1a2333' }}>
                <p className="text-[10px] font-mono mb-3" style={{ color: '#8c9bab' }}>
                  Grant location access so the system can confirm this onboarding is happening live (device present at a real location), not from a stored or spoofed location.
                </p>
                <button
                  type="button"
                  onClick={requestLocationAccess}
                  disabled={form.locationChecking}
                  className="flex items-center gap-1.5 px-3 py-2 text-[10px] font-mono rounded font-bold"
                  style={{ background: '#5ba3ff', color: '#000', opacity: form.locationChecking ? 0.6 : 1 }}
                >
                  <LocateFixed size={12} /> {form.locationChecking ? 'Checking location…' : 'Verify System Is Live (Allow Location Access)'}
                </button>
                {form.locationVerified && (
                  <p className="text-[10px] font-mono mt-2 flex items-center gap-1.5" style={{ color: '#22c55e' }}>
                    <MapPin size={12} /> Location confirmed — system is live ({form.locationLat?.toFixed(4)}, {form.locationLng?.toFixed(4)})
                  </p>
                )}
                {form.locationError && (
                  <p className="text-[10px] font-mono mt-2" style={{ color: '#f0455f' }}>{form.locationError}</p>
                )}
              </div>
            </div>
          )}

          {/* ── STEP 5: Account & Nominee / Beneficial Owner ── */}
          {step === 5 && (
            <div className="space-y-4">
              <div className="text-[9px] font-mono uppercase tracking-wider" style={{ color: '#3a5060' }}>Account Details</div>
              <div className="grid grid-cols-2 gap-4">
                <Field label="Branch Name" required error={errors.branchName}>
                  <select className={INPUT} value={form.branchName} onChange={(e) => set('branchName', e.target.value)}>
                    {BRANCHES.map((b) => <option key={b}>{b}</option>)}
                  </select>
                </Field>
                <Field label="Branch ID" required error={errors.branchIdCode}>
                  <input className={INPUT} placeholder="e.g. BR-0042" value={form.branchIdCode} onChange={(e) => set('branchIdCode', e.target.value)} />
                </Field>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <Field label="IFSC Code" required error={errors.ifscCode}>
                  <input className={INPUT} style={{ textTransform: 'uppercase' }} maxLength={11} placeholder="HDFC0001234" value={form.ifscCode} onChange={(e) => set('ifscCode', e.target.value.toUpperCase())} />
                </Field>
                <Field label="Account Type" required error={errors.accountType}>
                  <select className={INPUT} value={form.accountType} onChange={(e) => set('accountType', e.target.value as BankAccountType)}>
                    <option value="">Select</option>
                    {BANK_ACCOUNT_TYPES.map((t) => <option key={t}>{t}</option>)}
                  </select>
                </Field>
              </div>

              {!isOrg ? (
                <>
                  <Field label="Account Holding Type" required error={errors.holdingType}>
                    <div className="flex gap-2">
                      {ACCOUNT_HOLDING_TYPES.map((t) => (
                        <button key={t} type="button" onClick={() => set('holdingType', t)} className="flex-1 py-2 text-[11px] font-mono rounded"
                          style={{ background: form.holdingType === t ? '#5ba3ff22' : '#121620', color: form.holdingType === t ? '#5ba3ff' : '#8c9bab', border: `1px solid ${form.holdingType === t ? '#5ba3ff44' : '#1a2030'}` }}>
                          {t}
                        </button>
                      ))}
                    </div>
                  </Field>

                  <div className="text-[9px] font-mono uppercase tracking-wider pt-2" style={{ color: '#3a5060' }}>Nominee Details</div>
                  <div className="grid grid-cols-2 gap-4">
                    <Field label="Nominee Name" required error={errors.nomineeName}>
                      <input className={INPUT} value={form.nomineeName} onChange={(e) => set('nomineeName', e.target.value)} />
                    </Field>
                    <Field label="Nominee Relationship" required error={errors.nomineeRelationship}>
                      <select className={INPUT} value={form.nomineeRelationship} onChange={(e) => set('nomineeRelationship', e.target.value as NomineeRelationship)}>
                        <option value="">Select</option>
                        {NOMINEE_RELATIONSHIPS.map((r) => <option key={r}>{r}</option>)}
                      </select>
                    </Field>
                  </div>
                </>
              ) : (
                <>
                  <Field label="Operation Type" required error={errors.operationType}>
                    <select className={INPUT} value={form.operationType} onChange={(e) => set('operationType', e.target.value as OrgOperationType)}>
                      <option value="">Select</option>
                      {ORG_OPERATION_TYPES.map((o) => <option key={o}>{o}</option>)}
                    </select>
                  </Field>

                  <div className="flex items-center justify-between pt-2">
                    <div className="text-[9px] font-mono uppercase tracking-wider" style={{ color: '#3a5060' }}>Beneficial Owner Details</div>
                    <button type="button" onClick={addBeneficialOwner} className="flex items-center gap-1 text-[9px] font-mono" style={{ color: '#5ba3ff' }}>
                      <Plus size={11} /> Add Owner
                    </button>
                  </div>
                  {errors.beneficialOwners && <div className="text-[9px] font-mono" style={{ color: '#f0455f' }}>{errors.beneficialOwners}</div>}
                  {form.beneficialOwners.map((row, i) => (
                    <div key={i} className="rounded p-3 grid grid-cols-[2fr_1.5fr_1fr_auto] gap-2 items-end" style={{ background: '#0d1017', border: '1px solid #1a2333' }}>
                      <Field label="Name">
                        <input className={INPUT} value={row.name} onChange={(e) => updateBeneficialOwner(i, { name: e.target.value })} />
                      </Field>
                      <Field label="PAN / ID">
                        <input className={INPUT} value={row.panOrId} onChange={(e) => updateBeneficialOwner(i, { panOrId: e.target.value })} />
                      </Field>
                      <Field label="Share %">
                        <input type="number" className={INPUT} value={row.sharePercentage} onChange={(e) => updateBeneficialOwner(i, { sharePercentage: e.target.value })} />
                      </Field>
                      <button type="button" onClick={() => removeBeneficialOwner(i)} disabled={form.beneficialOwners.length === 1} className="p-2 rounded" style={{ color: form.beneficialOwners.length === 1 ? '#3a5060' : '#f0455f' }}>
                        <Trash2 size={14} />
                      </button>
                    </div>
                  ))}
                </>
              )}
            </div>
          )}

          {/* ── STEP 6: Review ── */}
          {step === 6 && (
            <div className="space-y-4">
              {[
                {
                  title: 'Basic Information', onEdit: () => setStep(1),
                  rows: [
                    ['Customer Type', form.type], ['Customer Source', form.source],
                    [isOrg ? 'Entity Name' : 'Full Name', form.name],
                    [isOrg ? 'Incorporation Date' : 'Date of Birth', form.dob],
                    ...(!isOrg ? [['Gender', form.gender || '—']] : [['Constitution', form.constitution || '—']]),
                    [isOrg ? 'Entity PAN' : 'PAN', form.pan],
                    ...(!isOrg ? [['Aadhaar', form.aadhaar]] : [['MCA Registration No.', form.mcaRegistrationNo]]),
                  ],
                },
                {
                  title: 'Contact', onEdit: () => setStep(2),
                  rows: [['Mobile', form.mobile], ['Email', form.email]],
                },
                {
                  title: 'Current Address', onEdit: () => setStep(2),
                  rows: [
                    ['Line 1', form.currentAddress.line1], ...(form.currentAddress.line2 ? [['Line 2', form.currentAddress.line2]] : []),
                    ['City', form.currentAddress.city], ['District', form.currentAddress.district],
                    ['State', form.currentAddress.state], ['Country', form.currentAddress.country], ['PIN Code', form.currentAddress.pincode],
                  ],
                },
                {
                  title: 'Permanent Address', onEdit: () => setStep(2),
                  rows: form.permanentSameAsCurrent ? [['Same as current address', 'Yes']] : [
                    ['Line 1', form.permanentAddress.line1], ...(form.permanentAddress.line2 ? [['Line 2', form.permanentAddress.line2]] : []),
                    ['City', form.permanentAddress.city], ['District', form.permanentAddress.district],
                    ['State', form.permanentAddress.state], ['Country', form.permanentAddress.country], ['PIN Code', form.permanentAddress.pincode],
                  ],
                },
                {
                  title: isOrg ? 'Business' : 'Employment', onEdit: () => setStep(3),
                  rows: [
                    ['Type', form.employmentType], ['Name', form.employerOrBusinessName],
                    ...(form.designationOrBusinessType ? [['Designation', form.designationOrBusinessType]] : []),
                    ...(!isOrg ? [
                      ['Occupation Type', form.occupationType || '—'], ['Source of Income', form.sourceOfIncome || '—'],
                      ['Annual Income', formatCurrency(Number(form.annualIncome) || 0)],
                    ] : [
                      ['Industry Type', form.industryType || '—'], ['Annual Turnover', formatCurrency(Number(form.annualTurnover) || 0)],
                      ['GSTIN', form.gstin || '—'],
                    ]),
                  ],
                },
                {
                  title: 'Financial', onEdit: () => setStep(3),
                  rows: [
                    ['Monthly Income', formatCurrency(Number(form.monthlyNetIncome) || 0)],
                    ['Other Income', formatCurrency(Number(form.otherMonthlyIncome) || 0)],
                    ['Obligations', formatCurrency(Number(form.existingMonthlyObligations) || 0)],
                  ],
                },
                {
                  title: 'Documents & Verification', onEdit: () => setStep(4),
                  rows: [
                    ['Identity Proof', form.identityProofFileName || '—'], ['Address Proof', form.addressProofFileName || '—'],
                    ['Income Proof', form.incomeProofFileName || '—'], ['Signature / eSign', form.eSignStatus],
                    ['Location Verified (System Live)', form.locationVerified ? 'Yes' : 'No'],
                  ],
                },
                {
                  title: 'Account & Nominee', onEdit: () => setStep(5),
                  rows: [
                    ['Branch Name', form.branchName], ['Branch ID', form.branchIdCode], ['IFSC Code', form.ifscCode],
                    ['Account Type', form.accountType || '—'],
                    ...(!isOrg ? [
                      ['Holding Type', form.holdingType || '—'],
                      ['Nominee', form.nomineeName ? `${form.nomineeName} (${form.nomineeRelationship})` : '—'],
                    ] : [
                      ['Operation Type', form.operationType || '—'],
                      ['Beneficial Owners', form.beneficialOwners.filter((b) => b.name.trim()).map((b) => b.name).join(', ') || '—'],
                    ]),
                  ],
                },
              ].map((section) => (
                <div key={section.title} className="rounded p-4" style={{ background: '#0d1017', border: '1px solid #1a2333' }}>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[9px] font-mono uppercase tracking-wider" style={{ color: '#3a5060' }}>{section.title}</span>
                    <button onClick={section.onEdit} className="text-[9px] font-mono" style={{ color: '#5ba3ff' }}>Edit</button>
                  </div>
                  <div className="space-y-1">
                    {section.rows.map(([label, value]) => (
                      <div key={label} className="flex justify-between text-[10px]">
                        <span style={{ color: '#698199' }}>{label}</span>
                        <span className="font-mono" style={{ color: '#c8d8e8' }}>{value || '—'}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Footer nav */}
      {!dupCustomer && (
        <div className="px-6 py-4" style={{ borderTop: '1px solid #1a2030' }}>
          {submitError && (
            <div className="mb-3 px-3 py-2 rounded text-[10px] font-mono flex items-center gap-2" style={{ background: '#f0455f18', color: '#f0455f', border: '1px solid #f0455f44' }}>
              <AlertTriangle size={12} /> {submitError}
            </div>
          )}
          <div className="flex justify-between">
            <button
              onClick={handleBack}
              disabled={step === 1}
              className="flex items-center gap-1.5 px-4 py-2 text-[10px] font-mono rounded"
              style={{ background: '#1a2030', color: step === 1 ? '#3a5060' : '#c8d8e8', cursor: step === 1 ? 'not-allowed' : 'pointer' }}
            >
              <ArrowLeft size={12} /> Back
            </button>
            {step < LAST_STEP ? (
              <button onClick={handleNext} className="flex items-center gap-1.5 px-4 py-2 text-[10px] font-mono rounded font-bold" style={{ background: '#5ba3ff', color: '#000' }}>
                Next <ArrowRight size={12} />
              </button>
            ) : (
              <button
                onClick={handleSubmit}
                disabled={submitting}
                className="flex items-center gap-1.5 px-5 py-2 text-[10px] font-mono rounded font-bold"
                style={{ background: '#22c55e', color: '#000', opacity: submitting ? 0.6 : 1, cursor: submitting ? 'not-allowed' : 'pointer' }}
              >
                <Check size={12} /> {submitting ? 'Creating…' : 'Create Customer'}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
