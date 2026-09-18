import type { Customer } from './customer.types'

/**
 * Flattens a Customer record into a single CSV row shape. Kept explicit
 * (rather than a generic deep-flatten) so the exported column order and
 * names stay predictable for anyone opening the file in Excel/Sheets.
 */
const EXPORT_COLUMNS = [
  'id', 'name', 'firstName', 'middleName', 'lastName', 'type', 'status', 'statusReason', 'source', 'consumerAppCustomerId', 'registeredBranch',
  'dob', 'gender', 'maritalStatus', 'fatherSpouseName', 'pan', 'aadhaar', 'mobile', 'email',
  'address.type', 'address.line1', 'address.line2', 'address.city', 'address.district', 'address.state', 'address.country', 'address.pincode',
  'employment.type', 'employment.employerOrBusinessName', 'employment.designationOrBusinessType', 'employment.startDate', 'employment.employeeId', 'employment.department', 'employment.monthlySalaryGross', 'employment.salaryAccountBank', 'employment.existingEmployerLoans', 'employment.retirementDate',
  'financial.monthlyNetIncome', 'financial.monthlySalaryGross', 'financial.otherMonthlyIncome',
  'kycStatus', 'kycDetails.referenceNumber', 'kycDetails.verificationDate', 'kycDetails.verificationSource',
  'createdAt', 'createdBy', 'updatedAt', 'updatedBy',
] as const

function getPath(obj: any, path: string): string {
  const value = path.split('.').reduce((o, k) => (o == null ? undefined : o[k]), obj)
  return value === undefined || value === null ? '' : String(value)
}

function csvEscape(value: string): string {
  if (value.includes(',') || value.includes('"') || value.includes('\n')) {
    return `"${value.replace(/"/g, '""')}"`
  }
  return value
}

export function customersToCSV(customers: Customer[]): string {
  const header = EXPORT_COLUMNS.join(',')
  const rows = customers.map((c) => EXPORT_COLUMNS.map((col) => csvEscape(getPath(c, col))).join(','))
  return [header, ...rows].join('\n')
}

export function downloadCSV(filename: string, csv: string) {
  downloadBlob(filename, new Blob([csv], { type: 'text/csv;charset=utf-8;' }))
}

/** Like downloadCSV, but for a Blob that already came back from an API
 * response (see exportCustomers in src/api/customerApi.ts) rather than one
 * built locally from a CSV string. */
export function downloadBlob(filename: string, blob: Blob) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}

/** Minimal RFC4180-ish CSV line parser — handles quoted fields and escaped quotes. */
function parseCSVLine(line: string): string[] {
  const fields: string[] = []
  let cur = ''
  let inQuotes = false
  for (let i = 0; i < line.length; i++) {
    const ch = line[i]
    if (inQuotes) {
      if (ch === '"') {
        if (line[i + 1] === '"') { cur += '"'; i++ } else { inQuotes = false }
      } else {
        cur += ch
      }
    } else {
      if (ch === '"') inQuotes = true
      else if (ch === ',') { fields.push(cur); cur = '' }
      else cur += ch
    }
  }
  fields.push(cur)
  return fields
}

export interface ImportResult {
  imported: Customer[]
  skipped: { row: number; reason: string }[]
}

/**
 * Parses a CSV in the same shape customersToCSV() produces and builds new
 * Customer records. Rejects rows missing required fields or with a PAN
 * that already exists (edge cases the user explicitly needs handled).
 */
export function parseCustomersCSV(csvText: string, existing: Customer[], nextIdStart: number): ImportResult {
  const lines = csvText.split(/\r?\n/).filter((l) => l.trim().length > 0)
  if (lines.length < 2) return { imported: [], skipped: [] }

  const header = parseCSVLine(lines[0])
  const imported: Customer[] = []
  const skipped: { row: number; reason: string }[] = []
  const seenPans = new Set(existing.map((c) => c.pan.toUpperCase()))
  let nextId = nextIdStart

  for (let i = 1; i < lines.length; i++) {
    const cells = parseCSVLine(lines[i])
    const row: Record<string, string> = {}
    header.forEach((col, idx) => { row[col] = cells[idx] ?? '' })

    const name = row['name']?.trim()
    const pan = row['pan']?.trim().toUpperCase()
    const mobile = row['mobile']?.trim()
    const email = row['email']?.trim()

    if (!name || !pan || !mobile || !email) {
      skipped.push({ row: i + 1, reason: 'Missing required field (name, pan, mobile, or email)' })
      continue
    }
    if (seenPans.has(pan)) {
      skipped.push({ row: i + 1, reason: `Duplicate PAN ${pan}` })
      continue
    }

    const id = `C${String(nextId).padStart(3, '0')}`
    nextId++
    seenPans.add(pan)

    const now = new Date().toISOString().slice(0, 10)
    imported.push({
      id,
      type: (row['type'] as Customer['type']) || 'Individual',
      status: (row['status'] as Customer['status']) || 'Active',
      statusReason: row['statusReason'] || undefined,
      source: (row['source'] as Customer['source']) || 'Branch',
      consumerAppCustomerId: row['consumerAppCustomerId'] || undefined,
      registeredBranch: row['registeredBranch'] || undefined,
      createdAt: now,
      createdBy: 'IMPORT',
      name,
      firstName: row['firstName'] || undefined,
      middleName: row['middleName'] || undefined,
      lastName: row['lastName'] || undefined,
      dob: row['dob'] || '',
      gender: (row['gender'] as Customer['gender']) || undefined,
      maritalStatus: (row['maritalStatus'] as any) || undefined,
      fatherSpouseName: row['fatherSpouseName'] || undefined,
      pan,
      aadhaar: row['aadhaar'] || '',
      mobile,
      email,
      address: {
        type: (row['address.type'] as Customer['address']['type']) || 'Permanent',
        line1: row['address.line1'] || '',
        line2: row['address.line2'] || undefined,
        city: row['address.city'] || '',
        district: row['address.district'] || undefined,
        state: row['address.state'] || '',
        country: row['address.country'] || 'India',
        pincode: row['address.pincode'] || '',
      },
      employment: {
        type: (row['employment.type'] as Customer['employment']['type']) || 'Salaried',
        employerOrBusinessName: row['employment.employerOrBusinessName'] || '',
        designationOrBusinessType: row['employment.designationOrBusinessType'] || undefined,
        startDate: row['employment.startDate'] || undefined,
        employeeId: row['employment.employeeId'] || undefined,
        department: row['employment.department'] || undefined,
        monthlySalaryGross: Number(row['employment.monthlySalaryGross']) || undefined,
        salaryAccountBank: row['employment.salaryAccountBank'] || undefined,
        existingEmployerLoans: Number(row['employment.existingEmployerLoans']) || undefined,
        retirementDate: row['employment.retirementDate'] || undefined,
      },
      financial: {
        monthlyNetIncome: Number(row['financial.monthlyNetIncome']) || 0,
        monthlySalaryGross: Number(row['financial.monthlySalaryGross']) || undefined,
        otherMonthlyIncome: Number(row['financial.otherMonthlyIncome']) || 0,
      },
      kycStatus: (row['kycStatus'] as Customer['kycStatus']) || 'Pending',
      kycDetails: {
        referenceNumber: row['kycDetails.referenceNumber'] || undefined,
        verificationDate: row['kycDetails.verificationDate'] || undefined,
        verificationSource: row['kycDetails.verificationSource'] || undefined,
        remarks: 'Imported via CSV.',
      },
      documents: [],
      activity: [{ id: `AC-${id}-1`, date: now, description: 'Customer imported via CSV', actor: 'IMPORT' }],
    })
  }

  return { imported, skipped }
}