import { useEffect, useState } from 'react'
import { Check, AlertTriangle, ArrowRight, ArrowLeft, MapPin, Upload, PenTool, Plus, Trash2, LocateFixed, X } from 'lucide-react'
import { CUSTOMERS } from '../../data'
import type {
  Customer, CustomerType, CustomerSource, Gender, AddressType,
  OccupationType, IncomeSource, OrgConstitution,
  NomineeRelationship, ESignStatus, CustomerAddress,
  BeneficialOwnerDetails, KeyPerson, AuthorizedSignatory, EmploymentType, NatureOfControl,
  MaritalStatus, ResidentialStatus, ResidenceType,
   Profession, AgricultureType, LandOwnershipType, LandAreaUnit, PensionType,
} from './customer.types'
import {
  CUSTOMER_SOURCES, GENDERS, STATES,
  OCCUPATION_TYPES, INCOME_SOURCES, ORG_CONSTITUTIONS, INDUSTRY_TYPES,
  NOMINEE_RELATIONSHIPS, NATURE_OF_CONTROL_OPTIONS,
  MARITAL_STATUSES, RESIDENTIAL_STATUSES, RESIDENCE_TYPES, NATIONALITIES, PROFESSIONS, AGRICULTURE_TYPES, LAND_OWNERSHIP_TYPES, LAND_AREA_UNITS, PENSION_TYPES,
  validatePAN, validateMobile, validateEmail, validatePincode, validateAadhaar,
  validateMCARegistrationNo, validateGSTIN, validateIFSC, formatCurrency, findDuplicateCustomer, findCustomerByIdOrPan, maskAadhaar,
} from './customerConstants'
import { createCustomer, fetchCustomerById, uploadCustomerDocument, ApiUnavailableError, reverseGeocodeLocation, type CreateCustomerPayload } from './api/customerApi'
import { ApiError } from './api/apiClient'
import { useAppSelector, useAppDispatch } from '../../store/hooks'
import { customerAdded } from '../../store/customersSlice'
import { getBranches } from '../branch-management/branchApi'
import type { Branch } from '../../types'

// ═════════════════════════════════════════════════════════════════════════════
// STYLE — matches src/screens/branch-management/BranchManagement.tsx exactly:
// same palette (#0b1017 / #10141c / #151c27 / #293545 / #667eea-#764ba2),
// same type scale (text-sm inputs/labels, text-xs secondary, text-base/lg/xl
// headings) instead of the old 9-11px mono-everywhere density.
// ═════════════════════════════════════════════════════════════════════════════
const CARD = 'rounded-2xl border border-[#293545] bg-[#151c27] p-6'
const LABEL = 'mb-2 block text-sm font-semibold text-[#b7c4d2]'
const INPUT = 'h-12 w-full rounded-lg border border-[#293545] bg-[#0b1017] px-3 text-sm text-white outline-none placeholder:text-[#536579] focus:border-[#667eea]'
const BTN_PRIMARY = 'flex items-center gap-2 rounded-lg bg-gradient-to-r from-[#667eea] to-[#764ba2] px-5 py-2.5 text-sm font-semibold text-white shadow-lg transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50'
const BTN_SECONDARY = 'flex items-center gap-2 rounded-lg border border-[#293545] bg-[#0b1017] px-5 py-2.5 text-sm font-semibold text-[#b7c4d2] transition hover:bg-[#1a2230] disabled:cursor-not-allowed disabled:opacity-40'

// Numeric inputs: allow positive numbers only. Prevent minus/plus/exponent keys and strip non-numeric characters on input.
function positiveNumberInput(e: React.ChangeEvent<HTMLInputElement>, setter: (value: string) => void) {
  const value = e.target.value.replace(/[^0-9.]/g, '')
  const parts = value.split('.')
  const normalized = parts.length > 1 ? `${parts[0]}.${parts.slice(1).join('')}` : value
  setter(normalized)
}

function blockNegativeNumberKeys(e: React.KeyboardEvent<HTMLInputElement>) {
  if (['-', '+', 'e', 'E'].includes(e.key)) e.preventDefault()
}

// Branch Master intentionally stores a null branchName for Head Office rows.
// Customer onboarding still needs a stable, non-null branch label, so use the
// bank name (and finally the branch ID) when a dedicated branch name is absent.
function customerBranchName(branch: Branch): string {
  return branch.branchName?.trim() || branch.bankName?.trim() || branch.branchId?.trim() || 'Head Office'
}

function Field({ label, required, error, children }: { label: string; required?: boolean; error?: string; children: React.ReactNode }) {
  return (
    <div>
      <label className={LABEL}>{label}{required && <span className="text-red-400"> *</span>}</label>
      {children}
      {error && <div className="mt-1.5 text-xs font-medium text-red-400">{error}</div>}
    </div>
  )
}
function SL({ children, sub }: { children: React.ReactNode; sub?: string }) {
  return (
    <div className="mb-5 border-b border-[#293545] pb-3">
      <h3 className="text-base font-bold text-[#8ea5ff]">{children}</h3>
      {sub && <p className="mt-1 text-xs text-[#71839a]">{sub}</p>}
    </div>
  )
}
function R2({ children }: { children: React.ReactNode }) { return <div className="grid grid-cols-1 gap-5 md:grid-cols-2">{children}</div> }
function R3({ children }: { children: React.ReactNode }) { return <div className="grid grid-cols-1 gap-5 md:grid-cols-3">{children}</div> }

// ── Existing-customer lookup for Key Persons / UBOs / Authorized Signatories ──
// "One Customer ID per real person" — if a Director/UBO/Signatory is already
// a customer (found by PAN or Customer ID), link to their record instead of
// collecting/duplicating their details. While linked, identity fields for
// that row are resolved from the linked Customer and shown read-only;
// relationship-specific fields (role, ownership %, dates, etc.) stay editable.
function LinkedCustomerControl({
  customers, existingCustomerId, onChangeQuery, onUnlink,
}: {
  customers: Customer[]
  existingCustomerId: string
  onChangeQuery: (value: string) => void
  onUnlink: () => void
}) {
  const linked = findCustomerByIdOrPan(customers, existingCustomerId)
  if (linked) {
    return (
      <div className="flex items-center justify-between rounded-lg border border-emerald-800/40 bg-emerald-500/10 px-3 py-2.5">
        <span className="text-xs font-semibold text-emerald-400">
          <Check size={13} className="mr-1 inline" />
          Linked to {linked.id} — {linked.name} · KYC {linked.kycStatus}
        </span>
        <button type="button" onClick={onUnlink} className="flex items-center gap-1 text-xs font-semibold text-red-400 hover:text-red-300">
          <X size={13} /> Unlink
        </button>
      </div>
    )
  }
  return (
    <Field label="Existing customer? Search by PAN or Customer ID">
      <input className={INPUT} placeholder="e.g. IND-0001 or ABCDE1234F — leave blank if new" value={existingCustomerId} onChange={(e) => onChangeQuery(e.target.value)} />
    </Field>
  )
}

interface AddressState {
  line1: string; line2: string; landmark: string; city: string; district: string
  state: string; country: string; pincode: string
  residenceType: ResidenceType | ''; yearsAtAddress: string; ownershipType: string
}
const emptyAddress: AddressState = { line1:'',line2:'',landmark:'',city:'',district:'',state:STATES[0],country:'India',pincode:'',residenceType:'',yearsAtAddress:'',ownershipType:'' }

function AddrFields({ prefix,values,errors,onChange,showRes=false,showOwn=false }: {
  prefix:string; values:AddressState; errors:Record<string,string>
  onChange:(p:Partial<AddressState>)=>void; showRes?:boolean; showOwn?:boolean
}) {
  return <div className="space-y-5">
    <Field label="Address Line 1" required error={errors[`${prefix}_line1`]}>
      <input className={INPUT} value={values.line1} onChange={e=>onChange({line1:e.target.value})}/>
    </Field>
    <R2>
      <Field label="Address Line 2"><input className={INPUT} value={values.line2} onChange={e=>onChange({line2:e.target.value})}/></Field>
      <Field label="Landmark"><input className={INPUT} value={values.landmark} onChange={e=>onChange({landmark:e.target.value})}/></Field>
    </R2>
    <R2>
      <Field label="Village / Town / City" required error={errors[`${prefix}_city`]}>
        <input className={INPUT} value={values.city} onChange={e=>onChange({city:e.target.value})}/>
      </Field>
      <Field label="District" required error={errors[`${prefix}_district`]}>
        <input className={INPUT} value={values.district} onChange={e=>onChange({district:e.target.value})}/>
      </Field>
    </R2>
    <R3>
      <Field label="State" required error={errors[`${prefix}_state`]}>
        <select className={INPUT} value={values.state} onChange={e=>onChange({state:e.target.value})}>{STATES.map(s=><option key={s}>{s}</option>)}</select>
      </Field>
      <Field label="Country" required><input className={INPUT} value={values.country} onChange={e=>onChange({country:e.target.value})}/></Field>
      <Field label="PIN Code" required error={errors[`${prefix}_pincode`]}>
        <input className={INPUT} maxLength={6} value={values.pincode} onChange={e=>onChange({pincode:e.target.value.replace(/\D/g,'')})}/>
      </Field>
    </R3>
    {showRes && <R2>
      <Field label="Residence Type">
        <select className={INPUT} value={values.residenceType} onChange={e=>onChange({residenceType:e.target.value as ResidenceType})}>
          <option value="">Select</option>{RESIDENCE_TYPES.map(r=><option key={r}>{r}</option>)}
        </select>
      </Field>
      <Field label="Years at This Address">
        <input type="number" className={INPUT} min={0} value={values.yearsAtAddress} onKeyDown={blockNegativeNumberKeys} onChange={e=>positiveNumberInput(e,v=>onChange({yearsAtAddress:v}))}/>
      </Field>
    </R2>}
    {showOwn && <R2>
      <Field label="Ownership Type">
        <select className={INPUT} value={values.ownershipType} onChange={e=>onChange({ownershipType:e.target.value})}>
          <option value="">Select</option>{['Owned','Rented','Family Owned','Other'].map(o=><option key={o}>{o}</option>)}
        </select>
      </Field>
      <Field label="Years at This Address">
        <input type="number" className={INPUT} min={0} value={values.yearsAtAddress} onKeyDown={blockNegativeNumberKeys} onChange={e=>positiveNumberInput(e,v=>onChange({yearsAtAddress:v}))}/>
      </Field>
    </R2>}
  </div>
}

// ── Multi-document upload ───────────────────────────────────────────────
// Any number of documents can be added, each with its own type + file.

interface DocRow {
  id: string
  docType: string
  fileName: string
  fileUrl: string
  /** Retained for the real multipart upload after the customer gets a backend ID. */
  file?: File
}

// Keep this aligned with spring.servlet.multipart.max-file-size in the backend.
const MAX_DOCUMENT_SIZE = 5 * 1024 * 1024 // 5 MB

const ALLOWED_DOCUMENT_TYPES = [
  'application/pdf',
  'image/jpeg',
  'image/png',
  'image/webp',
]

const ALLOWED_DOCUMENT_EXTENSIONS = '.pdf,.jpg,.jpeg,.png,.webp'

const mkDoc = (): DocRow => ({
  id: `DOC-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
  docType: '',
  fileName: '',
  fileUrl: '',
})

// ── Individual customer document types ──────────────────────────────────
const DOC_TYPE_OPTIONS = [
  'Identity Proof',
  'Address Proof',
  'PAN Card',
  'Aadhaar Card',
  'Driving Licence',
  'Passport',
  'Voter ID',
  'Income Proof',
  'Salary Slip',
  'Bank Statement',
  'ITR / Income Tax Return',
  'Photograph',
  'Employment Proof',
  'Business Proof',
  'Signature',
  'Other Supporting Document',
]

// ── Non-individual / organisation document types ────────────────────────
const ENTITY_DOC_TYPE_OPTIONS = [
  'Entity PAN',
  'Certificate of Incorporation',
  'Certificate of Registration',
  'GST Registration Certificate',
  'Partnership Deed',
  'LLP Agreement',
  'Memorandum of Association (MOA)',
  'Articles of Association (AOA)',
  'Trust Deed',
  'Society Registration Certificate',
  'Business Address Proof',
  'Registered Office Proof',
  'Board Resolution / Authorisation',
  'Authorised Signatory Proof',
  'Director / Partner KYC',
  'Beneficial Owner KYC',
  'GST Certificate',
  'Income Tax Return',
  'Financial Statements',
  'Bank Statement',
  'Business Licence',
  'Photograph',
  'Signature',
  'Other Supporting Document',
]

function DocumentUploader({
  title,
  docs,
  options,
  onAdd,
  onRemove,
}: {
  title: string
  docs: DocRow[]
  options: string[]
  onAdd: (docType: string, file: File) => void
  onRemove: (id: string) => void
}) {
  const [pendingType, setPendingType] = useState(options[0] ?? '')
  const [error, setError] = useState('')

  const handleFileChange = (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0]

    // Reset input so the same file can be selected again
    e.target.value = ''

    if (!file) return

    setError('')

    // ── Validate file size ───────────────────────────────────────────────
    if (file.size > MAX_DOCUMENT_SIZE) {
      setError(
        `"${file.name}" is too large. Maximum allowed size is 5 MB.`
      )
      return
    }

    // ── Validate file type ──────────────────────────────────────────────
    if (!ALLOWED_DOCUMENT_TYPES.includes(file.type)) {
      setError(
        'Invalid file type. Please upload PDF, JPG, JPEG, PNG or WEBP.'
      )
      return
    }

    // ── Validate document type ──────────────────────────────────────────
    if (!pendingType) {
      setError('Please select a document type.')
      return
    }

    onAdd(pendingType, file)
  }

  return (
    <div>
      <SL
        sub="Add as many supporting documents as needed — select a type, choose a file, then Add."
      >
        {title}
      </SL>

      <div className="flex flex-col gap-3 md:flex-row md:items-end">

        {/* Document Type */}
        <div className="flex-1">
          <label className={LABEL}>
            Document Type
          </label>

          <select
            className={INPUT}
            value={pendingType}
            onChange={(e) => {
              setPendingType(e.target.value)
              setError('')
            }}
          >
            {options.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </div>

        {/* File Upload */}
        <label
          className={`${BTN_SECONDARY} cursor-pointer md:w-64`}
        >
          <Upload size={16} />
          Choose File

          <input
            type="file"
            className="hidden"
            accept={ALLOWED_DOCUMENT_EXTENSIONS}
            onChange={handleFileChange}
          />
        </label>
      </div>

      {/* File restrictions */}
      <p className="mt-2 text-[11px] text-[#536579]">
        Accepted formats: PDF, JPG, JPEG, PNG, WEBP
        {' • '}
        Maximum size: 5 MB per file
      </p>

      {/* Validation Error */}
      {error && (
        <div
          className="mt-3 rounded-lg border px-3 py-2 text-xs"
          style={{
            borderColor: '#ef444466',
            background: '#ef444411',
            color: '#f87171',
          }}
        >
          {error}
        </div>
      )}

      {/* Uploaded Documents */}
      {docs.length > 0 && (
        <div className="mt-4 space-y-2">
          {docs.map((d) => (
            <div
              key={d.id}
              className="flex items-center justify-between rounded-lg border border-[#293545] bg-[#0b1017] px-4 py-3"
            >
              <div className="flex min-w-0 items-center gap-3">

                {/* Document Type */}
                <span className="shrink-0 rounded-md border border-blue-700/40 bg-blue-500/10 px-2.5 py-1 text-xs font-bold text-blue-400">
                  {d.docType}
                </span>

                {/* File Name */}
                <span
                  className="truncate text-sm text-[#d9e2ec]"
                  title={d.fileName}
                >
                  {d.fileName}
                </span>
              </div>

              <div className="ml-3 flex shrink-0 items-center gap-3">
                {/* Preview */}
                {d.fileUrl && (
                  <a
                    href={d.fileUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs font-semibold text-[#8ea5ff] hover:underline"
                  >
                    Preview
                  </a>
                )}

                {/* Remove */}
                <button
                  type="button"
                  onClick={() => onRemove(d.id)}
                  className="text-red-400 transition hover:text-red-300"
                  title="Remove document"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Empty State */}
      {docs.length === 0 && (
        <p className="mt-3 text-xs text-[#536579]">
          No documents added yet.
        </p>
      )}
    </div>
  )
}

interface KeyPersonRow {
  personId:string; existingCustomerId:string
  name:string; role:string; designation:string; pan:string; aadhaar:string; dob:string; gender:string
  nationality:string; address:string; mobile:string; email:string
  din:string; ownershipPercentage:string; dateOfAppointment:string
}
interface SignatoryRow {
  personId:string; existingCustomerId:string
  name:string; designation:string; pan:string; aadhaar:string; mobile:string; email:string
  authorityType:string; boardResolutionRef:string; scopeOfAuthority:string
  effectiveDate:string; expiryDate:string
}
interface BeneficialOwnerRow {
  name:string; panOrId:string; aadhaar:string; dob:string; gender:string; nationality:string; address:string
  mobile:string; email:string
  sharePercentage:string; controlPercentage:string; natureOfControl:NatureOfControl|''; isPEP:boolean
  cersaiRegistrationNo:string; existingCustomerId:string
}
const mkKP = (): KeyPersonRow => ({
  personId:`KP-${Date.now()}`, existingCustomerId:'',
  name:'', role:'', designation:'', pan:'', aadhaar:'', dob:'', gender:'',
  nationality:'Indian', address:'', mobile:'', email:'',
  din:'', ownershipPercentage:'', dateOfAppointment:'',
})
const mkSig = (): SignatoryRow => ({
  personId:`SIG-${Date.now()}`, existingCustomerId:'',
  name:'', designation:'', pan:'', aadhaar:'', mobile:'', email:'',
  authorityType:'', boardResolutionRef:'', scopeOfAuthority:'',
  effectiveDate:'', expiryDate:'',
})
const mkBO = (): BeneficialOwnerRow => ({
  name:'', panOrId:'', aadhaar:'', dob:'', gender:'', nationality:'Indian', address:'',
  mobile:'', email:'',
  sharePercentage:'', controlPercentage:'', natureOfControl:'', isPEP:false,
  cersaiRegistrationNo:'', existingCustomerId:'',
})

function generateLocalId(type: CustomerType, existing: Customer[]): string {
  const prefix = type === 'Individual' ? 'IND' : 'ORG'
  const count = existing.filter(c => c.id.startsWith(prefix + '-')).length
  return `${prefix}-${String(count + 1).padStart(4, '0')}`
}

// ── Duplicate-value check ────────────────────────────────────────────────
// Shared by every PAN/Aadhaar/Mobile/Email/Member ID/Membership Number check
// across both forms so the "already registered to X (Y)" message is built
// in exactly one place.
function applyDuplicateCheck(
  e: Record<string,string>,
  customers: Customer[],
  field: Parameters<typeof findDuplicateCustomer>[1],
  value: string,
  errorKey: string,
  label: string,
) {
  const dup = findDuplicateCustomer(customers, field, value)
  if (dup) e[errorKey] = `This ${label} is already registered to ${dup.name} (${dup.id})`
}

// ── Location verification payload ───────────────────────────────────────
// Shared by the live-API submission path (both Individual and Organisation)
// and the offline-fallback path, so the shape can't drift between the three
// call sites the way the old hand-duplicated versions did.
interface LocationFormFields {
  locationVerified:boolean; locationLat:number|null; locationLng:number|null
  locationCheckedAt:string
  locationAddressLine1:string; locationAddressCity:string; locationAddressDistrict:string
  locationAddressState:string; locationAddressPincode:string; locationAddressCountry:string
}
function buildLocationVerification(f: LocationFormFields) {
  return {
    verified: f.locationVerified,
    latitude: f.locationLat ?? undefined,
    longitude: f.locationLng ?? undefined,
    checkedAt: f.locationCheckedAt || undefined,
    address: f.locationVerified ? {
      line1: f.locationAddressLine1 || undefined,
      city: f.locationAddressCity || undefined,
      district: f.locationAddressDistrict || undefined,
      state: f.locationAddressState || undefined,
      pincode: f.locationAddressPincode || undefined,
      country: f.locationAddressCountry || undefined,
    } : undefined,
  }
}

// ── Signature / eSign block ─────────────────────────────────────────────
// Shared by the Individual and Organisation Documents steps.
interface SignatureFormFields { signatureFileName:string; signatureFileUrl:string; eSignStatus:ESignStatus }
function SignatureBlock({ title, form, onFile, onRequestESign }: {
  title: string
  form: SignatureFormFields
  onFile: (file: File|undefined) => void
  onRequestESign: () => void
}) {
  return (
    <div>
      <SL>{title}</SL>
      <div className="flex flex-col gap-3 md:flex-row">
        <label className={`${BTN_SECONDARY} flex-1 cursor-pointer justify-center`}>
          <Upload size={16}/>{form.signatureFileName||'Upload signature image…'}
          <input type="file" className="hidden" onChange={e=>onFile(e.target.files?.[0])}/>
        </label>
        <button type="button" onClick={onRequestESign} className={BTN_SECONDARY}>
          <PenTool size={16}/> Request eSign
        </button>
      </div>
      {form.eSignStatus!=='Not Started'&&<p className="mt-2 text-xs font-semibold" style={{color:form.eSignStatus==='Signed'?'#4ade80':'#fbbf24'}}>eSign status: {form.eSignStatus}</p>}
    </div>
  )
}

// ── Location verification block ─────────────────────────────────────────
// Shared by the Individual and Organisation Documents steps.
function LocationVerificationBlock({ form, reqLocation }: { form: IndividualForm|OrgForm; reqLocation: () => void }) {
  return (
    <div>
      <SL>Location Verification</SL>
      <div className="rounded-lg border border-[#293545] bg-[#0b1017] p-5">
        <p className="mb-3 text-sm text-[#8c9bab]">Grant location access to confirm this onboarding is happening live.</p>
        <button type="button" onClick={reqLocation} disabled={form.locationChecking} className={BTN_PRIMARY}>
          <LocateFixed size={16}/>{form.locationChecking?'Checking…':'Verify System Is Live'}
        </button>
        {form.locationVerified && (
          <div className="mt-4 space-y-3 rounded-lg border border-green-900/40 bg-green-950/20 p-4">
            {/* Verification Status */}
            <div className="flex items-center gap-2 text-sm font-semibold text-green-400">
              <MapPin size={15} />
              Location Verified
            </div>

            {/* Address */}
            {(form.locationAddressLine1 ||
              form.locationAddressCity ||
              form.locationAddressDistrict ||
              form.locationAddressState ||
              form.locationAddressPincode ||
              form.locationAddressCountry) && (
              <div>
                <p className="text-xs font-medium text-[#71839a]">
                  Verified Address
                </p>

                <p className="mt-1 text-sm text-[#d7dee8]">
                  {[
                    form.locationAddressLine1,
                    form.locationAddressCity,
                    form.locationAddressDistrict,
                    form.locationAddressState,
                    form.locationAddressPincode,
                    form.locationAddressCountry,
                  ]
                    .filter(Boolean)
                    .join(', ')}
                </p>
              </div>
            )}

            {/* Coordinates */}
            <div>
              <p className="text-xs font-medium text-[#71839a]">
                GPS Coordinates
              </p>

              <p className="mt-1 text-sm text-[#d7dee8]">
                Latitude: {form.locationLat?.toFixed(6)}
                <br />
                Longitude: {form.locationLng?.toFixed(6)}
              </p>
            </div>

            {/* Date & Time */}
            {form.locationCheckedAt && (
              <div>
                <p className="text-xs font-medium text-[#71839a]">
                  Verified On
                </p>

                <p className="mt-1 text-sm text-[#d7dee8]">
                  {new Date(form.locationCheckedAt).toLocaleString('en-IN', {
                    dateStyle: 'medium',
                    timeStyle: 'medium',
                  })}
                </p>
              </div>
            )}
          </div>
        )}
        {form.locationError&&<p className="mt-3 text-sm text-red-400">{form.locationError}</p>}
      </div>
    </div>
  )
}

// ── Linked-customer identity summary ────────────────────────────────────
// Shared by Key Persons, Beneficial Owners and Authorized Signatories in
// OrgSteps — the read-only grid shown once a row is linked to an existing
// customer record. Signatories don't show DOB/Gender, so that pair is
// optional.
function LinkedCustomerSummary({ linked, includeDobGender=true }: { linked: Customer; includeDobGender?: boolean }) {
  const rows: [string,string][] = [
    ['Name', linked.name],
    ['PAN', linked.pan],
    ['Aadhaar', maskAadhaar(linked.aadhaar)],
    ...(includeDobGender ? ([['DOB',linked.dob],['Gender',linked.gender??'—']] as [string,string][]) : []),
    ['Mobile', linked.mobile],
    ['Email', linked.email],
  ]
  return (
    <div className="grid grid-cols-2 gap-x-6 gap-y-1 rounded-lg border border-[#293545] bg-[#0b1017] p-4 text-sm md:grid-cols-3">
      {rows.map(([l,v])=>(
        <div key={l}><span className="text-xs text-[#71839a]">{l}: </span><span className="font-medium text-white">{v}</span></div>
      ))}
    </div>
  )
}

// ═════════════════════════════════════════════════════════════════════════════
// INDIVIDUAL FORM
// Employment Type and Occupation Type used to be two separate dropdowns asking
// the same question — consolidated into ONE field (labelled "Employment Type"
// in the UI, backed by the existing 10-value OccupationType) that drives a
// fully conditional set of sub-fields per type. Education fields, Rental
// Income and Agricultural Income have been removed entirely. Branch Name /
// Branch ID / IFSC now live in Basic Info. Holding Type / Single / Joint has
// been removed. Documents now support multiple uploads instead of one slot
// per type.
// ═════════════════════════════════════════════════════════════════════════════
interface IndividualForm {
  source:CustomerSource; registeredBranch:string; consumerAppCustomerId:string
  bankName:string; branchName:string; branchIdCode:string; ifscCode:string
  fullName:string; firstName:string; middleName:string; lastName:string; dob:string; gender:Gender|''; pan:string; aadhaar:string
  memberId:string; membershipNumber:string; maritalStatus:MaritalStatus|''
  fatherSpouseName:string; nationality:string; residentialStatus:ResidentialStatus|''; numberOfDependents:string
  mobile:string; alternateMobile:string; email:string
  currentAddress:AddressState; permanentAddress:AddressState; permanentSameAsCurrent:boolean

  // ── Employment Type (single field) + full conditional set ──
  occupationType:OccupationType|''
  // Salaried Employee / Government Employee (shared fields, contextual labels)
  employerName:string; employeeId:string; designation:string; department:string
  employmentStartDate:string; salaryAccountBank:string; existingEmployerLoans:string; retirementDate:string

  // Self-Employed
  practiceName:string; natureOfWork:string; selfEmployedStartDate:string
  // Professional
  profession:Profession|''; practiceOrgName:string; yearsInProfession:string
  // Farmer / Agriculturist
  agricultureType:AgricultureType|''; landOwnershipType:LandOwnershipType|''; landArea:string; landAreaUnit:LandAreaUnit|''; yearsInAgriculture:string
  // Student
  institutionName:string; courseProgram:string; expectedGraduationYear:string
  // Retired / Pensioner
  previousOccupation:string; previousEmployer:string; pensionType:PensionType|''
  // Other
  occupationDescription:string

  sourceOfIncome:IncomeSource|''
  annualIncome:string; monthlyNetIncome:string; otherMonthlyIncome:string
  ckycNumber:string
  documents: DocRow[]
  signatureFileName:string; signatureFileUrl:string; signatureFile?:File; eSignStatus:ESignStatus
  locationVerified:boolean; locationLat:number|null; locationLng:number|null
  locationCheckedAt:string; locationError:string; locationChecking:boolean
  locationAddressLine1:string; locationAddressCity:string; locationAddressDistrict:string; locationAddressState:string; locationAddressPincode:string; locationAddressCountry:string
  nomineeName:string; nomineeRelationship:NomineeRelationship|''
}
// Fields that only make sense for ONE Employment/Occupation Type. Cleared the
// instant the user picks a different type, so a stale value from a previous
// selection can never be validated or submitted.
const OCCUPATION_CONDITIONAL_FIELDS: (keyof IndividualForm)[] = [
  'employerName','employeeId','designation','department','employmentStartDate',
  'salaryAccountBank','existingEmployerLoans','retirementDate',
  'practiceName','natureOfWork','selfEmployedStartDate',
  'profession','practiceOrgName','yearsInProfession',
  'agricultureType','landOwnershipType','landArea','landAreaUnit','yearsInAgriculture',
  'institutionName','courseProgram','expectedGraduationYear',
  'previousOccupation','previousEmployer','pensionType',
  'occupationDescription',
]
const emptyInd: IndividualForm = {
  source:'Branch', registeredBranch:'', consumerAppCustomerId:'',
  bankName:'', branchName:'', branchIdCode:'', ifscCode:'',
  fullName:'', firstName:'', middleName:'', lastName:'', dob:'', gender:'', pan:'', aadhaar:'',
  memberId:'', membershipNumber:'', maritalStatus:'', fatherSpouseName:'',
  nationality:'Indian', residentialStatus:'', numberOfDependents:'',
  mobile:'', alternateMobile:'', email:'',
  currentAddress:{...emptyAddress}, permanentAddress:{...emptyAddress}, permanentSameAsCurrent:true,
  occupationType:'',
  employerName:'', employeeId:'', designation:'', department:'',
  employmentStartDate:'', salaryAccountBank:'', existingEmployerLoans:'', retirementDate:'',
  practiceName:'', natureOfWork:'', selfEmployedStartDate:'',
  profession:'', practiceOrgName:'', yearsInProfession:'',
  agricultureType:'', landOwnershipType:'', landArea:'', landAreaUnit:'', yearsInAgriculture:'',
  institutionName:'', courseProgram:'', expectedGraduationYear:'',
  previousOccupation:'', previousEmployer:'', pensionType:'',
  occupationDescription:'',
  sourceOfIncome:'',
  annualIncome:'', monthlyNetIncome:'', otherMonthlyIncome:'',
  ckycNumber:'',
  documents: [],
  signatureFileName:'', signatureFileUrl:'', signatureFile:undefined, eSignStatus:'Not Started',
  locationVerified:false, locationLat:null, locationLng:null,
  locationCheckedAt:'', locationError:'', locationChecking:false,
  locationAddressLine1:'', locationAddressCity:'', locationAddressDistrict:'', locationAddressState:'', locationAddressPincode:'', locationAddressCountry:'',
  nomineeName:'', nomineeRelationship:'',
}

// ═════════════════════════════════════════════════════════════════════════════
// ORGANISATION FORM — Branch Name/ID/IFSC now in Entity Details (Basic Info
// equivalent). Bank Account Details block, Account Operation Type
// (Single/Joint/etc.) and Compliance step removed entirely. Documents now
// support multiple uploads.
// ═════════════════════════════════════════════════════════════════════════════
interface OrgForm {
  source:CustomerSource; registeredBranch:string; consumerAppCustomerId:string
  bankName:string;branchName:string; branchIdCode:string; ifscCode:string
  entityName:string; tradeName:string; constitution:OrgConstitution|''
  incorporationDate:string; countryOfIncorporation:string; stateOfRegistration:string
  yearsInBusiness:string; numberOfEmployees:string
  pan:string; gstin:string; cin:string; llpin:string; tanNumber:string; mcaRegistrationNo:string; udyamRegistrationNo:string
  primaryContactName:string; primaryContactDesignation:string; mobile:string; email:string
  registeredAddress:AddressState; operatingAddress:AddressState; operatingSameAsRegistered:boolean
  industryType:string; subIndustry:string; productsServices:string; operatingLocations:string; businessDescription:string
  annualTurnover:string; annualRevenue:string; annualProfit:string; netWorth:string; existingDebt:string
  ckycNumber:string
  keyPersons:KeyPersonRow[]
  beneficialOwners:BeneficialOwnerRow[]
  authorizedSignatories:SignatoryRow[]
  documents: DocRow[]
  signatureFileName:string; signatureFileUrl:string; signatureFile?:File; eSignStatus:ESignStatus
  locationVerified:boolean; locationLat:number|null; locationLng:number|null
  locationCheckedAt:string; locationError:string; locationChecking:boolean
  locationAddressLine1:string; locationAddressCity:string; locationAddressDistrict:string; locationAddressState:string; locationAddressPincode:string; locationAddressCountry:string
}
const emptyOrg: OrgForm = {
  source:'Branch', registeredBranch:'', consumerAppCustomerId:'',
  bankName:'',branchName:'', branchIdCode:'', ifscCode:'',
  entityName:'', tradeName:'', constitution:'', incorporationDate:'',
  countryOfIncorporation:'India', stateOfRegistration:'', yearsInBusiness:'', numberOfEmployees:'',
  pan:'', gstin:'', cin:'', llpin:'', tanNumber:'', mcaRegistrationNo:'', udyamRegistrationNo:'',
  primaryContactName:'', primaryContactDesignation:'', mobile:'', email:'',
  registeredAddress:{...emptyAddress}, operatingAddress:{...emptyAddress}, operatingSameAsRegistered:true,
  industryType:'', subIndustry:'', productsServices:'', operatingLocations:'', businessDescription:'',
  annualTurnover:'', annualRevenue:'', annualProfit:'', netWorth:'', existingDebt:'',
  ckycNumber:'',
  keyPersons:[mkKP()],
  beneficialOwners:[mkBO()],
  authorizedSignatories:[mkSig()],
  documents: [],
  signatureFileName:'', signatureFileUrl:'', signatureFile:undefined, eSignStatus:'Not Started',
  locationVerified:false, locationLat:null, locationLng:null,
  locationCheckedAt:'', locationError:'', locationChecking:false,
  locationAddressLine1:'', locationAddressCity:'', locationAddressDistrict:'', locationAddressState:'', locationAddressPincode:'', locationAddressCountry:'',
}

interface CustomerCreationProps {
  onCustomerCreated?: (c: Customer) => void
  onViewCustomer?: (id: string) => void
  onCreateApplicationFor?: (c: { id:string; name:string; pan:string; mobile:string; email:string }) => void
}

const INDIVIDUAL_STEPS = ['Basic Info','Personal Details','Contact & Address','Employment & Income','KYC Details','Documents','Review']
const ORG_STEPS = ['Entity Details','Registration & Tax','Contact & Address','Business Info','Financial & KYC','Key Persons','Documents','Review']

export default function CustomerCreation({ onCustomerCreated, onViewCustomer, onCreateApplicationFor }: CustomerCreationProps) {
  const dispatch = useAppDispatch()
  const customers = useAppSelector(s => s.customers.items)

  const [customerType, setCustomerType] = useState<CustomerType>('Individual')
  const [step, setStep] = useState(1)
  const [indForm, setIndForm] = useState<IndividualForm>(emptyInd)
  const [orgForm, setOrgForm] = useState<OrgForm>(emptyOrg)
  const [errors, setErrors] = useState<Record<string,string>>({})
  const [createdCustomer, setCreatedCustomer] = useState<Customer|null>(null)
  const [creationWarning, setCreationWarning] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState('')
  const [branches, setBranches] = useState<Branch[]>([])
  const [branchesLoading, setBranchesLoading] = useState(false)
  const [branchesError, setBranchesError] = useState('')
  const [branchApiPopup, setBranchApiPopup] = useState(false)

  useEffect(() => {
    let cancelled = false

    async function loadBranches() {
      setBranchesLoading(true)
      setBranchesError('')
      try {
        const data = await getBranches()
        if (!cancelled) setBranches(data)
      } catch (err) {
        if (!cancelled) {
          setBranchesError(err instanceof Error ? err.message : 'Could not load branches.')
          setBranches([])
          setBranchApiPopup(true)
        }
      } finally {
        if (!cancelled) setBranchesLoading(false)
      }
    }

    void loadBranches()
    return () => { cancelled = true }
  }, [])

  const isOrg = customerType === 'Organisation'
  const STEPS = isOrg ? ORG_STEPS : INDIVIDUAL_STEPS
  const LAST = STEPS.length

  function setInd<K extends keyof IndividualForm>(k:K, v:IndividualForm[K]) { setIndForm(p=>({...p,[k]:v})); setErrors(p=>({...p,[k]:''})) }
  function resetIndField<K extends keyof IndividualForm>(obj: IndividualForm, key: K): IndividualForm { return { ...obj, [key]: emptyInd[key] } }
  // Switching Employment/Occupation Type clears every field that belonged to
  // the previously-selected type, so stale data never gets validated or submitted.
  function setOccupationType(next: OccupationType) {
    setIndForm(p => {
      const cleared = OCCUPATION_CONDITIONAL_FIELDS.reduce((acc, field) => resetIndField(acc, field), p)
      return { ...cleared, occupationType: next }
    })
    setErrors(p => { const e={...p}; for(const f of OCCUPATION_CONDITIONAL_FIELDS) delete e[f as string]; return e })
  }
  function setIndCur(patch:Partial<AddressState>) {
    setIndForm(p=>{ const cur={...p.currentAddress,...patch}; return {...p,currentAddress:cur,permanentAddress:p.permanentSameAsCurrent?{...cur}:p.permanentAddress} })
    setErrors(p=>({...p,...Object.fromEntries(Object.keys(patch).map(k=>[`cur_${k}`,'']))}))
  }
  function setIndPerm(patch:Partial<AddressState>) { setIndForm(p=>({...p,permanentAddress:{...p.permanentAddress,...patch}})) }
  function togglePermSame(same:boolean) { setIndForm(p=>({...p,permanentSameAsCurrent:same,permanentAddress:same?{...p.currentAddress}:p.permanentAddress})) }
  function addIndDoc(docType:string, file:File) { setIndForm(p=>({...p, documents:[...p.documents,{...mkDoc(),docType,fileName:file.name,fileUrl:URL.createObjectURL(file),file}]})); setErrors(p=>({...p,documents:''})) }
  function removeIndDoc(id:string) { setIndForm(p=>({...p, documents:p.documents.filter(d=>d.id!==id)})) }

  function setOrg<K extends keyof OrgForm>(k:K, v:OrgForm[K]) { setOrgForm(p=>({...p,[k]:v})); setErrors(p=>({...p,[k]:''})) }
  function setOrgReg(patch:Partial<AddressState>) {
    setOrgForm(p=>{ const reg={...p.registeredAddress,...patch}; return {...p,registeredAddress:reg,operatingAddress:p.operatingSameAsRegistered?{...reg}:p.operatingAddress} })
    setErrors(p=>({...p,...Object.fromEntries(Object.keys(patch).map(k=>[`reg_${k}`,'']))}))
  }
  function setOrgOp(patch:Partial<AddressState>) { setOrgForm(p=>({...p,operatingAddress:{...p.operatingAddress,...patch}})) }
  function toggleOpSame(same:boolean) { setOrgForm(p=>({...p,operatingSameAsRegistered:same,operatingAddress:same?{...p.registeredAddress}:p.operatingAddress})) }
  function addOrgDoc(docType:string, file:File) { setOrgForm(p=>({...p, documents:[...p.documents,{...mkDoc(),docType,fileName:file.name,fileUrl:URL.createObjectURL(file),file}]})); setErrors(p=>({...p,documents:''})) }
  function removeOrgDoc(id:string) { setOrgForm(p=>({...p, documents:p.documents.filter(d=>d.id!==id)})) }

  function updKP(i:number, p:Partial<KeyPersonRow>) { setOrgForm(f=>({...f,keyPersons:f.keyPersons.map((r,idx)=>idx===i?{...r,...p}:r)})) }
  function updBO(i:number, p:Partial<OrgForm['beneficialOwners'][0]>) { setOrgForm(f=>({...f,beneficialOwners:f.beneficialOwners.map((r,idx)=>idx===i?{...r,...p}:r)})) }
  function updSig(i:number, p:Partial<SignatoryRow>) { setOrgForm(f=>({...f,authorizedSignatories:f.authorizedSignatories.map((r,idx)=>idx===i?{...r,...p}:r)})) }

  function reqLocation() {
    if (!('geolocation' in navigator)) { isOrg?setOrg('locationError','Not supported'):setInd('locationError','Not supported'); return }
    isOrg?setOrg('locationChecking',true):setInd('locationChecking',true)
    navigator.geolocation.getCurrentPosition(
      async pos => { 
        // Get coordinates
        const lat = pos.coords.latitude
        const lng = pos.coords.longitude
        
        // Capture GPS first; reverse-geocoding is best-effort and must never
        // block or prevent the location verification state from being saved.
        let address: Awaited<ReturnType<typeof reverseGeocodeLocation>> = null
        let addressLookupFailed = false
        try {
          address = await reverseGeocodeLocation(lat, lng)
          addressLookupFailed = !address
        } catch {
          addressLookupFailed = true
        }

        const p = {
          locationChecking:false,
          locationVerified:true,
          locationLat:lat,
          locationLng:lng,
          locationCheckedAt:new Date().toISOString(),
          locationError:addressLookupFailed ? 'GPS location verified; address lookup unavailable.' : '',
          // Store address components when reverse geocoding is available.
          // If offline/unavailable, the captured coordinates remain valid.
          locationAddressLine1: address?.line1 || '',
          locationAddressCity: address?.city || '',
          locationAddressDistrict: address?.district || '',
          locationAddressState: address?.state || '',
          locationAddressPincode: address?.pincode || '',
          locationAddressCountry: address?.country || 'India',
        }
        isOrg?setOrgForm(f=>({...f,...p})):setIndForm(f=>({...f,...p}))
      },
      err => { const p={locationChecking:false,locationVerified:false,locationError:err.message||'Denied'}; isOrg?setOrgForm(f=>({...f,...p})):setIndForm(f=>({...f,...p})) },
      {enableHighAccuracy:true,timeout:10000}
    )
  }

  // ─────────────────────────────────────────────────────────────────────────
  // VALIDATION — every required field is enforced; duplicate PAN/Aadhaar/
  // Member ID/Membership Number/Mobile/Email are checked live and BLOCK
  // progression (not a bypassable warning). Occupation-conditional fields
  // are only ever validated when that occupation is the one selected.
  // ─────────────────────────────────────────────────────────────────────────
  function validateInd(n:number):boolean {
    const e:Record<string,string>={}, f=indForm
    if(n===1){
      if(f.source==='Branch'){
        if(!f.registeredBranch) e.registeredBranch='Branch is required'
        if(!f.bankName?.trim()) e.bankName='Bank Name is required'
        if(!f.branchName?.trim()) e.branchName='Branch Name is required'
        if(!f.branchIdCode?.trim()) e.branchIdCode='Branch ID is required'
        if(!f.ifscCode?.trim()) e.ifscCode='IFSC Code is required'
        else if(!validateIFSC(f.ifscCode)) e.ifscCode='Invalid IFSC format (e.g. HDFC0001234)'
      } else if(!f.consumerAppCustomerId.trim()) e.consumerAppCustomerId='Consumer App Customer ID is required'
      if(!f.fullName.trim()) e.fullName='Full name is required'
      if(!f.dob) e.dob='Date of birth is required'
      else if(new Date(f.dob)>new Date(Date.now()-18*365.25*86400000)) e.dob='Must be at least 18 years old'
      if(!f.pan.trim()) e.pan='PAN is required'
      else if(!validatePAN(f.pan)) e.pan='Invalid PAN (e.g. ABCDE1234F)'
      else applyDuplicateCheck(e,customers,'pan',f.pan,'pan','PAN')
      if(!f.aadhaar.trim()) e.aadhaar='Aadhaar is required'
      else if(!validateAadhaar(f.aadhaar)) e.aadhaar='Invalid Aadhaar format'
      else applyDuplicateCheck(e,customers,'aadhaar',f.aadhaar,'aadhaar','Aadhaar')
    }
    if(n===2){
      if(f.memberId.trim()) applyDuplicateCheck(e,customers,'memberId',f.memberId,'memberId','Member ID')
      if(f.membershipNumber.trim()) applyDuplicateCheck(e,customers,'membershipNumber',f.membershipNumber,'membershipNumber','Membership Number')
      if(f.numberOfDependents && (isNaN(Number(f.numberOfDependents))||Number(f.numberOfDependents)<0)) e.numberOfDependents='Enter a valid number'
    }
    if(n===3){
      if(!f.mobile.trim()) e.mobile='Mobile is required'
      else if(!validateMobile(f.mobile)) e.mobile='Enter a valid 10-digit mobile number'
      else applyDuplicateCheck(e,customers,'mobile',f.mobile,'mobile','mobile number')
      if(f.alternateMobile&&!validateMobile(f.alternateMobile)) e.alternateMobile='Enter a valid 10-digit mobile number'
      if(!f.email.trim()) e.email='Email is required'
      else if(!validateEmail(f.email)) e.email='Invalid email format'
      else applyDuplicateCheck(e,customers,'email',f.email,'email','email')
      if(!f.currentAddress.line1.trim()) e.cur_line1='Address line 1 is required'
      if(!f.currentAddress.city.trim()) e.cur_city='City is required'
      if(!f.currentAddress.district.trim()) e.cur_district='District is required'
      if(!f.currentAddress.pincode.trim()) e.cur_pincode='PIN code is required'
      else if(!validatePincode(f.currentAddress.pincode)) e.cur_pincode='PIN code must be 6 digits'
      if(!f.permanentSameAsCurrent){
        if(!f.permanentAddress.line1.trim()) e.perm_line1='Address line 1 is required'
        if(!f.permanentAddress.city.trim()) e.perm_city='City is required'
        if(!f.permanentAddress.district.trim()) e.perm_district='District is required'
        if(!f.permanentAddress.pincode.trim()) e.perm_pincode='PIN code is required'
        else if(!validatePincode(f.permanentAddress.pincode)) e.perm_pincode='PIN code must be 6 digits'
      }
    }
    if(n===4){
      if(!f.occupationType) e.occupationType='Employment Type is required'
      if(f.occupationType==='Salaried Employee'||f.occupationType==='Government Employee'){
        if(!f.employerName.trim()) e.employerName = f.occupationType==='Government Employee' ? 'Department / Organisation Name is required' : 'Employer Name is required'
        if(!f.designation.trim()) e.designation='Designation is required'
      }
      if(f.occupationType==='Self-Employed'){
        if(!f.practiceName.trim()) e.practiceName='Business / Practice Name is required'
        if(!f.natureOfWork.trim()) e.natureOfWork='Nature of Work is required'
      }
      if(f.occupationType==='Professional' && !f.profession) e.profession='Profession is required'
      if(f.occupationType==='Farmer / Agriculturist'){
        if(!f.agricultureType) e.agricultureType='Type of Agriculture is required'
        if(!f.landOwnershipType) e.landOwnershipType='Land Ownership / Type is required'
        if(!f.landArea.trim()) e.landArea='Area of Land is required'
        else if(isNaN(Number(f.landArea))||Number(f.landArea)<0) e.landArea='Enter a valid area'
        if(!f.landAreaUnit) e.landAreaUnit='Land Area Unit is required'
      }
      if(f.occupationType==='Student'){
        if(!f.institutionName.trim()) e.institutionName='Institution Name is required'
        if(!f.courseProgram.trim()) e.courseProgram='Course / Program is required'
      }
      if(f.occupationType==='Retired / Pensioner' && !f.previousOccupation.trim()) e.previousOccupation='Previous Occupation is required'
      if(f.occupationType==='Other' && !f.occupationDescription.trim()) e.occupationDescription='Occupation Description is required'
      if(!f.monthlyNetIncome.trim()) e.monthlyNetIncome='Monthly net income is required'
      else if(isNaN(Number(f.monthlyNetIncome))||Number(f.monthlyNetIncome)<0) e.monthlyNetIncome='Enter a valid amount'
      if(!f.sourceOfIncome) e.sourceOfIncome='Source of Income is required'
      if(!f.annualIncome.trim()) e.annualIncome='Annual Income is required'
      else if(isNaN(Number(f.annualIncome))||Number(f.annualIncome)<0) e.annualIncome='Enter a valid amount'
    }
    if(n===5){
      if(!f.nomineeName.trim()) e.nomineeName='Nominee Name is required'
      if(!f.nomineeRelationship) e.nomineeRelationship='Nominee Relationship is required'
    }
    if(n===6){
      const hasIdentity = f.documents.some(d=>d.docType==='Identity Proof')
      const hasAddress = f.documents.some(d=>d.docType==='Address Proof')
      if(!hasIdentity || !hasAddress) e.documents='Identity Proof and Address Proof are both required — add them below'
    }
    setErrors(e); return Object.keys(e).length===0
  }

  function validateOrg(n:number):boolean {
    const e:Record<string,string>={}, f=orgForm
    if(n===1){
      if(f.source==='Branch'){
        if(!f.registeredBranch) e.registeredBranch='Branch is required'
        if(!f.bankName?.trim()) e.bankName='Bank Name is required'
        if(!f.branchName?.trim()) e.branchName='Branch Name is required'
        if(!f.branchIdCode?.trim()) e.branchIdCode='Branch ID is required'
        if(!f.ifscCode?.trim()) e.ifscCode='IFSC Code is required'
        else if(!validateIFSC(f.ifscCode)) e.ifscCode='Invalid IFSC format (e.g. HDFC0001234)'
      } else if(!f.consumerAppCustomerId.trim()) e.consumerAppCustomerId='Consumer App Customer ID is required'
      if(!f.entityName.trim()) e.entityName='Entity name is required'
      if(!f.constitution) e.constitution='Constitution is required'
      if(!f.incorporationDate) e.incorporationDate='Incorporation date is required'
      else if(new Date(f.incorporationDate)>new Date()) e.incorporationDate='Cannot be a future date'
    }
    if(n===2){
      if(!f.pan.trim()) e.pan='Entity PAN is required'
      else if(!validatePAN(f.pan)) e.pan='Invalid PAN format'
      else applyDuplicateCheck(e,customers,'pan',f.pan,'pan','PAN')
      if(!f.mcaRegistrationNo.trim()) e.mcaRegistrationNo='MCA registration number is required'
      else if(!validateMCARegistrationNo(f.mcaRegistrationNo)) e.mcaRegistrationNo='Must be exactly 21 characters'
      if(f.gstin&&!validateGSTIN(f.gstin)) e.gstin='Invalid GSTIN format'
    }
    if(n===3){
      if(!f.primaryContactName.trim()) e.primaryContactName='Contact name is required'
      if(!f.mobile.trim()) e.mobile='Mobile is required'
      else if(!validateMobile(f.mobile)) e.mobile='Enter a valid 10-digit mobile number'
      else applyDuplicateCheck(e,customers,'mobile',f.mobile,'mobile','mobile number')
      if(!f.email.trim()) e.email='Email is required'
      else if(!validateEmail(f.email)) e.email='Invalid email format'
      else applyDuplicateCheck(e,customers,'email',f.email,'email','email')
      if(!f.registeredAddress.line1.trim()) e.reg_line1='Address line 1 is required'
      if(!f.registeredAddress.city.trim()) e.reg_city='City is required'
      if(!f.registeredAddress.district.trim()) e.reg_district='District is required'
      if(!f.registeredAddress.pincode.trim()) e.reg_pincode='PIN code is required'
      else if(!validatePincode(f.registeredAddress.pincode)) e.reg_pincode='PIN code must be 6 digits'
      if(!f.operatingSameAsRegistered){
        if(!f.operatingAddress.line1.trim()) e.op_line1='Address line 1 is required'
        if(!f.operatingAddress.city.trim()) e.op_city='City is required'
        if(!f.operatingAddress.district.trim()) e.op_district='District is required'
        if(!f.operatingAddress.pincode.trim()) e.op_pincode='PIN code is required'
        else if(!validatePincode(f.operatingAddress.pincode)) e.op_pincode='PIN code must be 6 digits'
      }
    }
    if(n===4){ if(!f.industryType) e.industryType='Industry type is required' }
    if(n===5){
      if(!f.annualTurnover.trim()) e.annualTurnover='Annual turnover is required'
      else if(isNaN(Number(f.annualTurnover))||Number(f.annualTurnover)<0) e.annualTurnover='Enter a valid amount'
    }
    if(n===6){
      // ── Key Persons ──────────────────────────────────────────────────────
      const activePersons=f.keyPersons.filter(k=>k.name.trim()||findCustomerByIdOrPan(customers,k.existingCustomerId))
      if(activePersons.length===0) e.keyPersons='At least one Key Person is required'
      else {
        for(const k of activePersons){
          const linked=findCustomerByIdOrPan(customers,k.existingCustomerId)
          if(!k.role) { e.keyPersons='Role is required for every Key Person'; break }
          if(/director/i.test(k.role) && !k.din.trim()) { e.keyPersons='DIN is required for every Key Person with role Director'; break }
          if(!linked){
            if(!k.pan.trim()||!validatePAN(k.pan)) { e.keyPersons='A valid PAN is required for every Key Person not linked to an existing customer'; break }
            if(!k.aadhaar.trim()||!validateAadhaar(k.aadhaar)) { e.keyPersons='A valid Aadhaar is required for every Key Person not linked to an existing customer'; break }
            if(!k.mobile.trim()||!validateMobile(k.mobile)) { e.keyPersons='A valid mobile number is required for every Key Person not linked to an existing customer'; break }
            if(!k.email.trim()||!validateEmail(k.email)) { e.keyPersons='A valid email is required for every Key Person not linked to an existing customer'; break }
          }
        }
      }
      // ── Beneficial Owners / UBO ──────────────────────────────────────────
      // Decision: this section stays a strict UBO disclosure (RBI Master
      // Direction: anyone with ≥ ownership or effective control), not a
      // full shareholding/cap-table register — so ownership % across rows is
      // NOT required to sum to 100%. Below-threshold disclosures are flagged
      // to the user as a non-blocking note in the UI instead (see OrgSteps).
      const activeOwners=f.beneficialOwners.filter(b=>b.name.trim()||findCustomerByIdOrPan(customers,b.existingCustomerId))
      if(activeOwners.length===0) e.beneficialOwners='At least one Beneficial Owner is required'
      else {
        for(const b of activeOwners){
          const linked=findCustomerByIdOrPan(customers,b.existingCustomerId)
          if(!b.natureOfControl) { e.beneficialOwners='Nature of Control is required for every Beneficial Owner'; break }
          if(!linked){
            if(!b.panOrId.trim()||!validatePAN(b.panOrId)) { e.beneficialOwners='A valid PAN is required for every Beneficial Owner not linked to an existing customer'; break }
            if(!b.aadhaar.trim()||!validateAadhaar(b.aadhaar)) { e.beneficialOwners='A valid Aadhaar is required for every Beneficial Owner not linked to an existing customer'; break }
          }
          if(!b.sharePercentage && !b.controlPercentage) { e.beneficialOwners='Enter an Ownership % or Control % for every Beneficial Owner'; break }
        }
      }
      // ── Authorized Signatories ────────────────────────────────────────────
      const activeSignatories=f.authorizedSignatories.filter(s=>s.name.trim()||findCustomerByIdOrPan(customers,s.existingCustomerId))
      for(const s of activeSignatories){
        const linked=findCustomerByIdOrPan(customers,s.existingCustomerId)
        if(!linked){
          if(!s.pan.trim()||!validatePAN(s.pan)) { e.authorizedSignatories='A valid PAN is required for every Authorized Signatory not linked to an existing customer'; break }
          if(!s.mobile.trim()||!validateMobile(s.mobile)) { e.authorizedSignatories='A valid mobile number is required for every Authorized Signatory not linked to an existing customer'; break }
        }
      }
    }
    if(n===7){
      const hasPan=f.documents.some(d=>d.docType==='Entity PAN')
      const hasCert=f.documents.some(d=>d.docType==='Certificate of Incorporation')
      if(!hasPan || !hasCert) e.documents='Entity PAN and Certificate of Incorporation are both required — add them below'
    }
    setErrors(e); return Object.keys(e).length===0
  }

  function handleNext() {
    const ok = isOrg ? validateOrg(step) : validateInd(step)
    if(!ok) return
    setStep(s=>Math.min(LAST,s+1))
  }
  function handleBack() { setStep(s=>Math.max(1,s-1)) }
  function changeType(t:CustomerType) { setCustomerType(t); setStep(1); setErrors({}) }

  function addrToCA(a:AddressState, type:AddressType): CustomerAddress {
    return { type, line1:a.line1.trim(), line2:a.line2.trim()||undefined, landmark:a.landmark.trim()||undefined, city:a.city.trim(), district:a.district.trim()||undefined, state:a.state, country:a.country, pincode:a.pincode.trim(), residenceType:a.residenceType||undefined, yearsAtAddress:a.yearsAtAddress?Number(a.yearsAtAddress):undefined, ownershipType:a.ownershipType||undefined }
  }
  function docsToRecords(id:string, docs:DocRow[]) {
    const now = new Date().toISOString().slice(0,10)
    return docs.map((d,i)=>({
      id:`${id}-DOC-${i+1}`,
      customerId:id,
      type:d.docType,
      originalFileName:d.fileName,
      contentType:d.file?.type || 'application/octet-stream',
      fileSize:d.file?.size || 0,
      status:'Pending' as const,
      uploadedDate:now,
      reference:d.id,
      fileUrl:d.fileUrl || undefined,
    }))
  }

  // The signature/eSign upload isn't collected through DocumentUploader, but
  // needs to reach the backend in the exact same shape as every other
  // customer document — not just flip the eSignStatus flag locally. Only
  // wraps it when a real uploaded file exists (skipped for the "Request
  // eSign" placeholder flow, which has no file to send).
  function buildSignatureDocRow(f: { signatureFileName:string; signatureFileUrl:string; signatureFile?:File }): DocRow[] {
    if (!f.signatureFile) return []
    return [{
      id: `SIGNATURE-${Date.now()}`,
      docType: 'Signature',
      fileName: f.signatureFileName,
      fileUrl: f.signatureFileUrl,
      file: f.signatureFile,
    }]
  }

  // Builds the Key Persons / Beneficial Owners / Authorized Signatories
  // arrays for submission. Shared by both the live-API path and the
  // offline-fallback path below so the "linked → use the existing
  // customer's identity fields, don't duplicate them" rule is applied
  // consistently in exactly one place.
  function buildOrgRelationships(f: OrgForm) {
    const kps: KeyPerson[] = f.keyPersons
      .filter(k=>k.name.trim()||findCustomerByIdOrPan(customers,k.existingCustomerId))
      .map(k=>{
        const linked=findCustomerByIdOrPan(customers,k.existingCustomerId)
        return {
          personId:k.personId,
          existingCustomerId:linked?.id||undefined,
          name:linked?.name??k.name.trim(),
          role:k.role,
          designation:k.designation||undefined,
          pan:linked?.pan??(k.pan.toUpperCase()||undefined),
          aadhaar:linked?.aadhaar??(k.aadhaar||undefined),
          dob:linked?.dob??(k.dob||undefined),
          gender:(linked?.gender??(k.gender||undefined)) as Gender|undefined,
          nationality:linked?.nationality??(k.nationality||undefined),
          address:linked?linked.address.line1:(k.address||undefined),
          mobile:linked?.mobile??(k.mobile||undefined),
          email:linked?.email??(k.email||undefined),
          din:k.din||undefined,
          ownershipPercentage:k.ownershipPercentage?Number(k.ownershipPercentage):undefined,
          dateOfAppointment:k.dateOfAppointment||undefined,
          kycStatus:linked?.kycStatus??'Pending',
        }
      })
    const bos: BeneficialOwnerDetails[] = f.beneficialOwners
      .filter(b=>b.name.trim()||findCustomerByIdOrPan(customers,b.existingCustomerId))
      .map(b=>{
        const linked=findCustomerByIdOrPan(customers,b.existingCustomerId)
        return {
          name:linked?.name??b.name.trim(),
          panOrId:linked?.pan??(b.panOrId.toUpperCase()||undefined),
          aadhaar:linked?.aadhaar??(b.aadhaar||undefined),
          dob:linked?.dob??(b.dob||undefined),
          gender:(linked?.gender??(b.gender||undefined)) as Gender|undefined,
          nationality:linked?.nationality??(b.nationality||undefined),
          address:linked?linked.address.line1:(b.address||undefined),
          mobile:linked?.mobile??(b.mobile||undefined),
          email:linked?.email??(b.email||undefined),
          sharePercentage:b.sharePercentage?Number(b.sharePercentage):undefined,
          controlPercentage:b.controlPercentage?Number(b.controlPercentage):undefined,
          natureOfControl:b.natureOfControl || undefined,
          isPEP:b.isPEP,
          cersaiRegistrationNo:b.cersaiRegistrationNo||undefined,
          kycStatus:linked?.kycStatus??'Pending',
          existingCustomerId:linked?.id||undefined,
        }
      })
    const sigs: AuthorizedSignatory[] = f.authorizedSignatories
      .filter(s=>s.name.trim()||findCustomerByIdOrPan(customers,s.existingCustomerId))
      .map(s=>{
        const linked=findCustomerByIdOrPan(customers,s.existingCustomerId)
        return {
          personId:s.personId,
          existingCustomerId:linked?.id||undefined,
          name:linked?.name??s.name.trim(),
          designation:s.designation||undefined,
          pan:linked?.pan??(s.pan.toUpperCase()||undefined),
          aadhaar:linked?.aadhaar??(s.aadhaar||undefined),
          mobile:linked?.mobile??(s.mobile||undefined),
          email:linked?.email??(s.email||undefined),
          authorityType:s.authorityType||undefined,
          signingAuthority:s.authorityType||undefined,
          scopeOfAuthority:s.scopeOfAuthority||undefined,
          boardResolutionRef:s.boardResolutionRef||undefined,
          effectiveDate:s.effectiveDate||undefined,
          expiryDate:s.expiryDate||undefined,
          kycStatus:linked?.kycStatus??'Pending',
        }
      })
    return { kps, bos, sigs }
  }

  function employmentTypeForOccupation(occupation: OccupationType): EmploymentType {
    switch (occupation) {
      case 'Salaried Employee':
      case 'Government Employee':
        return 'Salaried'
      case 'Self-Employed':
      case 'Farmer / Agriculturist':
        return 'Self-Employed'
      case 'Professional':
        return 'Professional'
      case 'Retired / Pensioner':
        return 'Pensioner'
      case 'Homemaker':
      case 'Student':
      case 'Other':
      default:
        return 'Other'
    }
  }

  async function handleSubmit() {
    setSubmitError(''); setSubmitting(true)
    try {
      let payload: CreateCustomerPayload
      if(!isOrg) {
        const f=indForm
        payload = {
          type:'Individual', status:'Active', source:f.source,
          consumerAppCustomerId:f.source==='Consumer App'?f.consumerAppCustomerId:undefined,
          registeredBranch:f.source==='Branch'?f.registeredBranch:undefined,
          memberId:f.memberId||undefined, membershipNumber:f.membershipNumber||undefined,
          name:f.fullName.trim(), firstName:f.firstName.trim()||undefined, middleName:f.middleName.trim()||undefined, lastName:f.lastName.trim()||undefined, dob:f.dob,
          gender:(f.gender||undefined) as Gender|undefined,
          maritalStatus:(f.maritalStatus||undefined) as MaritalStatus|undefined,
          fatherSpouseName:f.fatherSpouseName||undefined, nationality:f.nationality||undefined,
          residentialStatus:(f.residentialStatus||undefined) as ResidentialStatus|undefined,
          numberOfDependents:f.numberOfDependents?Number(f.numberOfDependents):undefined,
          pan:f.pan.toUpperCase(), aadhaar:f.aadhaar.trim(),
          mobile:f.mobile.trim(), alternateMobile:f.alternateMobile||undefined, email:f.email.trim(),
          address:addrToCA(f.currentAddress,'Current'),
          currentAddress:addrToCA(f.currentAddress,'Current'),
          permanentAddress:addrToCA(f.permanentSameAsCurrent?f.currentAddress:f.permanentAddress,'Permanent'),
          employment:{
            type:employmentTypeForOccupation(f.occupationType as OccupationType),
            employerOrBusinessName:
              f.employerName.trim() ||
              f.practiceName.trim() ||
              f.institutionName.trim() ||
              f.previousEmployer.trim() ||
              f.agricultureType ||
              f.occupationDescription.trim() ||
              f.occupationType,
            designationOrBusinessType:
              f.designation.trim() ||
              f.natureOfWork.trim() ||
              f.profession ||
              f.pensionType ||
              undefined,
            startDate:f.employmentStartDate || f.selfEmployedStartDate || undefined,
            employeeId:f.employeeId.trim()||undefined,
            department:f.department.trim()||undefined,
            salaryAccountBank:f.salaryAccountBank.trim()||undefined,
            retirementDate:f.retirementDate||undefined,
          },
          financial:{
            monthlyNetIncome:Number(f.monthlyNetIncome)||0,
            otherMonthlyIncome:Number(f.otherMonthlyIncome)||0,
            existingMonthlyObligations:0,
          },
          occupationType:(f.occupationType||undefined) as OccupationType|undefined,
          occupationDetails: buildOccupationDetails(f),
          sourceOfIncome:(f.sourceOfIncome||undefined) as IncomeSource|undefined,
          annualIncome:f.annualIncome?Number(f.annualIncome):undefined,
          kycDetails:{ckycNumber:f.ckycNumber||undefined, remarks:'Newly registered.'},
          accountDetails:{bankName:f.bankName, branchName:f.branchName, branchId:f.branchIdCode, ifscCode:f.ifscCode.toUpperCase()},
          nominee: f.nomineeName.trim() ? {name:f.nomineeName.trim(), relationship:f.nomineeRelationship as NomineeRelationship} : undefined,
          eSignStatus:f.signatureFileName?'Signed':'Not Started',
          locationVerification: buildLocationVerification(f),
        }
      } else {
        const f=orgForm
        const { kps, bos, sigs } = buildOrgRelationships(f)
        payload = {
          type:'Organisation', status:'Active', source:f.source,
          consumerAppCustomerId:f.source==='Consumer App'?f.consumerAppCustomerId:undefined,
          registeredBranch:f.source==='Branch'?f.registeredBranch:undefined,
          name:f.entityName.trim(), dob:f.incorporationDate, pan:f.pan.toUpperCase(), aadhaar:'N/A',
          mobile:f.mobile.trim(), email:f.email.trim(),
          address:addrToCA(f.registeredAddress,'Current'),
          currentAddress:addrToCA(f.registeredAddress,'Current'),
          permanentAddress:addrToCA(f.operatingSameAsRegistered?f.registeredAddress:f.operatingAddress,'Permanent'),
          employment:{type:'Business', employerOrBusinessName:f.entityName.trim()},
          financial:{monthlyNetIncome:0, otherMonthlyIncome:0, existingMonthlyObligations:0},
          organisation:{entityName:f.entityName.trim(), primaryContactName:f.primaryContactName||undefined, primaryContactDesignation:f.primaryContactDesignation||undefined, tradeName:f.tradeName||undefined, constitution:f.constitution as OrgConstitution, mcaRegistrationNo:f.mcaRegistrationNo, cin:f.cin||undefined, llpin:f.llpin||undefined, tanNumber:f.tanNumber||undefined, udyamRegistrationNo:f.udyamRegistrationNo||undefined, gstin:f.gstin||undefined, industryType:f.industryType, subIndustry:f.subIndustry||undefined, productsServices:f.productsServices||undefined, operatingLocations:f.operatingLocations||undefined, businessDescription:f.businessDescription||undefined, yearsInBusiness:f.yearsInBusiness?Number(f.yearsInBusiness):undefined, numberOfEmployees:f.numberOfEmployees?Number(f.numberOfEmployees):undefined, annualTurnover:Number(f.annualTurnover)||0, annualRevenue:Number(f.annualRevenue)||0, annualProfit:Number(f.annualProfit)||0, netWorth:Number(f.netWorth)||0, existingDebt:Number(f.existingDebt)||0, countryOfIncorporation:f.countryOfIncorporation||undefined, stateOfRegistration:f.stateOfRegistration||undefined, keyPersons:kps, beneficialOwners:bos, authorizedSignatories:sigs},
          kycDetails:{ckycNumber:f.ckycNumber||undefined, remarks:'Newly registered.'},
          accountDetails:{bankName:f.bankName, branchName:f.branchName, branchId:f.branchIdCode, ifscCode:f.ifscCode.toUpperCase()},
          eSignStatus:f.signatureFileName?'Signed':'Not Started',
          locationVerification: buildLocationVerification(f),
        }
      }
      const created = await createCustomer(payload)
      const id = created.id
      const selectedDocs = [...(isOrg ? orgForm.documents : indForm.documents), ...buildSignatureDocRow(isOrg ? orgForm : indForm)]
      // Keep the selected File objects locally for the upload step, while the
      // customer creation request itself remains JSON-only.
      let failedDocumentUploads = 0
      let firstDocumentUploadError = ''
      if (selectedDocs.length > 0) {
        const uploadResults = await Promise.allSettled(selectedDocs.map(async (doc) => {
          if (!doc.file) {
            throw new Error(`The selected file for document "${doc.docType}" is unavailable. Please select it again.`)
          }
          await uploadCustomerDocument(id, doc.file, {
            docType: doc.docType,
            originalFileName: doc.fileName,
            contentType: doc.file.type || 'application/octet-stream',
            fileSize: doc.file.size,
            reference: doc.id,
          })
        }))
        const failedUploads = uploadResults.filter(
          (result): result is PromiseRejectedResult => result.status === 'rejected'
        )
        failedDocumentUploads = failedUploads.length
        const firstFailure = failedUploads[0]?.reason
        firstDocumentUploadError = firstFailure instanceof Error
          ? firstFailure.message
          : firstFailure
            ? String(firstFailure)
            : ''
      }

      // Refresh the authoritative customer after document uploads so Customer
      // Details receives the backend-generated DOCUMENT_ID, timestamps, user,
      // status and DMS/preview URL.
      const refreshedCreated = await fetchCustomerById(id)
      // Never substitute browser-only blob records when storage failed. They
      // disappear after refresh and falsely imply that a document was saved.
      const finalCreated = refreshedCreated
      CUSTOMERS.push(finalCreated)
      dispatch(customerAdded(finalCreated))
      setCreatedCustomer(finalCreated)
      setCreationWarning(failedDocumentUploads > 0
        ? `Customer created, but ${failedDocumentUploads} document${failedDocumentUploads === 1 ? '' : 's'} could not be uploaded${firstDocumentUploadError ? `: ${firstDocumentUploadError}` : '.'}`
        : '')
      onCustomerCreated?.(finalCreated)
    } catch(err) {
      if(!(err instanceof ApiUnavailableError)) {
        const fieldDetails = err instanceof ApiError && err.fieldErrors?.length
          ? `: ${err.fieldErrors.map(({ field, message }) => `${field} — ${message}`).join('; ')}`
          : ''
        setSubmitError(err instanceof Error ? `${err.message}${fieldDetails}` : 'Could not create the customer.')
        setSubmitting(false); return
      }
      const id = generateLocalId(customerType, customers as Customer[])
      const now = new Date().toISOString().slice(0,10)
      const f=indForm, of=orgForm
      const docs = docsToRecords(id, [...(isOrg?of.documents:f.documents), ...buildSignatureDocRow(isOrg?of:f)])
      const newCustomer: Customer = {
        id, createdAt:now, createdBy:'CURRENT_USER', kycStatus:'Pending', documents:docs,
        activity:[{id:`AC-${id}-1`,date:now,description:`Customer registered via ${isOrg?of.source:f.source}`,actor:'CURRENT_USER'}],
        type:customerType, status:'Active',
        source:isOrg?of.source:f.source,
        consumerAppCustomerId:isOrg?(of.source==='Consumer App'?of.consumerAppCustomerId:undefined):(f.source==='Consumer App'?f.consumerAppCustomerId:undefined),
        registeredBranch:isOrg?(of.source==='Branch'?of.registeredBranch:undefined):(f.source==='Branch'?f.registeredBranch:undefined),
        memberId:!isOrg?(f.memberId||undefined):undefined,
        membershipNumber:!isOrg?(f.membershipNumber||undefined):undefined,
        name:isOrg?of.entityName.trim():f.fullName.trim(),
        firstName:!isOrg?(f.firstName.trim()||undefined):undefined,
        middleName:!isOrg?(f.middleName.trim()||undefined):undefined,
        lastName:!isOrg?(f.lastName.trim()||undefined):undefined,
        dob:isOrg?of.incorporationDate:f.dob,
        gender:!isOrg?((f.gender||undefined) as Gender|undefined):undefined,
        maritalStatus:!isOrg?((f.maritalStatus||undefined) as MaritalStatus|undefined):undefined,
        fatherSpouseName:!isOrg?(f.fatherSpouseName||undefined):undefined,
        nationality:!isOrg?(f.nationality||undefined):undefined,
        residentialStatus:!isOrg?((f.residentialStatus||undefined) as ResidentialStatus|undefined):undefined,
        numberOfDependents:!isOrg?(f.numberOfDependents?Number(f.numberOfDependents):undefined):undefined,
        pan:isOrg?of.pan.toUpperCase():f.pan.toUpperCase(),
        aadhaar:isOrg?'N/A':f.aadhaar.trim(),
        mobile:isOrg?of.mobile.trim():f.mobile.trim(),
        alternateMobile:!isOrg?(f.alternateMobile||undefined):undefined,
        email:isOrg?of.email.trim():f.email.trim(),
        address:isOrg?addrToCA(of.registeredAddress,'Current'):addrToCA(f.currentAddress,'Current'),
        currentAddress:isOrg?addrToCA(of.registeredAddress,'Current'):addrToCA(f.currentAddress,'Current'),
        permanentAddress:isOrg?addrToCA(of.operatingSameAsRegistered?of.registeredAddress:of.operatingAddress,'Permanent'):addrToCA(f.permanentSameAsCurrent?f.currentAddress:f.permanentAddress,'Permanent'),
        employment:isOrg
          ? {type:'Business',employerOrBusinessName:of.entityName.trim()}
          : {
              type:employmentTypeForOccupation(f.occupationType as OccupationType),
              employerOrBusinessName:
                f.employerName.trim() ||
                f.practiceName.trim() ||
                f.institutionName.trim() ||
                f.previousEmployer.trim() ||
                f.agricultureType ||
                f.occupationDescription.trim() ||
                f.occupationType,
              designationOrBusinessType:
                f.designation.trim() ||
                f.natureOfWork.trim() ||
                f.profession ||
                f.pensionType ||
                undefined,
              startDate:f.employmentStartDate || f.selfEmployedStartDate || undefined,
              employeeId:f.employeeId.trim()||undefined,
              department:f.department.trim()||undefined,
              salaryAccountBank:f.salaryAccountBank.trim()||undefined,
                retirementDate:f.retirementDate||undefined,
            },
        financial:isOrg
          ? {monthlyNetIncome:0,otherMonthlyIncome:0}
          : {
              monthlyNetIncome:Number(f.monthlyNetIncome)||0,
              otherMonthlyIncome:Number(f.otherMonthlyIncome)||0,
              },
        occupationType:!isOrg?((f.occupationType||undefined) as OccupationType|undefined):undefined,
        occupationDetails:!isOrg?buildOccupationDetails(f):undefined,
        sourceOfIncome:!isOrg?((f.sourceOfIncome||undefined) as IncomeSource|undefined):undefined,
        annualIncome:!isOrg?(f.annualIncome?Number(f.annualIncome):undefined):undefined,
        kycDetails:isOrg?{ckycNumber:of.ckycNumber||undefined,remarks:'Newly registered.'}:{ckycNumber:f.ckycNumber||undefined,remarks:'Newly registered.'},
        organisation:isOrg?(()=>{
          const { kps, bos, sigs } = buildOrgRelationships(of)
          return {entityName:of.entityName.trim(),primaryContactName:of.primaryContactName||undefined,primaryContactDesignation:of.primaryContactDesignation||undefined,tradeName:of.tradeName||undefined,constitution:of.constitution as OrgConstitution,mcaRegistrationNo:of.mcaRegistrationNo,cin:of.cin||undefined,llpin:of.llpin||undefined,tanNumber:of.tanNumber||undefined,udyamRegistrationNo:of.udyamRegistrationNo||undefined,gstin:of.gstin||undefined,industryType:of.industryType,subIndustry:of.subIndustry||undefined,productsServices:of.productsServices||undefined,operatingLocations:of.operatingLocations||undefined,businessDescription:of.businessDescription||undefined,yearsInBusiness:of.yearsInBusiness?Number(of.yearsInBusiness):undefined,numberOfEmployees:of.numberOfEmployees?Number(of.numberOfEmployees):undefined,annualTurnover:Number(of.annualTurnover)||0,annualRevenue:Number(of.annualRevenue)||0,annualProfit:Number(of.annualProfit)||0,netWorth:Number(of.netWorth)||0,existingDebt:Number(of.existingDebt)||0,countryOfIncorporation:of.countryOfIncorporation||undefined,stateOfRegistration:of.stateOfRegistration||undefined,keyPersons:kps,beneficialOwners:bos,authorizedSignatories:sigs}
        })():undefined,
        accountDetails:{bankName:isOrg?of.bankName:f.bankName,branchName:isOrg?of.branchName:f.branchName,branchId:isOrg?of.branchIdCode:f.branchIdCode,ifscCode:(isOrg?of.ifscCode:f.ifscCode).toUpperCase()},
        nominee:!isOrg&&f.nomineeName.trim()?{name:f.nomineeName.trim(),relationship:f.nomineeRelationship as NomineeRelationship}:undefined,
        eSignStatus:isOrg?(of.signatureFileName?'Signed':'Not Started'):(f.signatureFileName?'Signed':'Not Started'),
        locationVerification: buildLocationVerification(isOrg?of:f),
      }
      CUSTOMERS.push(newCustomer); dispatch(customerAdded(newCustomer))
      setCreatedCustomer(newCustomer); onCustomerCreated?.(newCustomer)
    } finally { setSubmitting(false) }
  }

  function buildOccupationDetails(f: IndividualForm) {
    switch(f.occupationType) {
      case 'Salaried Employee':
      case 'Government Employee':
        return {
          occupationDescription: `${f.occupationType}: ${f.employerName || 'Employment'}${f.designation ? ` — ${f.designation}` : ''}`,

        }
      case 'Self-Employed': return { practiceName:f.practiceName||undefined, natureOfWork:f.natureOfWork||undefined, selfEmployedStartDate:f.selfEmployedStartDate||undefined }
      case 'Professional': return { profession:f.profession||undefined, practiceOrgName:f.practiceOrgName||undefined, yearsInProfession:f.yearsInProfession?Number(f.yearsInProfession):undefined }
      case 'Farmer / Agriculturist': return { agricultureType:f.agricultureType||undefined, landOwnershipType:f.landOwnershipType||undefined, landArea:f.landArea?Number(f.landArea):undefined, landAreaUnit:f.landAreaUnit||undefined, yearsInAgriculture:f.yearsInAgriculture?Number(f.yearsInAgriculture):undefined }
      case 'Student': return { institutionName:f.institutionName||undefined, courseProgram:f.courseProgram||undefined, expectedGraduationYear:f.expectedGraduationYear||undefined }
      case 'Retired / Pensioner': return { previousOccupation:f.previousOccupation||undefined, previousEmployer:f.previousEmployer||undefined, pensionType:f.pensionType||undefined }
      case 'Other': return { occupationDescription:f.occupationDescription||undefined }
      default: return undefined
    }
  }

  function handleStartOver() {
    setIndForm(emptyInd); setOrgForm(emptyOrg)
    setErrors({})
    setCreationWarning('')
    setCreatedCustomer(null); setStep(1)
  }

  // ── Success ────────────────────────────────────────────────────────────────
  if(createdCustomer) return (
    <div className="flex-1 flex items-center justify-center bg-[#08090d] p-8">
      <div className="w-full max-w-lg rounded-2xl border border-[#293545] bg-[#151c27] p-8 text-center shadow-lg">
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-green-500/10">
          <Check size={30} className="text-green-400"/>
        </div>
        <h3 className="text-xl font-bold text-white">Customer Created</h3>
        <p className="mt-1 text-sm text-[#71839a]">{createdCustomer.name}</p>
        {creationWarning&&<div className="mt-4 flex items-start gap-2 rounded-lg border border-amber-700/40 bg-amber-500/10 px-4 py-3 text-left text-sm text-amber-300"><AlertTriangle className="mt-0.5 shrink-0" size={16}/>{creationWarning}</div>}
        <div className="mt-6 space-y-2 rounded-xl border border-[#293545] bg-[#0d121a] p-5 text-left">
          {([['Customer ID',createdCustomer.id],['Type',createdCustomer.type],['Status',createdCustomer.status],['KYC Status',createdCustomer.kycStatus],['Source',createdCustomer.source],['Created',createdCustomer.createdAt]] as [string,string][]).map(([l,v])=>(
            <div key={l} className="flex justify-between text-sm">
              <span className="text-[#71839a]">{l}</span>
              <span className="font-semibold text-white">{v}</span>
            </div>
          ))}
        </div>
        <div className="mt-6 flex gap-3">
          <button onClick={()=>onViewCustomer?.(createdCustomer.id)} className={`${BTN_SECONDARY} flex-1 justify-center`}>View Customer Profile</button>
          <button onClick={()=>onCreateApplicationFor?.({id:createdCustomer.id,name:createdCustomer.name,pan:createdCustomer.pan,mobile:createdCustomer.mobile,email:createdCustomer.email})} className={`${BTN_PRIMARY} flex-1 justify-center`}>Create Application</button>
        </div>
        <button onClick={handleStartOver} className="mt-4 w-full py-2 text-sm font-medium text-[#8ea5ff] hover:underline">Register Another Customer</button>
      </div>
    </div>
  )

  // ── Wizard shell ──────────────────────────────────────────────────────────
  return (
    <div className="flex h-full flex-col bg-[#08090d] text-white">
      <div className="border-b border-[#1d2733] bg-[#10141c] px-6 pt-5 pb-4">
        <div className="mx-auto flex max-w-4xl gap-3">
          {(['Individual','Organisation'] as CustomerType[]).map(t=>(
            <button key={t} type="button" onClick={()=>changeType(t)} className="rounded-lg px-6 py-2 text-sm font-semibold transition"
              style={{background:customerType===t?'linear-gradient(to right,#667eea,#764ba2)':'#0b1017',color:customerType===t?'#fff':'#71839a',border:`1px solid ${customerType===t?'transparent':'#293545'}`}}>
              {t}
            </button>
          ))}
        </div>
      </div>
      <div className="border-b border-[#1d2733] bg-[#0d1017] px-6 py-4">
        <div className="mx-auto flex max-w-4xl items-center gap-2">
          {STEPS.map((label,i)=>{
            const n=i+1, done=n<step, active=n===step
            return (
              <div key={label} className="flex flex-1 items-center gap-2">
                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold"
                  style={{background:done?'#22c55e':active?'#667eea':'#1d2733',color:done||active?'#fff':'#536579'}}>
                  {done?<Check size={14}/>:n}
                </div>
                <span className="hidden truncate text-xs font-semibold lg:block" style={{color:active?'#d9e2ec':'#536579'}}>{label}</span>
                {n<LAST&&<div className="h-px flex-1" style={{background:done?'#22c55e':'#293545'}}/>}
              </div>
            )
          })}
        </div>
      </div>
      {branchApiPopup && (
        <div
          className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/70 px-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="branch-api-error-title"
        >
          <div className="w-full max-w-md rounded-2xl border border-[#293545] bg-[#151c27] p-6 shadow-2xl">
            <div className="flex items-start gap-4">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-red-500/10">
                <AlertTriangle className="text-red-400" size={22} />
              </div>

              <div className="min-w-0 flex-1">
                <h3
                  id="branch-api-error-title"
                  className="text-base font-semibold text-white"
                >
                  Branch Service Unavailable
                </h3>

                <p className="mt-2 text-sm leading-6 text-[#b7c4d2]">
                  We couldn't load the branch list right now. Please make sure
                  the branch service is running and try again.
                </p>

                <div className="mt-5 flex justify-end">
                  <button
                    type="button"
                    onClick={() => setBranchApiPopup(false)}
                    className={BTN_SECONDARY}
                  >
                    Close
                  </button>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setBranchApiPopup(false)}
                className="rounded-md p-1 text-[#71839a] transition hover:bg-[#1d2733] hover:text-white"
                aria-label="Close notification"
              >
                <X size={18} />
              </button>
            </div>
          </div>
        </div>
      )}
      <div className="flex-1 overflow-y-auto px-6 py-6">
        <div className="mx-auto max-w-4xl">
          <div className={CARD}>
            {isOrg
              ? <OrgSteps step={step} form={orgForm} errors={errors} customers={customers} branches={branches} branchesLoading={branchesLoading} branchesError={branchesError} setOrg={setOrg} setOrgReg={setOrgReg} setOrgOp={setOrgOp} toggleOpSame={toggleOpSame} updKP={updKP} updBO={updBO} updSig={updSig} reqLocation={reqLocation} setOrgForm={setOrgForm} addOrgDoc={addOrgDoc} removeOrgDoc={removeOrgDoc}/>
              : <IndSteps step={step} form={indForm} errors={errors} branches={branches} branchesLoading={branchesLoading} branchesError={branchesError} setInd={setInd} setOccupationType={setOccupationType} setIndCur={setIndCur} setIndPerm={setIndPerm} togglePermSame={togglePermSame} reqLocation={reqLocation} addIndDoc={addIndDoc} removeIndDoc={removeIndDoc}/>
            }
          </div>
        </div>
      </div>
      <div className="border-t border-[#1d2733] bg-[#0d1017] px-6 py-4">
        <div className="mx-auto max-w-4xl">
          {submitError&&<div className="mb-3 flex items-center gap-2 rounded-lg border border-red-800/40 bg-red-500/10 px-4 py-3 text-sm text-red-400"><AlertTriangle size={16}/>{submitError}</div>}
          <div className="flex justify-between">
            <button onClick={handleBack} disabled={step===1} className={BTN_SECONDARY}>
              <ArrowLeft size={16}/> Back
            </button>
            {step<LAST?(
              <button onClick={handleNext} className={BTN_PRIMARY}>
                Next <ArrowRight size={16}/>
              </button>
            ):(
              <button onClick={handleSubmit} disabled={submitting} className={BTN_PRIMARY}>
                <Check size={16}/> {submitting?'Creating…':'Create Customer'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

// ════════════════════════════════════════════════════════════
// INDIVIDUAL STEPS
// ════════════════════════════════════════════════════════════
function IndSteps({ step,form,errors,branches,branchesLoading,branchesError,setInd,setOccupationType,setIndCur,setIndPerm,togglePermSame,reqLocation,addIndDoc,removeIndDoc }: {
  step:number; form:IndividualForm; errors:Record<string,string>
  branches:Branch[]; branchesLoading:boolean; branchesError:string
  setInd:<K extends keyof IndividualForm>(k:K,v:IndividualForm[K])=>void
  setOccupationType:(t:OccupationType)=>void
  setIndCur:(p:Partial<AddressState>)=>void
  setIndPerm:(p:Partial<AddressState>)=>void
  togglePermSame:(s:boolean)=>void
  reqLocation:()=>void
  addIndDoc:(docType:string,file:File)=>void
  removeIndDoc:(id:string)=>void
}) {
  if(step===1) return (
    <div className="space-y-5">
      <SL>Customer Source</SL>
      <R2>
        <Field label="Customer Source" required>
          <select className={INPUT} value={form.source} onChange={e=>setInd('source',e.target.value as CustomerSource)}>
            {CUSTOMER_SOURCES.map(s=><option key={s}>{s}</option>)}
          </select>
        </Field>
        {form.source==='Consumer App' && (
          <Field label="Consumer App Customer ID" required error={errors.consumerAppCustomerId}>
            <input className={INPUT} placeholder="e.g. CA-100234" value={form.consumerAppCustomerId} onChange={e=>setInd('consumerAppCustomerId',e.target.value)}/>
          </Field>
        )}
      </R2>
      {form.source==='Branch' && <>
       <R3>
  <Field label="Branch Name" required error={errors.registeredBranch}>
    <select
      className={INPUT}
      value={form.branchIdCode ? (branches.find(b => b.branchId === form.branchIdCode)?.id ?? '') : ''}
      disabled={branchesLoading || branches.length === 0}
      onChange={e => {
        const branch = branches.find(
          b => String(b.id) === e.target.value
        )

        if (!branch) return

        const branchName = customerBranchName(branch)
        setInd('registeredBranch', branchName)
        setInd('bankName', branch.bankName ?? '')
        setInd('branchName', branchName)
        setInd('branchIdCode', branch.branchId ?? '')
        setInd('ifscCode', (branch.ifscCode ?? '').toUpperCase())
      }}
    >
      <option value="">
        {branchesLoading
          ? 'Loading branches...'
          : branchesError
            ? 'Unable to load branches'
            : 'Select branch name'}
      </option>

      {branches.map(b => (
        <option key={b.id} value={b.id}>
          {customerBranchName(b)} {b.bankName} — {b.branchId} — ({b.type})
        </option>
      ))}
    </select>
  </Field>

  <Field label="Bank Name" required error={errors.bankName}>
    <input
      className={INPUT}
      value={form.bankName}
      readOnly
      placeholder="Selected from Branch master"
    />
  </Field>

  <Field label="Branch ID" required error={errors.branchIdCode}>
    <input
      className={INPUT}
      value={form.branchIdCode}
      readOnly
      placeholder="Selected from Branch master"
    />
  </Field>

  <Field label="IFSC Code" required error={errors.ifscCode}>
    <input
      className={INPUT}
      style={{ textTransform: 'uppercase' }}
      value={form.ifscCode}
      readOnly
      placeholder="Selected from Branch master"
    />
  </Field>
</R3>
      </>}
      <SL>Basic Information</SL>
      <Field label="Full Name (as per Aadhaar)" required error={errors.fullName}>
        <input className={INPUT} placeholder="Exactly as on Aadhaar" value={form.fullName} onChange={e=>setInd('fullName',e.target.value)}/>
      </Field>
      <R3>
        <Field label="First Name"><input className={INPUT} value={form.firstName} onChange={e=>setInd('firstName',e.target.value)}/></Field>
        <Field label="Middle Name"><input className={INPUT} value={form.middleName} onChange={e=>setInd('middleName',e.target.value)}/></Field>
        <Field label="Last Name"><input className={INPUT} value={form.lastName} onChange={e=>setInd('lastName',e.target.value)}/></Field>
      </R3>
      <R2>
        <Field label="Date of Birth" required error={errors.dob}>
          <input type="date" className={INPUT} value={form.dob} onChange={e=>setInd('dob',e.target.value)}/>
        </Field>
        <Field label="Gender">
          <select className={INPUT} value={form.gender} onChange={e=>setInd('gender',e.target.value as Gender)}>
            <option value="">Select</option>{GENDERS.map(g=><option key={g}>{g}</option>)}
          </select>
        </Field>
      </R2>
      <R2>
        <Field label="PAN" required error={errors.pan}>
          <input className={INPUT} style={{textTransform:'uppercase'}} maxLength={10} placeholder="ABCDE1234F" value={form.pan} onChange={e=>setInd('pan',e.target.value.toUpperCase())}/>
        </Field>
        <Field label="Aadhaar" required error={errors.aadhaar}>
          <input className={INPUT} placeholder="XXXX-XXXX-1234" value={form.aadhaar} onChange={e=>setInd('aadhaar',e.target.value)}/>
        </Field>
      </R2>
    </div>
  )

  if(step===2) return (
    <div className="space-y-5">
      <SL>Member / Reference IDs</SL>
      <R2>
        <Field label="Member ID" error={errors.memberId}>
          <input className={INPUT} placeholder="Existing member ID (if any)" value={form.memberId} onChange={e=>setInd('memberId',e.target.value)}/>
        </Field>
        <Field label="Membership Number" error={errors.membershipNumber}>
          <input className={INPUT} placeholder="Membership number (if any)" value={form.membershipNumber} onChange={e=>setInd('membershipNumber',e.target.value)}/>
        </Field>
      </R2>
      <SL>Personal Details</SL>
      <R2>
        <Field label="Marital Status">
          <select className={INPUT} value={form.maritalStatus} onChange={e=>setInd('maritalStatus',e.target.value as MaritalStatus)}>
            <option value="">Select</option>{MARITAL_STATUSES.map(m=><option key={m}>{m}</option>)}
          </select>
        </Field>
        <Field label="Father / Spouse Name">
          <input className={INPUT} value={form.fatherSpouseName} onChange={e=>setInd('fatherSpouseName',e.target.value)}/>
        </Field>
      </R2>
      <R2>
        <Field label="Nationality">
          <select className={INPUT} value={form.nationality} onChange={e=>setInd('nationality',e.target.value)}>
            {NATIONALITIES.map(n=><option key={n}>{n}</option>)}
          </select>
        </Field>
        <Field label="Residential Status">
          <select className={INPUT} value={form.residentialStatus} onChange={e=>setInd('residentialStatus',e.target.value as ResidentialStatus)}>
            <option value="">Select</option>{RESIDENTIAL_STATUSES.map(r=><option key={r}>{r}</option>)}
          </select>
        </Field>
      </R2>
      <Field label="Number of Dependents" error={errors.numberOfDependents}>
        <input type="number" className={INPUT} min={0} max={20} value={form.numberOfDependents} onKeyDown={blockNegativeNumberKeys} onChange={e=>positiveNumberInput(e,v=>setInd('numberOfDependents',v))}/>
      </Field>
    </div>
  )

  if(step===3) return (
    <div className="space-y-5">
      <SL>Contact Information</SL>
      <R2>
        <Field label="Mobile Number" required error={errors.mobile}>
          <input className={INPUT} maxLength={10} placeholder="10-digit mobile" value={form.mobile} onChange={e=>setInd('mobile',e.target.value.replace(/\D/g,''))}/>
        </Field>
        <Field label="Alternate Mobile" error={errors.alternateMobile}>
          <input className={INPUT} maxLength={10} placeholder="Optional" value={form.alternateMobile} onChange={e=>setInd('alternateMobile',e.target.value.replace(/\D/g,''))}/>
        </Field>
      </R2>
      <Field label="Email" required error={errors.email}>
        <input type="email" className={INPUT} value={form.email} onChange={e=>setInd('email',e.target.value)}/>
      </Field>
      <SL>Current Address</SL>
      <AddrFields prefix="cur" values={form.currentAddress} errors={errors} onChange={setIndCur} showRes/>
      <div className="flex items-center justify-between pt-2">
        <SL>Permanent Address</SL>
      </div>
      <label className="-mt-3 mb-2 flex items-center gap-2 text-sm font-medium text-[#b7c4d2]">
        <input type="checkbox" checked={form.permanentSameAsCurrent} onChange={e=>togglePermSame(e.target.checked)}/>
        Same as current address
      </label>
      {!form.permanentSameAsCurrent&&<AddrFields prefix="perm" values={form.permanentAddress} errors={errors} onChange={setIndPerm} showOwn/>}
    </div>
  )

  if(step===4) {
    const t = form.occupationType
    return (
    <div className="space-y-5">
      <SL sub="One field drives the whole section below — pick the type that matches this customer.">Employment Type</SL>
      <Field label="Employment Type" required error={errors.occupationType}>
        <select className={INPUT} value={t} onChange={e=>setOccupationType(e.target.value as OccupationType)}>
          <option value="">Select</option>{OCCUPATION_TYPES.map(o=><option key={o}>{o}</option>)}
        </select>
      </Field>

      {(t==='Salaried Employee'||t==='Government Employee') && <>
        <SL>{t==='Government Employee' ? 'Government Employment Details' : 'Salaried Employment Details'}</SL>
        <R2>
          <Field label={t==='Government Employee'?'Organisation Name':'Employer Name'} required error={errors.employerName}>
            <input className={INPUT} value={form.employerName} onChange={e=>setInd('employerName',e.target.value)}/>
          </Field>
          <Field label="Designation" required error={errors.designation}>
            <input className={INPUT} value={form.designation} onChange={e=>setInd('designation',e.target.value)}/>
          </Field>
        </R2>

        <>
          <R2>
            <Field label="Employee ID">
              <input className={INPUT} value={form.employeeId} onChange={e=>setInd('employeeId',e.target.value)}/>
            </Field>
            <Field label="Department">
              <input className={INPUT} value={form.department} onChange={e=>setInd('department',e.target.value)}/>
            </Field>
          </R2>

          <R2>
            <Field label="Date of Joining">
              <input type="date" className={INPUT} value={form.employmentStartDate} onChange={e=>setInd('employmentStartDate',e.target.value)}/>
            </Field>
            <Field label="Salary Account Bank">
              <input className={INPUT} value={form.salaryAccountBank} onChange={e=>setInd('salaryAccountBank',e.target.value)}/>
            </Field>
          </R2>

          <R2>
            <Field label="Existing Employer Loans">
              <input type="number" min={0} className={INPUT} value={form.existingEmployerLoans} onKeyDown={blockNegativeNumberKeys} onChange={e=>positiveNumberInput(e,v=>setInd('existingEmployerLoans',v))}/>
            </Field>
            <Field label="Retirement Date">
              <input type="date" className={INPUT} value={form.retirementDate} onChange={e=>setInd('retirementDate',e.target.value)}/>
            </Field>
          </R2>
        </>
      </>}

      {t==='Self-Employed' && <>
        <SL>Self-Employment Details</SL>
        <R2>
          <Field label="Business / Practice Name" required error={errors.practiceName}><input className={INPUT} value={form.practiceName} onChange={e=>setInd('practiceName',e.target.value)}/></Field>
          <Field label="Nature of Work" required error={errors.natureOfWork}><input className={INPUT} value={form.natureOfWork} onChange={e=>setInd('natureOfWork',e.target.value)}/></Field>
        </R2>
        <Field label="Start Date"><input type="date" className={INPUT} value={form.selfEmployedStartDate} onChange={e=>setInd('selfEmployedStartDate',e.target.value)}/></Field>
      </>}

      {t==='Professional' && <>
        <SL>Professional Details</SL>
        <R2>
          <Field label="Profession" required error={errors.profession}>
            <select className={INPUT} value={form.profession} onChange={e=>setInd('profession',e.target.value as Profession)}>
              <option value="">Select</option>{PROFESSIONS.map(p=><option key={p}>{p}</option>)}
            </select>
          </Field>
          <Field label="Practice / Organisation Name"><input className={INPUT} value={form.practiceOrgName} onChange={e=>setInd('practiceOrgName',e.target.value)}/></Field>
        </R2>
        <Field label="Years in Profession"><input type="number" min={0} className={INPUT} value={form.yearsInProfession} onKeyDown={blockNegativeNumberKeys} onChange={e=>positiveNumberInput(e,v=>setInd('yearsInProfession',v))}/></Field>
      </>}

      {t==='Farmer / Agriculturist' && <>
        <SL>Agriculture Details</SL>
        <R2>
          <Field label="Type of Agriculture" required error={errors.agricultureType}>
            <select className={INPUT} value={form.agricultureType} onChange={e=>setInd('agricultureType',e.target.value as AgricultureType)}>
              <option value="">Select</option>{AGRICULTURE_TYPES.map(a=><option key={a}>{a}</option>)}
            </select>
          </Field>
          <Field label="Land Ownership / Type" required error={errors.landOwnershipType}>
            <select className={INPUT} value={form.landOwnershipType} onChange={e=>setInd('landOwnershipType',e.target.value as LandOwnershipType)}>
              <option value="">Select</option>{LAND_OWNERSHIP_TYPES.map(l=><option key={l}>{l}</option>)}
            </select>
          </Field>
        </R2>
        <R3>
          <Field label="Area of Land" required error={errors.landArea}><input type="number" min={0} className={INPUT} value={form.landArea} onKeyDown={blockNegativeNumberKeys} onChange={e=>positiveNumberInput(e,v=>setInd('landArea',v))}/></Field>
          <Field label="Land Area Unit" required error={errors.landAreaUnit}>
            <select className={INPUT} value={form.landAreaUnit} onChange={e=>setInd('landAreaUnit',e.target.value as LandAreaUnit)}>
              <option value="">Select</option>{LAND_AREA_UNITS.map(l=><option key={l}>{l}</option>)}
            </select>
          </Field>
          <Field label="Years in Agriculture"><input type="number" min={0} className={INPUT} value={form.yearsInAgriculture} onKeyDown={blockNegativeNumberKeys} onChange={e=>positiveNumberInput(e,v=>setInd('yearsInAgriculture',v))}/></Field>
        </R3>
      </>}

      {t==='Student' && <>
        <SL>Student Details</SL>
        <R2>
          <Field label="Institution Name" required error={errors.institutionName}><input className={INPUT} value={form.institutionName} onChange={e=>setInd('institutionName',e.target.value)}/></Field>
          <Field label="Course / Program" required error={errors.courseProgram}><input className={INPUT} value={form.courseProgram} onChange={e=>setInd('courseProgram',e.target.value)}/></Field>
        </R2>
        <Field label="Expected Graduation Year"><input className={INPUT} placeholder="e.g. 2027" value={form.expectedGraduationYear} onChange={e=>setInd('expectedGraduationYear',e.target.value)}/></Field>
      </>}

      {t==='Retired / Pensioner' && <>
        <SL>Retirement Details</SL>
        <R2>
          <Field label="Previous Occupation" required error={errors.previousOccupation}><input className={INPUT} value={form.previousOccupation} onChange={e=>setInd('previousOccupation',e.target.value)}/></Field>
          <Field label="Previous Employer / Organisation"><input className={INPUT} value={form.previousEmployer} onChange={e=>setInd('previousEmployer',e.target.value)}/></Field>
        </R2>
        <R2>
          <Field label="Pension Type">
            <select className={INPUT} value={form.pensionType} onChange={e=>setInd('pensionType',e.target.value as PensionType)}>
              <option value="">Select</option>{PENSION_TYPES.map(p=><option key={p}>{p}</option>)}
            </select>
          </Field>
        </R2>
      </>}

      {t==='Other' && <>
        <SL>Other Occupation</SL>
        <Field label="Occupation Description" required error={errors.occupationDescription}>
          <input className={INPUT} value={form.occupationDescription} onChange={e=>setInd('occupationDescription',e.target.value)}/>
        </Field>
      </>}

      {t==='Homemaker' && (
        <p className="rounded-lg border border-[#293545] bg-[#0b1017] p-4 text-sm text-[#71839a]">No additional details are required for Homemaker.</p>
      )}

      <SL>Income</SL>
      <R2>
        <Field label="Source of Income" required error={errors.sourceOfIncome}>
          <select className={INPUT} value={form.sourceOfIncome} onChange={e=>setInd('sourceOfIncome',e.target.value as IncomeSource)}>
            <option value="">Select</option>{INCOME_SOURCES.map(s=><option key={s}>{s}</option>)}
          </select>
        </Field>
        <Field label="Annual Income (₹)" required error={errors.annualIncome}>
          <input type="number" className={INPUT} value={form.annualIncome} onKeyDown={blockNegativeNumberKeys} onChange={e=>positiveNumberInput(e,v=>setInd('annualIncome',v))}/>
        </Field>
      </R2>
      <R2>
        <Field label="Monthly Net Income (₹)" required error={errors.monthlyNetIncome}>
          <input type="number" className={INPUT} value={form.monthlyNetIncome} onKeyDown={blockNegativeNumberKeys} onChange={e=>positiveNumberInput(e,v=>setInd('monthlyNetIncome',v))}/>
        </Field>
        <Field label="Other Monthly Income (₹)">
          <input type="number" className={INPUT} value={form.otherMonthlyIncome} onKeyDown={blockNegativeNumberKeys} onChange={e=>positiveNumberInput(e,v=>setInd('otherMonthlyIncome',v))}/>
        </Field>
      </R2>
    </div>
  )}

  if(step===5) return (
    <div className="space-y-5">
      <SL>KYC Details</SL>
      <Field label="CKYC Number">
        <input className={INPUT} value={form.ckycNumber} onChange={e=>setInd('ckycNumber',e.target.value)}/>
      </Field>
      <div className="rounded-lg border border-[#293545] bg-[#0b1017] p-4 text-sm text-[#71839a]">
        KYC verification is controlled by the KYC &amp; CKYC module. Status will be <span className="font-semibold text-amber-400">Pending</span> until verified.
      </div>
      <SL>Nominee</SL>
      <R2>
        <Field label="Nominee Name" required error={errors.nomineeName}>
          <input className={INPUT} value={form.nomineeName} onChange={e=>setInd('nomineeName',e.target.value)}/>
        </Field>
        <Field label="Nominee Relationship" required error={errors.nomineeRelationship}>
          <select className={INPUT} value={form.nomineeRelationship} onChange={e=>setInd('nomineeRelationship',e.target.value as NomineeRelationship)}>
            <option value="">Select</option>{NOMINEE_RELATIONSHIPS.map(r=><option key={r}>{r}</option>)}
          </select>
        </Field>
      </R2>
    </div>
  )

  if(step===6) return (
    <div className="space-y-6">
      <div>
        <DocumentUploader title="Document Uploads" docs={form.documents} options={DOC_TYPE_OPTIONS} onAdd={addIndDoc} onRemove={removeIndDoc}/>
        {errors.documents && <div className="mt-2 text-xs font-medium text-red-400">{errors.documents}</div>}
      </div>
      <SignatureBlock
        title="Signature / eSign"
        form={form}
        onFile={file=>{setInd('signatureFileName',file?.name??'');setInd('signatureFileUrl',file?URL.createObjectURL(file):'');setInd('signatureFile',file);setInd('eSignStatus',file?'Signed':'Not Started')}}
        onRequestESign={()=>{setInd('signatureFileName','eSign-request.pdf');setInd('eSignStatus','Pending')}}
      />
      <LocationVerificationBlock form={form} reqLocation={reqLocation}/>
    </div>
  )

  // Step 7 — Review
  return (
    <div className="space-y-4">
      {[
        {title:'Source',rows:[['Source',form.source],form.source==='Branch'?['Branch',form.registeredBranch]:['Consumer App ID',form.consumerAppCustomerId],['Branch Name',form.branchName],['Branch ID',form.branchIdCode],['IFSC',form.ifscCode]]},
        {title:'Basic Info',rows:[['Full Name',form.fullName],['DOB',form.dob],['Gender',form.gender||'—'],['PAN',form.pan],['Aadhaar',maskAadhaar(form.aadhaar)]]},
        {title:'Personal Details',rows:[['Member ID',form.memberId||'—'],['Membership No.',form.membershipNumber||'—'],['Marital Status',form.maritalStatus||'—'],['Father/Spouse',form.fatherSpouseName||'—'],['Nationality',form.nationality],['Residential Status',form.residentialStatus||'—'],['Dependents',form.numberOfDependents||'0']]},
        {title:'Contact',rows:[['Mobile',form.mobile],['Alt. Mobile',form.alternateMobile||'—'],['Email',form.email]]},
        {title:'Current Address',rows:[['Line 1',form.currentAddress.line1],['Landmark',form.currentAddress.landmark||'—'],['City',form.currentAddress.city],['State',form.currentAddress.state],['PIN',form.currentAddress.pincode],['Residence Type',form.currentAddress.residenceType||'—'],['Years',form.currentAddress.yearsAtAddress||'—']]},
        {title:'Permanent Address',rows:form.permanentSameAsCurrent?[['Same as current','Yes']]:[['Line 1',form.permanentAddress.line1],['Landmark',form.permanentAddress.landmark||'—'],['City',form.permanentAddress.city],['State',form.permanentAddress.state],['PIN',form.permanentAddress.pincode],['Ownership',form.permanentAddress.ownershipType||'—']]},
        {title:'Employment & Income',rows:[['Employment Type',form.occupationType||'—'],['Source of Income',form.sourceOfIncome||'—'],['Annual Income',form.annualIncome?formatCurrency(Number(form.annualIncome)):'—'],['Monthly Net Income',formatCurrency(Number(form.monthlyNetIncome)||0)]]},
        {title:'Documents',rows:[...form.documents.map(d=>[d.docType,d.fileName] as [string,string]),['Signature/eSign',form.eSignStatus],['Location',form.locationVerified?'Verified':'Not verified']]},
        {title:'Nominee',rows:[['Nominee',form.nomineeName?`${form.nomineeName} (${form.nomineeRelationship})`:'—']]},
      ].map(sec=>(
        <div key={sec.title} className="rounded-xl border border-[#293545] bg-[#0d121a] p-5">
          <div className="mb-3 text-xs font-bold uppercase tracking-wider text-[#71839a]">{sec.title}</div>
          <div className="space-y-1.5">
            {sec.rows.map(([l,v])=>(<div key={l} className="flex justify-between text-sm"><span className="text-[#71839a]">{l}</span><span className="font-medium text-white">{v||'—'}</span></div>))}
          </div>
        </div>
      ))}
    </div>
  )
}

// ════════════════════════════════════════════════════════════
// ORGANISATION STEPS
// ════════════════════════════════════════════════════════════
function OrgSteps({ step,form,errors,customers,branches,branchesLoading,branchesError,setOrg,setOrgReg,setOrgOp,toggleOpSame,updKP,updBO,updSig,reqLocation,setOrgForm,addOrgDoc,removeOrgDoc }: {
  step:number; form:OrgForm; errors:Record<string,string>; customers:Customer[]
  branches:Branch[]; branchesLoading:boolean; branchesError:string
  setOrg:<K extends keyof OrgForm>(k:K,v:OrgForm[K])=>void
  setOrgReg:(p:Partial<AddressState>)=>void
  setOrgOp:(p:Partial<AddressState>)=>void
  toggleOpSame:(s:boolean)=>void
  updKP:(i:number,p:Partial<KeyPersonRow>)=>void
  updBO:(i:number,p:Partial<OrgForm['beneficialOwners'][0]>)=>void
  updSig:(i:number,p:Partial<SignatoryRow>)=>void
  reqLocation:()=>void
  setOrgForm:React.Dispatch<React.SetStateAction<OrgForm>>
  addOrgDoc:(docType:string,file:File)=>void
  removeOrgDoc:(id:string)=>void
}) {
  if(step===1) return (
    <div className="space-y-5">
      <SL>Customer Source</SL>
      <R2>
        <Field label="Customer Source" required>
          <select className={INPUT} value={form.source} onChange={e=>setOrg('source',e.target.value as CustomerSource)}>
            {CUSTOMER_SOURCES.map(s=><option key={s}>{s}</option>)}
          </select>
        </Field>
        {form.source==='Consumer App' && (
          <Field label="Consumer App Customer ID" required error={errors.consumerAppCustomerId}>
            <input className={INPUT} placeholder="e.g. CA-100234" value={form.consumerAppCustomerId} onChange={e=>setOrg('consumerAppCustomerId',e.target.value)}/>
          </Field>
        )}
      </R2>
      {form.source==='Branch' && (
        <R3>
          <Field label="Branch Name" required error={errors.registeredBranch}>
            <select
              className={INPUT}
              value={form.branchIdCode ? (branches.find(b=>b.branchId===form.branchIdCode)?.id ?? '') : ''}
              disabled={branchesLoading || branches.length===0}
              onChange={e=>{
                const branch=branches.find(b=>String(b.id)===e.target.value)
                if(!branch) return
                const branchName=customerBranchName(branch)
                setOrg('registeredBranch',branchName)
                setOrg('bankName',branch.bankName ?? '')
                setOrg('branchName',branchName)
                setOrg('branchIdCode',branch.branchId ?? '')
                setOrg('ifscCode',(branch.ifscCode ?? '').toUpperCase())
              }}
            >
              <option value="">{branchesLoading?'Loading branches...':branchesError?'Unable to load branches':'Select branch'}</option>
              {branches.map(b=><option key={b.id} value={b.id}>{customerBranchName(b)} {b.bankName} — {b.branchId} — ({b.type})</option>)}
            </select>
          </Field>
          <Field label="Bank Name" required error={errors.bankName}>
    <input
      className={INPUT}
      value={form.bankName}
      readOnly
      placeholder="Selected from Branch master"
    />
  </Field>
          <Field label="Branch ID" required error={errors.branchIdCode}>
            <input className={INPUT} value={form.branchIdCode} readOnly placeholder="Selected from Branch master"/>
          </Field>
          <Field label="IFSC Code" required error={errors.ifscCode}>
            <input className={INPUT} style={{textTransform:'uppercase'}} value={form.ifscCode} readOnly placeholder="Selected from Branch master"/>
          </Field>
        </R3>
      )}
      <SL>Entity Details</SL>
      <Field label="Legal / Entity Name" required error={errors.entityName}>
        <input className={INPUT} placeholder="Registered legal name" value={form.entityName} onChange={e=>setOrg('entityName',e.target.value)}/>
      </Field>
      <Field label="Trade Name (DBA)">
        <input className={INPUT} placeholder="If different from legal name" value={form.tradeName} onChange={e=>setOrg('tradeName',e.target.value)}/>
      </Field>
      <R2>
        <Field label="Constitution" required error={errors.constitution}>
          <select className={INPUT} value={form.constitution} onChange={e=>setOrg('constitution',e.target.value as OrgConstitution)}>
            <option value="">Select</option>{ORG_CONSTITUTIONS.map(c=><option key={c}>{c}</option>)}
          </select>
        </Field>
        <Field label="Date of Incorporation" required error={errors.incorporationDate}>
          <input type="date" className={INPUT} value={form.incorporationDate} onChange={e=>setOrg('incorporationDate',e.target.value)}/>
        </Field>
      </R2>
      <R2>
        <Field label="Country of Incorporation">
          <input className={INPUT} value={form.countryOfIncorporation} onChange={e=>setOrg('countryOfIncorporation',e.target.value)}/>
        </Field>
        <Field label="State of Registration">
          <select className={INPUT} value={form.stateOfRegistration} onChange={e=>setOrg('stateOfRegistration',e.target.value)}>
            <option value="">Select</option>{STATES.map(s=><option key={s}>{s}</option>)}
          </select>
        </Field>
      </R2>
      <R2>
        <Field label="Years in Business">
          <input type="number" className={INPUT} min={0} value={form.yearsInBusiness} onKeyDown={blockNegativeNumberKeys} onChange={e=>positiveNumberInput(e,v=>setOrg('yearsInBusiness',v))}/>
        </Field>
        <Field label="Number of Employees">
          <input type="number" className={INPUT} min={0} value={form.numberOfEmployees} onKeyDown={blockNegativeNumberKeys} onChange={e=>positiveNumberInput(e,v=>setOrg('numberOfEmployees',v))}/>
        </Field>
      </R2>
    </div>
  )

  if(step===2) return (
    <div className="space-y-5">
      <SL>PAN & GST</SL>
      <R2>
        <Field label="Entity PAN" required error={errors.pan}>
          <input className={INPUT} style={{textTransform:'uppercase'}} maxLength={10} placeholder="ABCDE1234F" value={form.pan} onChange={e=>setOrg('pan',e.target.value.toUpperCase())}/>
        </Field>
        <Field label="GSTIN" error={errors.gstin}>
          <input className={INPUT} style={{textTransform:'uppercase'}} maxLength={15} placeholder="15-character GSTIN" value={form.gstin} onChange={e=>setOrg('gstin',e.target.value.toUpperCase())}/>
        </Field>
      </R2>
      <SL>Registration Numbers</SL>
      <Field label="MCA Registration No." required error={errors.mcaRegistrationNo}>
        <input className={INPUT} maxLength={21} placeholder="21-character registration number" value={form.mcaRegistrationNo} onChange={e=>setOrg('mcaRegistrationNo',e.target.value)}/>
      </Field>
      <R2>
        <Field label="CIN (Company)">
          <input className={INPUT} placeholder="For Pvt / Public Ltd" value={form.cin} onChange={e=>setOrg('cin',e.target.value)}/>
        </Field>
        <Field label="LLPIN (LLP)">
          <input className={INPUT} placeholder="For LLP entities" value={form.llpin} onChange={e=>setOrg('llpin',e.target.value)}/>
        </Field>
      </R2>
      <R2>
        <Field label="TAN">
          <input className={INPUT} style={{textTransform:'uppercase'}} maxLength={10} placeholder="TAN number" value={form.tanNumber} onChange={e=>setOrg('tanNumber',e.target.value.toUpperCase())}/>
        </Field>
        <Field label="Udyam Registration No.">
          <input className={INPUT} placeholder="UDYAM-XX-00-XXXXXXX" value={form.udyamRegistrationNo} onChange={e=>setOrg('udyamRegistrationNo',e.target.value)}/>
        </Field>
      </R2>
    </div>
  )

  if(step===3) return (
    <div className="space-y-5">
      <SL>Primary Contact</SL>
      <R2>
        <Field label="Contact Name" required error={errors.primaryContactName}>
          <input className={INPUT} value={form.primaryContactName} onChange={e=>setOrg('primaryContactName',e.target.value)}/>
        </Field>
        <Field label="Designation">
          <input className={INPUT} value={form.primaryContactDesignation} onChange={e=>setOrg('primaryContactDesignation',e.target.value)}/>
        </Field>
      </R2>
      <R2>
        <Field label="Mobile" required error={errors.mobile}>
          <input className={INPUT} maxLength={10} value={form.mobile} onChange={e=>setOrg('mobile',e.target.value.replace(/\D/g,''))}/>
        </Field>
        <Field label="Email" required error={errors.email}>
          <input type="email" className={INPUT} value={form.email} onChange={e=>setOrg('email',e.target.value)}/>
        </Field>
      </R2>
      <SL>Registered Address</SL>
      <AddrFields prefix="reg" values={form.registeredAddress} errors={errors} onChange={setOrgReg}/>
      <div className="pt-2"><SL>Operating Address</SL></div>
      <label className="-mt-3 mb-2 flex items-center gap-2 text-sm font-medium text-[#b7c4d2]">
        <input type="checkbox" checked={form.operatingSameAsRegistered} onChange={e=>toggleOpSame(e.target.checked)}/>
        Same as registered
      </label>
      {!form.operatingSameAsRegistered&&<AddrFields prefix="op" values={form.operatingAddress} errors={errors} onChange={setOrgOp}/>}
    </div>
  )

  if(step===4) return (
    <div className="space-y-5">
      <SL>Industry</SL>
      <R2>
        <Field label="Industry Type" required error={errors.industryType}>
          <select className={INPUT} value={form.industryType} onChange={e=>setOrg('industryType',e.target.value)}>
            <option value="">Select</option>{INDUSTRY_TYPES.map(i=><option key={i}>{i}</option>)}
          </select>
        </Field>
        <Field label="Sub-Industry">
          <input className={INPUT} placeholder="Optional sub-industry" value={form.subIndustry} onChange={e=>setOrg('subIndustry',e.target.value)}/>
        </Field>
      </R2>
      <Field label="Products / Services">
        <input className={INPUT} placeholder="Main products or services offered" value={form.productsServices} onChange={e=>setOrg('productsServices',e.target.value)}/>
      </Field>
      <Field label="Operating Locations">
        <input className={INPUT} placeholder="Cities / states where business operates" value={form.operatingLocations} onChange={e=>setOrg('operatingLocations',e.target.value)}/>
      </Field>
      <Field label="Business Description">
        <textarea className={INPUT} rows={3} style={{height:'auto',resize:'vertical',paddingTop:'0.6rem'}} value={form.businessDescription} onChange={e=>setOrg('businessDescription',e.target.value)}/>
      </Field>
    </div>
  )

  if(step===5) return (
    <div className="space-y-5">
      <SL>Financial Information</SL>
      <R2>
        <Field label="Annual Turnover (₹)" required error={errors.annualTurnover}>
          <input type="number" className={INPUT} value={form.annualTurnover} onKeyDown={blockNegativeNumberKeys} onChange={e=>positiveNumberInput(e,v=>setOrg('annualTurnover',v))}/>
        </Field>
        <Field label="Annual Revenue (₹)">
          <input type="number" className={INPUT} value={form.annualRevenue} onKeyDown={blockNegativeNumberKeys} onChange={e=>positiveNumberInput(e,v=>setOrg('annualRevenue',v))}/>
        </Field>
      </R2>
      <R2>
        <Field label="Annual Profit (₹)">
          <input type="number" className={INPUT} value={form.annualProfit} onKeyDown={blockNegativeNumberKeys} onChange={e=>positiveNumberInput(e,v=>setOrg('annualProfit',v))}/>
        </Field>
        <Field label="Net Worth (₹)">
          <input type="number" className={INPUT} value={form.netWorth} onKeyDown={blockNegativeNumberKeys} onChange={e=>positiveNumberInput(e,v=>setOrg('netWorth',v))}/>
        </Field>
      </R2>
      <Field label="Existing Debt / Obligations (₹)">
        <input type="number" className={INPUT} value={form.existingDebt} onKeyDown={blockNegativeNumberKeys} onChange={e=>positiveNumberInput(e,v=>setOrg('existingDebt',v))}/>
      </Field>
      <SL>KYC Profile</SL>
      <Field label="CKYC Number">
        <input className={INPUT} value={form.ckycNumber} onChange={e=>setOrg('ckycNumber',e.target.value)}/>
      </Field>
      <div className="rounded-lg border border-[#293545] bg-[#0b1017] p-4 text-sm text-[#71839a]">
        KYC verification is controlled by the KYC &amp; CKYC module. Status will be <span className="font-semibold text-amber-400">Pending</span> until verified.
      </div>
    </div>
  )

  if(step===6) {
    const totalUBOShare = form.beneficialOwners.reduce((s,b)=>s+(Number(b.sharePercentage)||0),0)
    return (
    <div className="space-y-6">
      <div>
        <div className="mb-3 flex items-center justify-between">
          <SL>Key Persons (Directors / Partners / Trustees)</SL>
          <button type="button" onClick={()=>setOrgForm(p=>({...p,keyPersons:[...p.keyPersons,mkKP()]}))} className="flex items-center gap-1.5 text-xs font-bold text-[#8ea5ff] hover:underline">
            <Plus size={13}/> Add Person
          </button>
        </div>
        {errors.keyPersons && <p className="mb-3 text-xs font-medium text-red-400">{errors.keyPersons}</p>}
        {form.keyPersons.map((kp,i)=>{
          const linked=findCustomerByIdOrPan(customers,kp.existingCustomerId)
          return (
          <div key={kp.personId} className="mb-3 space-y-4 rounded-xl border border-[#293545] bg-[#0d121a] p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase text-[#71839a]">Person {i+1}</span>
              {form.keyPersons.length>1&&<button type="button" onClick={()=>setOrgForm(p=>({...p,keyPersons:p.keyPersons.filter((_,idx)=>idx!==i)}))} className="text-red-400 hover:text-red-300"><Trash2 size={16}/></button>}
            </div>
            <LinkedCustomerControl customers={customers} existingCustomerId={kp.existingCustomerId} onChangeQuery={v=>updKP(i,{existingCustomerId:v})} onUnlink={()=>updKP(i,{existingCustomerId:''})}/>
            {linked ? (
              <LinkedCustomerSummary linked={linked}/>
            ) : <>
              <R2>
                <Field label="Name" required><input className={INPUT} value={kp.name} onChange={e=>updKP(i,{name:e.target.value})}/></Field>
                <Field label="PAN" required><input className={INPUT} maxLength={10} style={{textTransform:'uppercase'}} value={kp.pan} onChange={e=>updKP(i,{pan:e.target.value.toUpperCase()})}/></Field>
              </R2>
              <R3>
                <Field label="Aadhaar (masked reference)" required><input className={INPUT} maxLength={14} placeholder="XXXX-XXXX-1234" value={kp.aadhaar} onChange={e=>updKP(i,{aadhaar:e.target.value.toUpperCase()})}/></Field>
                <Field label="Date of Birth" required><input type="date" className={INPUT} value={kp.dob} onChange={e=>updKP(i,{dob:e.target.value})}/></Field>
                <Field label="Gender">
                  <select className={INPUT} value={kp.gender} onChange={e=>updKP(i,{gender:e.target.value})}>
                    <option value="">Select</option>{GENDERS.map(g=><option key={g}>{g}</option>)}
                  </select>
                </Field>
              </R3>
              <R2>
                <Field label="Mobile" required><input className={INPUT} maxLength={10} value={kp.mobile} onChange={e=>updKP(i,{mobile:e.target.value.replace(/\D/g,'')})}/></Field>
                <Field label="Email" required><input type="email" className={INPUT} value={kp.email} onChange={e=>updKP(i,{email:e.target.value})}/></Field>
              </R2>
              <R2>
                <Field label="Nationality">
                  <select className={INPUT} value={kp.nationality} onChange={e=>updKP(i,{nationality:e.target.value})}>
                    {NATIONALITIES.map(n=><option key={n}>{n}</option>)}
                  </select>
                </Field>
                <Field label="Residential Address"><input className={INPUT} value={kp.address} onChange={e=>updKP(i,{address:e.target.value})}/></Field>
              </R2>
            </>}
            <SL sub="Relationship-specific — these apply even when linked to an existing customer.">Role in This Organisation</SL>
            <R2>
              <Field label="Role" required><input className={INPUT} placeholder="Director, Partner, Trustee…" value={kp.role} onChange={e=>updKP(i,{role:e.target.value})}/></Field>
              <Field label="Designation (if applicable)"><input className={INPUT} placeholder="Managing Director, CEO…" value={kp.designation} onChange={e=>updKP(i,{designation:e.target.value})}/></Field>
            </R2>
            <R3>
              <Field label="DIN" required={/director/i.test(kp.role)} error={/director/i.test(kp.role)&&!kp.din.trim()?'Required for Directors':undefined}>
                <input className={INPUT} placeholder="MCA Director ID Number" value={kp.din} onChange={e=>updKP(i,{din:e.target.value})}/>
              </Field>
              <Field label="Ownership %"><input type="number" className={INPUT} min={0} max={100} value={kp.ownershipPercentage} onKeyDown={blockNegativeNumberKeys} onChange={e=>positiveNumberInput(e,v=>updKP(i,{ownershipPercentage:v}))}/></Field>
              <Field label="Date of Appointment"><input type="date" className={INPUT} value={kp.dateOfAppointment} onChange={e=>updKP(i,{dateOfAppointment:e.target.value})}/></Field>
            </R3>
          </div>
        )})}
      </div>

      <div>
        <div className="mb-3 flex items-center justify-between">
          <SL sub={`Individuals with ownership or effective control (RBI Master Direction on KYC) — not a full shareholder/cap-table register.`}>Beneficial Owners (UBO)</SL>
          <button type="button" onClick={()=>setOrgForm(p=>({...p,beneficialOwners:[...p.beneficialOwners,mkBO()]}))} className="flex items-center gap-1.5 text-xs font-bold text-[#8ea5ff] hover:underline">
            <Plus size={13}/> Add UBO
          </button>
        </div>
        {errors.beneficialOwners && <p className="mb-3 text-xs font-medium text-red-400">{errors.beneficialOwners}</p>}
        <p className="mb-3 text-xs text-[#71839a]">Total disclosed ownership across UBOs listed: <span className="font-semibold text-white">{totalUBOShare}%</span> — this is informational only; UBOs need not add up to 100% of the cap table.</p>
        {form.beneficialOwners.map((bo,i)=>{
          const linked=findCustomerByIdOrPan(customers,bo.existingCustomerId)
          return (
          <div key={i} className="mb-3 space-y-4 rounded-xl border border-[#293545] bg-[#0d121a] p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase text-[#71839a]">UBO {i+1}</span>
              {form.beneficialOwners.length>1&&<button type="button" onClick={()=>setOrgForm(p=>({...p,beneficialOwners:p.beneficialOwners.filter((_,idx)=>idx!==i)}))} className="text-red-400 hover:text-red-300"><Trash2 size={16}/></button>}
            </div>
            <LinkedCustomerControl customers={customers} existingCustomerId={bo.existingCustomerId} onChangeQuery={v=>updBO(i,{existingCustomerId:v})} onUnlink={()=>updBO(i,{existingCustomerId:''})}/>
            {linked ? (
              <LinkedCustomerSummary linked={linked}/>
            ) : <>
              <R3>
                <Field label="Name" required><input className={INPUT} value={bo.name} onChange={e=>updBO(i,{name:e.target.value})}/></Field>
                <Field label="PAN" required><input className={INPUT} maxLength={10} style={{textTransform:'uppercase'}} value={bo.panOrId} onChange={e=>updBO(i,{panOrId:e.target.value.toUpperCase()})}/></Field>
                <Field label="Aadhaar (masked reference)" required><input className={INPUT} maxLength={14} placeholder="XXXX-XXXX-1234" value={bo.aadhaar} onChange={e => updBO(i, { aadhaar: e.target.value.toUpperCase() })}/></Field>
              </R3>
              <R3>
                <Field label="Date of Birth"><input type="date" className={INPUT} value={bo.dob} onChange={e=>updBO(i,{dob:e.target.value})}/></Field>
                <Field label="Gender">
                  <select className={INPUT} value={bo.gender} onChange={e=>updBO(i,{gender:e.target.value})}>
                    <option value="">Select</option>{GENDERS.map(g=><option key={g}>{g}</option>)}
                  </select>
                </Field>
                <Field label="Nationality">
                  <select className={INPUT} value={bo.nationality} onChange={e=>updBO(i,{nationality:e.target.value})}>
                    {NATIONALITIES.map(n=><option key={n}>{n}</option>)}
                  </select>
                </Field>
              </R3>
              <R2>
                <Field label="Mobile"><input className={INPUT} maxLength={10} value={bo.mobile} onChange={e=>updBO(i,{mobile:e.target.value.replace(/\D/g,'')})}/></Field>
                <Field label="Email"><input type="email" className={INPUT} value={bo.email} onChange={e=>updBO(i,{email:e.target.value})}/></Field>
              </R2>
              <Field label="Residential Address"><input className={INPUT} value={bo.address} onChange={e=>updBO(i,{address:e.target.value})}/></Field>
            </>}
            <SL sub="Relationship-specific — these apply even when linked to an existing customer.">Ownership &amp; Control</SL>
            <R2>
              <Field label="Ownership %"><input type="number" className={INPUT} min={0} max={100} value={bo.sharePercentage} onKeyDown={blockNegativeNumberKeys} onChange={e=>positiveNumberInput(e,v=>updBO(i,{sharePercentage:v}))}/></Field>
              <Field label="Control %"><input type="number" className={INPUT} min={0} max={100} value={bo.controlPercentage} onKeyDown={blockNegativeNumberKeys} onChange={e=>positiveNumberInput(e,v=>updBO(i,{controlPercentage:v}))}/></Field>
            </R2>
            <R2>
              <Field label="Nature of Control" required>
                <select className={INPUT} value={bo.natureOfControl} onChange={e=>updBO(i,{natureOfControl:(e.target.value || '') as NatureOfControl|''})}>
                  <option value="">Select</option>{NATURE_OF_CONTROL_OPTIONS.map(n=><option key={n}>{n}</option>)}
                </select>
              </Field>
              <Field label="CERSAI Registration No. (if applicable)"><input className={INPUT} value={bo.cersaiRegistrationNo} onChange={e=>updBO(i,{cersaiRegistrationNo:e.target.value})}/></Field>
            </R2>
            <label className="flex items-center gap-2 text-sm font-medium text-[#b7c4d2]">
              <input type="checkbox" checked={bo.isPEP} onChange={e=>updBO(i,{isPEP:e.target.checked})}/>
              Politically Exposed Person (PEP)
            </label>
            
          </div>
        )})}
      </div>

      <div>
        <div className="mb-3 flex items-center justify-between">
          <SL>Authorized Signatories</SL>
          <button type="button" onClick={()=>setOrgForm(p=>({...p,authorizedSignatories:[...p.authorizedSignatories,mkSig()]}))} className="flex items-center gap-1.5 text-xs font-bold text-[#8ea5ff] hover:underline">
            <Plus size={13}/> Add Signatory
          </button>
        </div>
        {errors.authorizedSignatories && <p className="mb-3 text-xs font-medium text-red-400">{errors.authorizedSignatories}</p>}
        {form.authorizedSignatories.map((sig,i)=>{
          const linked=findCustomerByIdOrPan(customers,sig.existingCustomerId)
          return (
          <div key={sig.personId} className="mb-3 space-y-4 rounded-xl border border-[#293545] bg-[#0d121a] p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase text-[#71839a]">Signatory {i+1}</span>
              {form.authorizedSignatories.length>1&&<button type="button" onClick={()=>setOrgForm(p=>({...p,authorizedSignatories:p.authorizedSignatories.filter((_,idx)=>idx!==i)}))} className="text-red-400 hover:text-red-300"><Trash2 size={16}/></button>}
            </div>
            <LinkedCustomerControl customers={customers} existingCustomerId={sig.existingCustomerId} onChangeQuery={v=>updSig(i,{existingCustomerId:v})} onUnlink={()=>updSig(i,{existingCustomerId:''})}/>
            {linked ? (
              <LinkedCustomerSummary linked={linked} includeDobGender={false}/>
            ) : <>
              <R2>
                <Field label="Name" required><input className={INPUT} value={sig.name} onChange={e=>updSig(i,{name:e.target.value})}/></Field>
                <Field label="PAN" required><input className={INPUT} maxLength={10} style={{textTransform:'uppercase'}} value={sig.pan} onChange={e=>updSig(i,{pan:e.target.value.toUpperCase()})}/></Field>
              </R2>
              <R3>
                <Field label="Aadhaar (masked reference)"><input className={INPUT} maxLength={14} placeholder="XXXX-XXXX-1234" value={sig.aadhaar} onChange={e=>updSig(i,{aadhaar:e.target.value.toUpperCase()})}/></Field>
                <Field label="Mobile" required><input className={INPUT} maxLength={10} value={sig.mobile} onChange={e=>updSig(i,{mobile:e.target.value.replace(/\D/g,'')})}/></Field>
                <Field label="Email"><input type="email" className={INPUT} value={sig.email} onChange={e=>updSig(i,{email:e.target.value})}/></Field>
              </R3>
            </>}
            <SL sub="Relationship-specific — these apply even when linked to an existing customer.">Signing Authority</SL>
            <R2>
              <Field label="Designation"><input className={INPUT} value={sig.designation} onChange={e=>updSig(i,{designation:e.target.value})}/></Field>
              <Field label="Authority Type">
                <select className={INPUT} value={sig.authorityType} onChange={e=>updSig(i,{authorityType:e.target.value})}>
                  <option value="">Select</option>
                  {['Sole','Joint','Either or Survivor','Any Two'].map(a=><option key={a}>{a}</option>)}
                </select>
              </Field>
            </R2>
            <Field label="Scope / Limits"><input className={INPUT} placeholder="e.g. loan agreements up to ₹50,00,000; disbursement instructions" value={sig.scopeOfAuthority} onChange={e=>updSig(i,{scopeOfAuthority:e.target.value})}/></Field>
            <Field label="Board Resolution Reference"><input className={INPUT} placeholder="Resolution no. + date authorising this signatory" value={sig.boardResolutionRef} onChange={e=>updSig(i,{boardResolutionRef:e.target.value})}/></Field>
            <R2>
              <Field label="Effective Date"><input type="date" className={INPUT} value={sig.effectiveDate} onChange={e=>updSig(i,{effectiveDate:e.target.value})}/></Field>
              <Field label="Expiry Date"><input type="date" className={INPUT} value={sig.expiryDate} onChange={e=>updSig(i,{expiryDate:e.target.value})}/></Field>
            </R2>
            <p className="text-xs text-[#536579]">Specimen signature is captured as an uploaded document in the next step (Entity Documents → "Authorised Signatory Proof").</p>
          </div>
        )})}
      </div>
    </div>
  )}

  if(step===7) return (
    <div className="space-y-6">
      <div>
        <DocumentUploader title="Entity Documents" docs={form.documents} options={ENTITY_DOC_TYPE_OPTIONS} onAdd={addOrgDoc} onRemove={removeOrgDoc}/>
        {errors.documents && <div className="mt-2 text-xs font-medium text-red-400">{errors.documents}</div>}
      </div>
      <SignatureBlock
        title="Authorised Signature / eSign"
        form={form}
        onFile={file=>{setOrg('signatureFileName',file?.name??'');setOrg('signatureFileUrl',file?URL.createObjectURL(file):'');setOrg('signatureFile',file);setOrg('eSignStatus',file?'Signed':'Not Started')}}
        onRequestESign={()=>{setOrg('signatureFileName','eSign-request.pdf');setOrg('eSignStatus','Pending')}}
      />
      <LocationVerificationBlock form={form} reqLocation={reqLocation}/>
    </div>
  )

  // Step 8 — Review
  return (
    <div className="space-y-4">
      {[
        {title:'Source',rows:[['Source',form.source],form.source==='Branch'?['Branch',form.registeredBranch]:['Consumer App ID',form.consumerAppCustomerId],['Branch Name',form.branchName],['Branch ID',form.branchIdCode],['IFSC',form.ifscCode]]},
        {title:'Entity Details',rows:[['Legal Name',form.entityName],['Trade Name',form.tradeName||'—'],['Constitution',form.constitution||'—'],['Incorporated',form.incorporationDate],['Country',form.countryOfIncorporation],['State of Reg.',form.stateOfRegistration||'—'],['Years in Business',form.yearsInBusiness||'—'],['Employees',form.numberOfEmployees||'—']]},
        {title:'Registration & Tax',rows:[['PAN',form.pan],['GSTIN',form.gstin||'—'],['MCA Reg. No.',form.mcaRegistrationNo],['CIN',form.cin||'—'],['LLPIN',form.llpin||'—'],['TAN',form.tanNumber||'—'],['Udyam No.',form.udyamRegistrationNo||'—']]},
        {title:'Primary Contact',rows:[['Contact Name',form.primaryContactName],['Designation',form.primaryContactDesignation||'—'],['Mobile',form.mobile],['Email',form.email]]},
        {title:'Registered Address',rows:[['Line 1',form.registeredAddress.line1],['Landmark',form.registeredAddress.landmark||'—'],['City',form.registeredAddress.city],['State',form.registeredAddress.state],['PIN',form.registeredAddress.pincode]]},
        {title:'Operating Address',rows:form.operatingSameAsRegistered?[['Same as registered','Yes']]:[['Line 1',form.operatingAddress.line1],['Landmark',form.operatingAddress.landmark||'—'],['City',form.operatingAddress.city],['State',form.operatingAddress.state],['PIN',form.operatingAddress.pincode]]},
        {title:'Business & Financial',rows:[['Industry',form.industryType||'—'],['Sub-Industry',form.subIndustry||'—'],['Products/Services',form.productsServices||'—'],['Operating Locations',form.operatingLocations||'—'],['Turnover',formatCurrency(Number(form.annualTurnover)||0)],['Revenue',formatCurrency(Number(form.annualRevenue)||0)],['Profit',formatCurrency(Number(form.annualProfit)||0)],['Net Worth',formatCurrency(Number(form.netWorth)||0)],['Existing Debt',formatCurrency(Number(form.existingDebt)||0)]]},
        {title:'KYC',rows:[['CKYC Number',form.ckycNumber||'—']]},
        {title:'Key Persons',rows:form.keyPersons.filter(k=>k.name||findCustomerByIdOrPan(customers,k.existingCustomerId)).length?form.keyPersons.filter(k=>k.name||findCustomerByIdOrPan(customers,k.existingCustomerId)).map(k=>{const linked=findCustomerByIdOrPan(customers,k.existingCustomerId);return [k.role||'Person',`${linked?.name??k.name}${k.designation?` — ${k.designation}`:''}${k.din?` · DIN ${k.din}`:''}${k.ownershipPercentage?` (${k.ownershipPercentage}%)`:''}${linked?` · Linked ${linked.id}`:''}` as string]}):[['—','No key persons added']]},
        {title:'Beneficial Owners (UBO)',rows:form.beneficialOwners.filter(b=>b.name||findCustomerByIdOrPan(customers,b.existingCustomerId)).length?form.beneficialOwners.filter(b=>b.name||findCustomerByIdOrPan(customers,b.existingCustomerId)).map(b=>{const linked=findCustomerByIdOrPan(customers,b.existingCustomerId);return ['UBO',`${linked?.name??b.name}${b.sharePercentage?` — ${b.sharePercentage}% ownership`:''}${b.controlPercentage?` / ${b.controlPercentage}% control`:''}${b.natureOfControl?` (${b.natureOfControl})`:''}${b.isPEP?' · PEP':''}${linked?` · Linked ${linked.id}`:''}` as string]}):[['—','No UBOs added']]},
        {title:'Authorized Signatories',rows:form.authorizedSignatories.filter(s=>s.name||findCustomerByIdOrPan(customers,s.existingCustomerId)).length?form.authorizedSignatories.filter(s=>s.name||findCustomerByIdOrPan(customers,s.existingCustomerId)).map(s=>{const linked=findCustomerByIdOrPan(customers,s.existingCustomerId);return [s.designation||'Signatory',`${linked?.name??s.name}${s.authorityType?` (${s.authorityType})`:''}${s.boardResolutionRef?` · Resolution: ${s.boardResolutionRef}`:''}${linked?` · Linked ${linked.id}`:''}` as string]}):[['—','No signatories added']]},
        {title:'Documents',rows:form.documents.map(d=>[d.docType,d.fileName] as [string,string]).concat([['eSign',form.eSignStatus],['Location',form.locationVerified?'Verified':'Not verified']])},
      ].map(sec=>(
        <div key={sec.title} className="rounded-xl border border-[#293545] bg-[#0d121a] p-5">
          <div className="mb-3 text-xs font-bold uppercase tracking-wider text-[#71839a]">{sec.title}</div>
          <div className="space-y-1.5">
            {sec.rows.map(([l,v])=>(<div key={l} className="flex justify-between text-sm"><span className="text-[#71839a]">{l}</span><span className="font-medium text-white">{v||'—'}</span></div>))}
          </div>
        </div>
      ))}
    </div>
  )
}