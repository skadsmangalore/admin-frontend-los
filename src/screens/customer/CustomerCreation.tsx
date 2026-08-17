import { useState } from 'react'
import { Check, AlertTriangle, ArrowRight, ArrowLeft } from 'lucide-react'
import { CUSTOMERS } from '../../data'
import type { Customer, CustomerType, CustomerSource, Gender, EmploymentType, AddressType } from '../../types'
import {
  CUSTOMER_SOURCES, GENDERS, EMPLOYMENT_TYPES, ADDRESS_TYPES, BRANCHES, STATES,
  validatePAN, validateMobile, validateEmail, validatePincode, validateAadhaar, formatCurrency,
} from './customerConstants'
import { createCustomer, ApiUnavailableError, type CreateCustomerPayload } from './api/customerApi'
import { useAppSelector, useAppDispatch } from '../../store/hooks'
import { customerAdded } from '../../store/customersSlice'

const STEP_LABELS = ['Customer Information', 'Contact & Address', 'Employment & Financial', 'Review']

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

interface FormState {
  type: CustomerType
  source: CustomerSource
  registeredBranch: string
  consumerAppCustomerId: string
  name: string
  dob: string
  gender: Gender | ''
  pan: string
  aadhaar: string
  mobile: string
  email: string
  addressType: AddressType
  line1: string
  line2: string
  city: string
  district: string
  state: string
  country: string
  pincode: string
  employmentType: EmploymentType
  employerOrBusinessName: string
  designationOrBusinessType: string
  employmentStartDate: string
  monthlyNetIncome: string
  otherMonthlyIncome: string
  existingMonthlyObligations: string
}

const emptyForm: FormState = {
  type: 'Individual', source: 'Branch', registeredBranch: BRANCHES[0], consumerAppCustomerId: '',
  name: '', dob: '', gender: '', pan: '', aadhaar: '',
  mobile: '', email: '',
  addressType: 'Permanent', line1: '', line2: '', city: '', district: '', state: STATES[0], country: 'India', pincode: '',
  employmentType: 'Salaried', employerOrBusinessName: '', designationOrBusinessType: '', employmentStartDate: '',
  monthlyNetIncome: '', otherMonthlyIncome: '', existingMonthlyObligations: '',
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

  function set<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }))
    setErrors((prev) => ({ ...prev, [key]: '' }))
  }

  // ── Per-step validation (edge cases: required fields, format checks) ─────────
  function validateStep(n: number): boolean {
    const e: Record<string, string> = {}

    if (n === 1) {
      if (!form.name.trim()) e.name = `${form.type === 'Organisation' ? 'Legal name' : 'Full name'} is required`
      if (!form.dob) e.dob = `${form.type === 'Organisation' ? 'Incorporation date' : 'Date of birth'} is required`
      else if (form.type === 'Individual' && new Date(form.dob) > new Date(Date.now() - 18 * 365.25 * 86400000)) {
        e.dob = 'Customer must be at least 18 years old'
      }
      if (!form.pan.trim()) e.pan = 'PAN is required'
      else if (!validatePAN(form.pan)) e.pan = 'Invalid PAN format (e.g. ABCDE1234F)'
      if (!form.aadhaar.trim()) e.aadhaar = 'Aadhaar / VID reference is required'
      else if (!validateAadhaar(form.aadhaar)) e.aadhaar = 'Invalid Aadhaar reference format'
      if (form.source === 'Consumer App' && !form.consumerAppCustomerId.trim()) e.consumerAppCustomerId = 'Consumer App Customer ID is required for this source'
      if (form.source === 'Branch' && !form.registeredBranch) e.registeredBranch = 'Branch is required for this source'
    }

    if (n === 2) {
      if (!form.mobile.trim()) e.mobile = 'Mobile number is required'
      else if (!validateMobile(form.mobile)) e.mobile = 'Enter a valid 10-digit Indian mobile number'
      if (!form.email.trim()) e.email = 'Email is required'
      else if (!validateEmail(form.email)) e.email = 'Invalid email format'
      if (!form.line1.trim()) e.line1 = 'Address line 1 is required'
      if (!form.city.trim()) e.city = 'City is required'
      if (!form.state.trim()) e.state = 'State is required'
      if (!form.country.trim()) e.country = 'Country is required'
      if (!form.pincode.trim()) e.pincode = 'PIN code is required'
      else if (!validatePincode(form.pincode)) e.pincode = 'PIN code must be 6 digits'
    }

    if (n === 3) {
      if (!form.employerOrBusinessName.trim()) e.employerOrBusinessName = `${form.type === 'Organisation' ? 'Business' : 'Employer'} name is required`
      if (!form.monthlyNetIncome.trim()) e.monthlyNetIncome = 'Monthly net income is required'
      else if (isNaN(Number(form.monthlyNetIncome)) || Number(form.monthlyNetIncome) < 0) e.monthlyNetIncome = 'Enter a valid amount'
      if (form.otherMonthlyIncome && (isNaN(Number(form.otherMonthlyIncome)) || Number(form.otherMonthlyIncome) < 0)) e.otherMonthlyIncome = 'Enter a valid amount'
      if (form.existingMonthlyObligations && (isNaN(Number(form.existingMonthlyObligations)) || Number(form.existingMonthlyObligations) < 0)) e.existingMonthlyObligations = 'Enter a valid amount'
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
    setStep((s) => Math.min(4, s + 1))
  }

  function handleBack() {
    setStep((s) => Math.max(1, s - 1))
  }

  async function handleSubmit() {
    if (!validateStep(1) || !validateStep(2) || !validateStep(3)) {
      // shouldn't happen if wizard was followed, but guards against edge case of direct submit
      return
    }

    setSubmitError('')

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
      gender: form.type === 'Individual' && form.gender ? (form.gender as Gender) : undefined,
      pan: form.pan.toUpperCase(),
      aadhaar: form.aadhaar.trim(),
      mobile: form.mobile.trim(),
      email: form.email.trim(),
      address: {
        type: form.addressType, line1: form.line1.trim(), line2: form.line2.trim() || undefined,
        city: form.city.trim(), district: form.district.trim() || undefined, state: form.state, country: form.country, pincode: form.pincode.trim(),
      },
      employment: {
        type: form.employmentType, employerOrBusinessName: form.employerOrBusinessName.trim(),
        designationOrBusinessType: form.designationOrBusinessType.trim() || undefined, startDate: form.employmentStartDate || undefined,
      },
      financial: {
        monthlyNetIncome: Number(form.monthlyNetIncome) || 0,
        otherMonthlyIncome: Number(form.otherMonthlyIncome) || 0,
        existingMonthlyObligations: Number(form.existingMonthlyObligations) || 0,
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
      const newCustomer: Customer = {
        ...payload,
        id,
        createdAt: now,
        createdBy: 'CURRENT_USER',
        kycStatus: 'Pending',
        documents: [],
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
                  {n < 4 && <div className="flex-1 h-px" style={{ background: isDone ? '#22c55e' : '#1a2030' }} />}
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

          {/* ── STEP 1: Customer Information ── */}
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

              <Field label={form.type === 'Organisation' ? 'Legal Name' : 'Full Name'} required error={errors.name}>
                <input className={INPUT} placeholder={form.type === 'Organisation' ? 'Registered entity name' : 'As per PAN card'} value={form.name} onChange={(e) => set('name', e.target.value)} />
              </Field>

              <div className="grid grid-cols-2 gap-4">
                <Field label={form.type === 'Organisation' ? 'Incorporation Date' : 'Date of Birth'} required error={errors.dob}>
                  <input type="date" className={INPUT} value={form.dob} onChange={(e) => set('dob', e.target.value)} />
                </Field>
                {form.type === 'Individual' && (
                  <Field label="Gender">
                    <select className={INPUT} value={form.gender} onChange={(e) => set('gender', e.target.value as Gender)}>
                      <option value="">Select</option>
                      {GENDERS.map((g) => <option key={g}>{g}</option>)}
                    </select>
                  </Field>
                )}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <Field label="PAN" required error={errors.pan}>
                  <input className={INPUT} style={{ textTransform: 'uppercase' }} maxLength={10} placeholder="ABCDE1234F" value={form.pan} onChange={(e) => set('pan', e.target.value.toUpperCase())} />
                </Field>
                <Field label="Aadhaar / VID Reference" required error={errors.aadhaar}>
                  <input className={INPUT} placeholder="XXXX-XXXX-1234" value={form.aadhaar} onChange={(e) => set('aadhaar', e.target.value)} />
                </Field>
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

              <div className="text-[9px] font-mono uppercase tracking-wider pt-2" style={{ color: '#3a5060' }}>Address</div>
              <Field label="Address Type" required>
                <div className="flex gap-2">
                  {ADDRESS_TYPES.map((t) => (
                    <button key={t} type="button" onClick={() => set('addressType', t)} className="flex-1 py-2 text-[11px] font-mono rounded"
                      style={{ background: form.addressType === t ? '#5ba3ff22' : '#121620', color: form.addressType === t ? '#5ba3ff' : '#8c9bab', border: `1px solid ${form.addressType === t ? '#5ba3ff44' : '#1a2030'}` }}>
                      {t}
                    </button>
                  ))}
                </div>
              </Field>
              <Field label="Address Line 1" required error={errors.line1}>
                <input className={INPUT} value={form.line1} onChange={(e) => set('line1', e.target.value)} />
              </Field>
              <Field label="Address Line 2">
                <input className={INPUT} value={form.line2} onChange={(e) => set('line2', e.target.value)} />
              </Field>
              <div className="grid grid-cols-2 gap-4">
                <Field label="City" required error={errors.city}>
                  <input className={INPUT} value={form.city} onChange={(e) => set('city', e.target.value)} />
                </Field>
                <Field label="District">
                  <input className={INPUT} value={form.district} onChange={(e) => set('district', e.target.value)} />
                </Field>
              </div>
              <div className="grid grid-cols-3 gap-4">
                <Field label="State" required error={errors.state}>
                  <select className={INPUT} value={form.state} onChange={(e) => set('state', e.target.value)}>
                    {STATES.map((s) => <option key={s}>{s}</option>)}
                  </select>
                </Field>
                <Field label="Country" required error={errors.country}>
                  <input className={INPUT} value={form.country} onChange={(e) => set('country', e.target.value)} />
                </Field>
                <Field label="PIN Code" required error={errors.pincode}>
                  <input className={INPUT} maxLength={6} value={form.pincode} onChange={(e) => set('pincode', e.target.value.replace(/\D/g, ''))} />
                </Field>
              </div>
            </div>
          )}

          {/* ── STEP 3: Employment & Financial ── */}
          {step === 3 && (
            <div className="space-y-4">
              <div className="text-[9px] font-mono uppercase tracking-wider" style={{ color: '#3a5060' }}>
                {form.type === 'Organisation' ? 'Business Profile' : 'Employment Profile'}
              </div>
              <Field label="Employment Type" required>
                <select className={INPUT} value={form.employmentType} onChange={(e) => set('employmentType', e.target.value as EmploymentType)}>
                  {EMPLOYMENT_TYPES.map((t) => <option key={t}>{t}</option>)}
                </select>
              </Field>
              <Field label={form.type === 'Organisation' ? 'Business Name' : 'Employer / Business Name'} required error={errors.employerOrBusinessName}>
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

          {/* ── STEP 4: Review ── */}
          {step === 4 && (
            <div className="space-y-4">
              {[
                {
                  title: 'Personal Information', onEdit: () => setStep(1),
                  rows: [
                    ['Customer Type', form.type], ['Customer Source', form.source],
                    [form.type === 'Organisation' ? 'Legal Name' : 'Full Name', form.name],
                    [form.type === 'Organisation' ? 'Incorporation Date' : 'Date of Birth', form.dob],
                    ...(form.type === 'Individual' ? [['Gender', form.gender || '—']] : []),
                    ['PAN', form.pan], ['Aadhaar', form.aadhaar],
                  ],
                },
                {
                  title: 'Contact', onEdit: () => setStep(2),
                  rows: [['Mobile', form.mobile], ['Email', form.email]],
                },
                {
                  title: 'Address', onEdit: () => setStep(2),
                  rows: [
                    ['Type', form.addressType], ['Line 1', form.line1], ...(form.line2 ? [['Line 2', form.line2]] : []),
                    ['City', form.city], ...(form.district ? [['District', form.district]] : []),
                    ['State', form.state], ['Country', form.country], ['PIN Code', form.pincode],
                  ],
                },
                {
                  title: form.type === 'Organisation' ? 'Business' : 'Employment', onEdit: () => setStep(3),
                  rows: [
                    ['Type', form.employmentType], ['Name', form.employerOrBusinessName],
                    ...(form.designationOrBusinessType ? [['Designation', form.designationOrBusinessType]] : []),
                    ...(form.employmentStartDate ? [['Start Date', form.employmentStartDate]] : []),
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
            {step < 4 ? (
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
