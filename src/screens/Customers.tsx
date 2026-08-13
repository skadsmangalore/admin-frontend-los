import { useState } from 'react'
import { CUSTOMERS, LOAN_APPLICATIONS } from '../data'

type CustomerStatus = 'Active' | 'Inactive'

interface CustomerExt {
  Aadhaar: string
  id: string
  name: string
  pan: string
  mobile: string
  email: string
  type: 'Individual' | 'Organisation'
  kycStatus: 'Pending' | 'In Review' | 'Verified' | 'Rejected'
  branch: string
  createdAt: string
  income: number
  creditScore: number
  activeStatus: CustomerStatus
  isDeleted?: boolean
}

const KYC_COLOR: Record<string, string> = {
  Verified: '#22c55e',
  'In Review': '#f5a623',
  Pending: '#6a8298',
  Rejected: '#f0455f',
}

const BRANCHES = [
  'Mumbai Main', 'Bangalore Koramangala', 'Chennai Anna Nagar', 'Kochi Ernakulam',
  'Ahmedabad CG Road', 'Hyderabad Banjara Hills', 'Delhi Connaught Place', 'Pune FC Road',
]

const emptyForm = {
  name: '',
  type: 'Individual' as 'Individual' | 'Organisation',
  pan: '',
  Aadhaar: '',
  mobile: '',
  email: '',
  branch: BRANCHES[0],
  income: '',
}

interface CustomersProps {
  onStartNewApplication?: (customer: {
    id: string
    name: string
    pan: string
    Aadhaar: string
    mobile: string
    email: string
  }) => void
}

function normalizePAN(value: string): string {
  return value.replace(/\s/g, '').toUpperCase()
}

function normalizeAadhaar(value: string): string {
  return value.replace(/\D/g, '').slice(0, 12)
}

function isValidPAN(pan: string): boolean {
  return /^[A-Z]{5}[0-9]{4}[A-Z]$/.test(pan)
}

function isValidAadhaar(aadhaar: string): boolean {
  return /^\d{12}$/.test(aadhaar)
}

function maskAadhaar(aadhaar: string): string {
  if (!aadhaar || aadhaar.length !== 12) return '—'
  return `XXXX-XXXX-${aadhaar.slice(-4)}`
}

export default function Customers({ onStartNewApplication }: CustomersProps) {
  const [customers, setCustomers] = useState<CustomerExt[]>(
    CUSTOMERS.map(c => ({
      ...c,
      Aadhaar: c.Aadhaar ?? '',
      activeStatus: 'Active' as CustomerStatus,
    }))
  )
  const [search, setSearch] = useState('')
  const [kycFilter, setKycFilter] = useState<string>('All')
  const [activeFilter, setActiveFilter] = useState<string>('All')
  const [selected, setSelected] = useState<string | null>(null)

  // Panel mode: detail, add, edit, delete-confirm
  const [panelMode, setPanelMode] = useState<'detail' | 'add' | 'edit' | 'delete-confirm'>('detail')

  const [addForm, setAddForm] = useState(emptyForm)
  const [dupWarning, setDupWarning] = useState(false)
  const [editForm, setEditForm] = useState(emptyForm)
  const [deleteConfirmName, setDeleteConfirmName] = useState('')

  const filtered = customers.filter(c => {
    if (c.isDeleted) return false

    const searchValue = search.toLowerCase().trim()

    const matchSearch =
      c.name.toLowerCase().includes(searchValue) ||
      normalizePAN(c.pan).toLowerCase().includes(searchValue) ||
      c.Aadhaar.includes(searchValue) ||
      c.mobile.includes(searchValue)

    const matchKyc = kycFilter === 'All' || c.kycStatus === kycFilter
    const matchActive = activeFilter === 'All' || c.activeStatus === activeFilter

    return matchSearch && matchKyc && matchActive
  })

  const detail = customers.find(c => c.id === selected)
  const detailApps = detail
    ? LOAN_APPLICATIONS.filter(a => a.customerId === detail.id)
    : []
  const hasApps = detailApps.length > 0

  // ── Add Customer ──────────────────────────────────────────────────────────────
  function openAdd() {
    setSelected(null)
    setAddForm({ ...emptyForm })
    setDupWarning(false)
    setPanelMode('add')
  }

  function handleAddSubmit(e: React.FormEvent) {
    e.preventDefault()

    const pan = normalizePAN(addForm.pan)
    const Aadhaar = normalizeAadhaar(addForm.Aadhaar)

    if (!isValidPAN(pan)) {
      alert('Invalid PAN. PAN must be in the format ABCDE1234F.')
      return
    }

    if (!isValidAadhaar(Aadhaar)) {
      alert('Invalid Aadhaar. Aadhaar must contain exactly 12 digits.')
      return
    }

    const panDuplicate = customers.find(
      c => !c.isDeleted && normalizePAN(c.pan) === pan
    )

    const aadhaarDuplicate = customers.find(
      c => !c.isDeleted && normalizeAadhaar(c.Aadhaar) === Aadhaar
    )

    if ((panDuplicate || aadhaarDuplicate) && !dupWarning) {
      setDupWarning(true)
      return
    }

    const id = `C${String(customers.length + 1).padStart(3, '0')}`

    const newCustomer: CustomerExt = {
      id,
      name: addForm.name.trim(),
      pan,
      Aadhaar,
      mobile: addForm.mobile.trim(),
      email: addForm.email.trim(),
      type: addForm.type,
      kycStatus: 'Pending',
      branch: addForm.branch,
      createdAt: new Date().toISOString().slice(0, 10),
      income: parseInt(addForm.income, 10) || 0,
      creditScore: 0,
      activeStatus: 'Active',
    }

    setCustomers(prev => [...prev, newCustomer])
    setSelected(id)
    setPanelMode('detail')
    setAddForm({ ...emptyForm })
    setDupWarning(false)
  }

  // ── Edit Customer ─────────────────────────────────────────────────────────────
  function openEdit() {
    if (!detail) return

    setEditForm({
      name: detail.name,
      type: detail.type,
      pan: detail.pan,
      Aadhaar: detail.Aadhaar,
      mobile: detail.mobile,
      email: detail.email,
      branch: detail.branch,
      income: String(detail.income),
    })

    setPanelMode('edit')
  }

  function handleEditSubmit(e: React.FormEvent) {
    e.preventDefault()

    if (!detail) return

    const pan = normalizePAN(editForm.pan)
    const Aadhaar = normalizeAadhaar(editForm.Aadhaar)

    if (!isValidPAN(pan)) {
      alert('Invalid PAN. PAN must be in the format ABCDE1234F.')
      return
    }

    if (!isValidAadhaar(Aadhaar)) {
      alert('Invalid Aadhaar. Aadhaar must contain exactly 12 digits.')
      return
    }

    const panDuplicate = customers.find(
      c =>
        c.id !== detail.id &&
        !c.isDeleted &&
        normalizePAN(c.pan) === pan
    )

    const aadhaarDuplicate = customers.find(
      c =>
        c.id !== detail.id &&
        !c.isDeleted &&
        normalizeAadhaar(c.Aadhaar) === Aadhaar
    )

    if (panDuplicate || aadhaarDuplicate) {
      alert('Another customer already uses this PAN or Aadhaar.')
      return
    }

    setCustomers(prev =>
      prev.map(c =>
        c.id !== detail.id
          ? c
          : {
              ...c,
              name: editForm.name.trim(),
              type: editForm.type,
              pan: detail.kycStatus === 'Verified' ? c.pan : pan,
              Aadhaar: detail.kycStatus === 'Verified' ? c.Aadhaar : Aadhaar,
              mobile: editForm.mobile.trim(),
              email: editForm.email.trim(),
              branch: editForm.branch,
              income: parseInt(editForm.income, 10) || c.income,
            }
      )
    )

    setPanelMode('detail')
  }

  // ── Deactivate / Reactivate ───────────────────────────────────────────────────
  function toggleActiveStatus() {
    if (!detail) return

    setCustomers(prev =>
      prev.map(c =>
        c.id !== detail.id
          ? c
          : {
              ...c,
              activeStatus: c.activeStatus === 'Active' ? 'Inactive' : 'Active',
            }
      )
    )
  }

  // ── Delete ────────────────────────────────────────────────────────────────────
  function handleDelete() {
    if (!detail) return

    setCustomers(prev =>
      prev.map(c =>
        c.id !== detail.id ? c : { ...c, isDeleted: true }
      )
    )

    setSelected(null)
    setPanelMode('detail')
    setDeleteConfirmName('')
  }

  const showPanel = selected !== null || panelMode === 'add'

  return (
    <div className="flex h-full" style={{ minHeight: 0 }}>
      {/* ── LEFT: List ── */}
      <div className="flex flex-col flex-1 min-w-0">
        {/* Toolbar */}
        <div
          className="px-6 py-3 flex items-center gap-3"
          style={{ borderBottom: '1px solid #1a2030' }}
        >
          <input
            className="flex-1 px-3 py-1.5 rounded text-[11px] font-mono outline-none"
            style={{
              background: '#0e1520',
              border: '1px solid #1a2030',
              color: '#c8d8e8',
            }}
            placeholder="Search by name, PAN, Aadhaar, mobile..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />

          {/* KYC filters */}
          <div className="flex gap-1">
            {['All', 'Pending', 'In Review', 'Verified', 'Rejected'].map(f => (
              <button
                key={f}
                onClick={() => setKycFilter(f)}
                className="px-2.5 py-1.5 text-[10px] font-mono rounded transition-all"
                style={{
                  background: kycFilter === f ? '#1a3a6a' : '#0e1520',
                  color: kycFilter === f ? '#5ba3ff' : '#6a8298',
                  border: `1px solid ${kycFilter === f ? '#2a4a8a' : '#1a2030'}`,
                }}
              >
                {f}
              </button>
            ))}
          </div>

          <button
            onClick={openAdd}
            className="px-3 py-1.5 text-[10px] font-mono rounded transition-all"
            style={{ background: '#5ba3ff', color: '#000', fontWeight: 600 }}
          >
            + New Customer
          </button>
        </div>

        {/* Active status filter row */}
        <div
          className="px-6 py-2 flex items-center gap-3"
          style={{ borderBottom: '1px solid #1a2030' }}
        >
          <span
            className="text-[9px] font-mono uppercase"
            style={{ color: '#3a5060' }}
          >
            Active Status
          </span>

          <div className="flex gap-1">
            {['All', 'Active', 'Inactive'].map(f => (
              <button
                key={f}
                onClick={() => setActiveFilter(f)}
                className="px-2.5 py-1 text-[10px] font-mono rounded transition-all"
                style={{
                  background:
                    activeFilter === f
                      ? f === 'Active'
                        ? '#22c55e22'
                        : f === 'Inactive'
                          ? '#6a829822'
                          : '#1a3a6a'
                      : '#0e1520',
                  color:
                    activeFilter === f
                      ? f === 'Active'
                        ? '#22c55e'
                        : f === 'Inactive'
                          ? '#6a8298'
                          : '#5ba3ff'
                      : '#6a8298',
                  border: `1px solid ${
                    activeFilter === f
                      ? f === 'Active'
                        ? '#22c55e44'
                        : f === 'Inactive'
                          ? '#6a829844'
                          : '#2a4a8a'
                      : '#1a2030'
                  }`,
                }}
              >
                {f}
              </button>
            ))}
          </div>

          {/* Stats row */}
          <div className="flex gap-4 ml-auto">
            {[
              { label: 'Total', value: customers.length, color: '#5ba3ff' },
              {
                label: 'Verified',
                value: customers.filter(c => c.kycStatus === 'Verified').length,
                color: '#22c55e',
              },
              {
                label: 'In Review',
                value: customers.filter(c => c.kycStatus === 'In Review').length,
                color: '#f5a623',
              },
              {
                label: 'Pending',
                value: customers.filter(c => c.kycStatus === 'Pending').length,
                color: '#6a8298',
              },
              {
                label: 'Rejected',
                value: customers.filter(c => c.kycStatus === 'Rejected').length,
                color: '#f0455f',
              },
            ].map(s => (
              <div key={s.label} className="flex items-center gap-1.5">
                <span
                  className="text-[9px] font-mono uppercase"
                  style={{ color: '#3a5060' }}
                >
                  {s.label}
                </span>
                <span
                  className="text-[11px] font-mono font-bold"
                  style={{ color: s.color }}
                >
                  {s.value}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Table */}
        <div className="flex-1 overflow-y-auto">
          <table className="w-full text-[11px]">
            <thead className="sticky top-0" style={{ background: '#0a0f1a' }}>
              <tr style={{ borderBottom: '1px solid #1a2030' }}>
                {[
                  'Customer ID',
                  'Name',
                  'Type',
                  'PAN',
                  'Aadhaar',
                  'Mobile',
                  'Branch',
                  'CIBIL',
                  'Income/mo',
                  'KYC Status',
                  'Joined',
                  'Status',
                ].map(h => (
                  <th
                    key={h}
                    className="text-left px-4 py-2 text-[9px] font-mono uppercase tracking-wider whitespace-nowrap"
                    style={{ color: '#3a5060' }}
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>

            <tbody>
              {filtered.map(c => (
                <tr
                  key={c.id}
                  className="cursor-pointer transition-all"
                  style={{
                    borderBottom: '1px solid #0e1520',
                    background: selected === c.id ? '#1a2a3a' : 'transparent',
                  }}
                  onClick={() => {
                    setSelected(c.id === selected ? null : c.id)
                    setPanelMode('detail')
                  }}
                >
                  <td
                    className="px-4 py-2.5 font-mono"
                    style={{ color: '#5ba3ff' }}
                  >
                    {c.id}
                  </td>

                  <td
                    className="px-4 py-2.5 font-medium"
                    style={{ color: '#c8d8e8' }}
                  >
                    {c.name}
                  </td>

                  <td className="px-4 py-2.5">
                    <Badge
                      label={c.type}
                      color={c.type === 'Individual' ? '#5ba3ff' : '#f5a623'}
                    />
                  </td>

                  <td
                    className="px-4 py-2.5 font-mono text-[10px]"
                    style={{ color: '#6a8298' }}
                  >
                    {c.pan}
                  </td>

                  <td
                    className="px-4 py-2.5 font-mono text-[10px]"
                    style={{ color: '#6a8298' }}
                  >
                    {maskAadhaar(c.Aadhaar)}
                  </td>

                  <td
                    className="px-4 py-2.5 font-mono"
                    style={{ color: '#6a8298' }}
                  >
                    {c.mobile}
                  </td>

                  <td
                    className="px-4 py-2.5 text-[10px]"
                    style={{ color: '#6a8298' }}
                  >
                    {c.branch}
                  </td>

                  <td
                    className="px-4 py-2.5 font-mono"
                    style={{
                      color:
                        c.creditScore >= 700
                          ? '#22c55e'
                          : c.creditScore >= 650
                            ? '#f5a623'
                            : '#f0455f',
                    }}
                  >
                    {c.creditScore || '—'}
                  </td>

                  <td
                    className="px-4 py-2.5 font-mono"
                    style={{ color: '#c8d8e8' }}
                  >
                    ₹{c.income.toLocaleString('en-IN')}
                  </td>

                  <td className="px-4 py-2.5">
                    <Badge
                      label={c.kycStatus}
                      color={KYC_COLOR[c.kycStatus]}
                    />
                  </td>

                  <td
                    className="px-4 py-2.5 font-mono text-[10px]"
                    style={{ color: '#3a5060' }}
                  >
                    {c.createdAt}
                  </td>

                  <td className="px-4 py-2.5">
                    <Badge
                      label={c.activeStatus}
                      color={
                        c.activeStatus === 'Active' ? '#22c55e' : '#6a8298'
                      }
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* ── RIGHT: Panel ── */}
      {showPanel && (
        <div
          className="flex flex-col"
          style={{
            width: 320,
            borderLeft: '1px solid #1a2030',
            background: '#0a0f1a',
            overflowY: 'auto',
          }}
        >
          {/* ── ADD FORM ── */}
          {panelMode === 'add' && (
            <form onSubmit={handleAddSubmit} className="flex flex-col h-full">
              <div
                className="px-5 py-4 flex items-center justify-between"
                style={{ borderBottom: '1px solid #1a2030' }}
              >
                <span
                  className="text-[11px] font-semibold"
                  style={{ color: '#c8d8e8' }}
                >
                  New Customer
                </span>

                <button
                  type="button"
                  onClick={() => {
                    setPanelMode('detail')
                    setSelected(null)
                  }}
                  className="text-[10px] font-mono"
                  style={{ color: '#6a8298' }}
                >
                  ✕
                </button>
              </div>

              <div className="px-5 py-4 space-y-3 flex-1 overflow-y-auto">
                {/* Duplicate warning */}
                {dupWarning && (() => {
                  const pan = normalizePAN(addForm.pan)
                  const Aadhaar = normalizeAadhaar(addForm.Aadhaar)

                  const duplicate = customers.find(
                    c =>
                      !c.isDeleted &&
                      (
                        normalizePAN(c.pan) === pan ||
                        normalizeAadhaar(c.Aadhaar) === Aadhaar
                      )
                  )

                  return (
                    <div
                      className="rounded p-3 space-y-2"
                      style={{
                        background: '#f5a62318',
                        border: '1px solid #f5a62344',
                      }}
                    >
                      <div
                        className="text-[10px] font-mono"
                        style={{ color: '#f5a623' }}
                      >
                        ⚠ A customer with this PAN or Aadhaar already exists.
                      </div>

                      <div className="flex gap-2">
                        <button
                          type="submit"
                          className="flex-1 py-1 text-[9px] font-mono rounded"
                          style={{
                            background: '#f5a62222',
                            color: '#f5a623',
                            border: '1px solid #f5a62244',
                          }}
                        >
                          Continue Anyway
                        </button>

                        <button
                          type="button"
                          disabled={!duplicate}
                          onClick={() => {
                            if (duplicate) {
                              setSelected(duplicate.id)
                              setPanelMode('detail')
                              setDupWarning(false)
                            }
                          }}
                          className="flex-1 py-1 text-[9px] font-mono rounded"
                          style={{
                            background: '#1a2030',
                            color: '#c8d8e8',
                          }}
                        >
                          View Existing
                        </button>
                      </div>
                    </div>
                  )
                })()}

                <FormField label="Full Name *">
                  <input
                    required
                    type="text"
                    placeholder="e.g. Rajesh Kumar Sharma"
                    className={INPUT}
                    value={addForm.name}
                    onChange={e => {
                      setAddForm(p => ({ ...p, name: e.target.value }))
                      setDupWarning(false)
                    }}
                  />
                </FormField>

                <FormField label="Type">
                  <div className="flex gap-1">
                    {(['Individual', 'Organisation'] as const).map(t => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setAddForm(p => ({ ...p, type: t }))}
                        className="flex-1 py-1.5 text-[10px] font-mono rounded"
                        style={{
                          background:
                            addForm.type === t ? '#5ba3ff22' : '#0e1520',
                          color:
                            addForm.type === t ? '#5ba3ff' : '#6a8298',
                          border: `1px solid ${
                            addForm.type === t ? '#5ba3ff44' : '#1a2030'
                          }`,
                        }}
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                </FormField>

                <FormField label="PAN *">
                  <input
                    required
                    type="text"
                    maxLength={10}
                    placeholder="ABCDE1234F"
                    className={INPUT}
                    value={addForm.pan}
                    onChange={e => {
                      setAddForm(p => ({
                        ...p,
                        pan: normalizePAN(e.target.value),
                      }))
                      setDupWarning(false)
                    }}
                  />
                </FormField>

                <FormField label="Aadhaar *">
                  <input
                    required
                    type="text"
                    inputMode="numeric"
                    autoComplete="off"
                    maxLength={12}
                    placeholder="123412341234"
                    className={INPUT}
                    value={addForm.Aadhaar}
                    onChange={e => {
                      setAddForm(p => ({
                        ...p,
                        Aadhaar: normalizeAadhaar(e.target.value),
                      }))
                      setDupWarning(false)
                    }}
                  />
                </FormField>

                <FormField label="Mobile *">
                  <input
                    required
                    type="tel"
                    placeholder="10-digit mobile"
                    className={INPUT}
                    value={addForm.mobile}
                    onChange={e =>
                      setAddForm(p => ({ ...p, mobile: e.target.value }))
                    }
                  />
                </FormField>

                <FormField label="Email *">
                  <input
                    required
                    type="email"
                    placeholder="user@example.com"
                    className={INPUT}
                    value={addForm.email}
                    onChange={e =>
                      setAddForm(p => ({ ...p, email: e.target.value }))
                    }
                  />
                </FormField>

                <FormField label="Branch *">
                  <select
                    required
                    className={INPUT}
                    value={addForm.branch}
                    onChange={e =>
                      setAddForm(p => ({ ...p, branch: e.target.value }))
                    }
                  >
                    {BRANCHES.map(b => (
                      <option key={b}>{b}</option>
                    ))}
                  </select>
                </FormField>

                <FormField label="Monthly Income (₹) *">
                  <input
                    required
                    type="number"
                    min="0"
                    placeholder="e.g. 75000"
                    className={INPUT}
                    value={addForm.income}
                    onChange={e =>
                      setAddForm(p => ({ ...p, income: e.target.value }))
                    }
                  />
                </FormField>

                <div
                  className="text-[9px] font-mono"
                  style={{ color: '#3a5060' }}
                >
                  KYC Status defaults to Pending. Customer ID and Joined date
                  are system-generated.
                </div>
              </div>

              <div
                className="px-5 py-4 flex gap-2"
                style={{ borderTop: '1px solid #1a2030' }}
              >
                <button
                  type="button"
                  onClick={() => {
                    setPanelMode('detail')
                    setSelected(null)
                  }}
                  className="flex-1 py-2 text-[10px] font-mono rounded"
                  style={{ background: '#1a2030', color: '#6a8298' }}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="flex-1 py-2 text-[10px] font-mono rounded font-bold"
                  style={{ background: '#5ba3ff', color: '#000' }}
                >
                  Create Customer
                </button>
              </div>
            </form>
          )}

          {/* ── EDIT FORM ── */}
          {panelMode === 'edit' && detail && (
            <form onSubmit={handleEditSubmit} className="flex flex-col h-full">
              <div
                className="px-5 py-4 flex items-center justify-between"
                style={{ borderBottom: '1px solid #1a2030' }}
              >
                <span
                  className="text-[11px] font-semibold"
                  style={{ color: '#c8d8e8' }}
                >
                  Edit — {detail.name}
                </span>

                <button
                  type="button"
                  onClick={() => setPanelMode('detail')}
                  className="text-[10px] font-mono"
                  style={{ color: '#6a8298' }}
                >
                  ✕
                </button>
              </div>

              <div className="px-5 py-4 space-y-3 flex-1 overflow-y-auto">
                <FormField label="Full Name *">
                  <input
                    required
                    type="text"
                    className={INPUT}
                    value={editForm.name}
                    onChange={e =>
                      setEditForm(p => ({ ...p, name: e.target.value }))
                    }
                  />
                </FormField>

                <FormField label="Type">
                  <div className="flex gap-1">
                    {(['Individual', 'Organisation'] as const).map(t => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setEditForm(p => ({ ...p, type: t }))}
                        className="flex-1 py-1.5 text-[10px] font-mono rounded"
                        style={{
                          background:
                            editForm.type === t ? '#5ba3ff22' : '#0e1520',
                          color:
                            editForm.type === t ? '#5ba3ff' : '#6a8298',
                          border: `1px solid ${
                            editForm.type === t ? '#5ba3ff44' : '#1a2030'
                          }`,
                        }}
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                </FormField>

                <FormField label="PAN">
                  {detail.kycStatus === 'Verified' ? (
                    <div>
                      <input
                        readOnly
                        className={INPUT}
                        value={editForm.pan}
                        style={{ color: '#3a5060', cursor: 'not-allowed' }}
                      />
                      <div
                        className="text-[8px] font-mono mt-0.5"
                        style={{ color: '#3a5060' }}
                      >
                        PAN is locked — KYC Verified
                      </div>
                    </div>
                  ) : (
                    <input
                      type="text"
                      maxLength={10}
                      className={INPUT}
                      value={editForm.pan}
                      onChange={e =>
                        setEditForm(p => ({
                          ...p,
                          pan: normalizePAN(e.target.value),
                        }))
                      }
                    />
                  )}
                </FormField>

                <FormField label="Aadhaar">
                  {detail.kycStatus === 'Verified' ? (
                    <div>
                      <input
                        readOnly
                        className={INPUT}
                        value={maskAadhaar(editForm.Aadhaar)}
                        style={{ color: '#3a5060', cursor: 'not-allowed' }}
                      />
                      <div
                        className="text-[8px] font-mono mt-0.5"
                        style={{ color: '#3a5060' }}
                      >
                        Aadhaar is locked — KYC Verified
                      </div>
                    </div>
                  ) : (
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={12}
                      className={INPUT}
                      value={editForm.Aadhaar}
                      onChange={e =>
                        setEditForm(p => ({
                          ...p,
                          Aadhaar: normalizeAadhaar(e.target.value),
                        }))
                      }
                    />
                  )}
                </FormField>

                <FormField label="Mobile *">
                  <input
                    required
                    type="tel"
                    className={INPUT}
                    value={editForm.mobile}
                    onChange={e =>
                      setEditForm(p => ({ ...p, mobile: e.target.value }))
                    }
                  />
                </FormField>

                <FormField label="Email *">
                  <input
                    required
                    type="email"
                    className={INPUT}
                    value={editForm.email}
                    onChange={e =>
                      setEditForm(p => ({ ...p, email: e.target.value }))
                    }
                  />
                </FormField>

                <FormField label="Branch *">
                  <select
                    required
                    className={INPUT}
                    value={editForm.branch}
                    onChange={e =>
                      setEditForm(p => ({ ...p, branch: e.target.value }))
                    }
                  >
                    {BRANCHES.map(b => (
                      <option key={b}>{b}</option>
                    ))}
                  </select>
                </FormField>

                <FormField label="Monthly Income (₹) *">
                  <input
                    required
                    type="number"
                    min="0"
                    className={INPUT}
                    value={editForm.income}
                    onChange={e =>
                      setEditForm(p => ({ ...p, income: e.target.value }))
                    }
                  />
                </FormField>

                <div className="pt-1">
                  <div
                    className="text-[9px] font-mono uppercase mb-1"
                    style={{ color: '#3a5060' }}
                  >
                    KYC Status (read-only)
                  </div>
                  <Badge
                    label={detail.kycStatus}
                    color={KYC_COLOR[detail.kycStatus]}
                  />
                </div>
              </div>

              <div
                className="px-5 py-4 flex gap-2"
                style={{ borderTop: '1px solid #1a2030' }}
              >
                <button
                  type="button"
                  onClick={() => setPanelMode('detail')}
                  className="flex-1 py-2 text-[10px] font-mono rounded"
                  style={{ background: '#1a2030', color: '#6a8298' }}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="flex-1 py-2 text-[10px] font-mono rounded font-bold"
                  style={{ background: '#5ba3ff', color: '#000' }}
                >
                  Save Changes
                </button>
              </div>
            </form>
          )}

          {/* ── DELETE CONFIRM ── */}
          {panelMode === 'delete-confirm' && detail && (
            <div className="flex flex-col h-full">
              <div
                className="px-5 py-4 flex items-center justify-between"
                style={{ borderBottom: '1px solid #1a2030' }}
              >
                <span
                  className="text-[11px] font-semibold"
                  style={{ color: '#f0455f' }}
                >
                  Delete Customer
                </span>

                <button
                  onClick={() => setPanelMode('detail')}
                  className="text-[10px] font-mono"
                  style={{ color: '#6a8298' }}
                >
                  ✕
                </button>
              </div>

              <div className="px-5 py-4 space-y-4 flex-1">
                <div
                  className="rounded p-3"
                  style={{
                    background: '#f0455f10',
                    border: '1px solid #f0455f30',
                  }}
                >
                  <p
                    className="text-[10px] font-mono leading-relaxed"
                    style={{ color: '#f0455f' }}
                  >
                    The customer record for <strong>{detail.name}</strong> (
                    {detail.id}) will be removed from active records. This can
                    be reversed by an administrator.
                  </p>
                </div>

                <div>
                  <label
                    className="block text-[9px] font-mono uppercase mb-1.5"
                    style={{ color: '#3a5060' }}
                  >
                    Type the customer name to confirm
                  </label>

                  <input
                    type="text"
                    className={INPUT}
                    placeholder={detail.name}
                    value={deleteConfirmName}
                    onChange={e => setDeleteConfirmName(e.target.value)}
                  />
                </div>
              </div>

              <div
                className="px-5 py-4 flex gap-2"
                style={{ borderTop: '1px solid #1a2030' }}
              >
                <button
                  onClick={() => setPanelMode('detail')}
                  className="flex-1 py-2 text-[10px] font-mono rounded"
                  style={{ background: '#1a2030', color: '#6a8298' }}
                >
                  Cancel
                </button>

                <button
                  onClick={handleDelete}
                  disabled={deleteConfirmName !== detail.name}
                  className="flex-1 py-2 text-[10px] font-mono rounded font-bold"
                  style={{
                    background:
                      deleteConfirmName === detail.name ? '#f0455f' : '#1a2030',
                    color:
                      deleteConfirmName === detail.name ? '#fff' : '#3a5060',
                    cursor:
                      deleteConfirmName === detail.name
                        ? 'pointer'
                        : 'not-allowed',
                  }}
                >
                  Delete Customer Record
                </button>
              </div>
            </div>
          )}

          {/* ── DETAIL VIEW ── */}
          {panelMode === 'detail' && detail && (
            <>
              <div
                className="px-5 py-4"
                style={{ borderBottom: '1px solid #1a2030' }}
              >
                <div className="flex items-start justify-between mb-2">
                  <div>
                    <div
                      className="text-xs font-semibold mb-0.5"
                      style={{ color: '#c8d8e8' }}
                    >
                      {detail.name}
                    </div>
                    <div
                      className="text-[10px] font-mono"
                      style={{ color: '#3a5060' }}
                    >
                      {detail.id} · {detail.type}
                    </div>
                  </div>

                  <div className="flex flex-col items-end gap-1">
                    <Badge
                      label={detail.kycStatus}
                      color={KYC_COLOR[detail.kycStatus]}
                    />
                    <Badge
                      label={detail.activeStatus}
                      color={
                        detail.activeStatus === 'Active'
                          ? '#22c55e'
                          : '#6a8298'
                      }
                    />
                  </div>
                </div>
              </div>

              <div className="px-5 py-4 space-y-4 flex-1 overflow-y-auto">
                <Section title="Profile">
                  <Field label="PAN" value={detail.pan} mono />
                  <Field
                    label="Aadhaar"
                    value={maskAadhaar(detail.Aadhaar)}
                    mono
                  />
                  <Field label="Mobile" value={detail.mobile} mono />
                  <Field label="Email" value={detail.email} />
                  <Field label="Branch" value={detail.branch} />
                  <Field label="Joined" value={detail.createdAt} mono />
                </Section>

                <Section title="Financial Profile">
                  <Field
                    label="Monthly Income"
                    value={`₹${detail.income.toLocaleString('en-IN')}`}
                    mono
                  />
                  <Field
                    label="Annual Income"
                    value={`₹${(detail.income * 12).toLocaleString('en-IN')}`}
                    mono
                  />
                  <Field
                    label="CIBIL Score"
                    value={
                      detail.creditScore
                        ? String(detail.creditScore)
                        : 'Not assessed'
                    }
                    mono
                    color={
                      detail.creditScore >= 700
                        ? '#22c55e'
                        : detail.creditScore >= 650
                          ? '#f5a623'
                          : detail.creditScore > 0
                            ? '#f0455f'
                            : '#3a5060'
                    }
                  />
                  <Field
                    label="Max Loan Eligibility"
                    value={`₹${(detail.income * 60).toLocaleString('en-IN')}`}
                    mono
                    color="#5ba3ff"
                  />
                </Section>

                <Section title="Documents">
                  {[
                    'PAN Card',
                    'Aadhaar',
                    'Income Proof (Form 16)',
                    'Bank Statement (6m)',
                    'Address Proof',
                  ].map((doc, i) => (
                    <div
                      key={doc}
                      className="flex items-center justify-between py-1"
                      style={{ borderBottom: '1px solid #0e1520' }}
                    >
                      <span
                        className="text-[10px]"
                        style={{ color: '#c8d8e8' }}
                      >
                        {doc}
                      </span>
                      <Badge
                        label={
                          i < 3
                            ? 'Verified'
                            : i === 3
                              ? 'Pending'
                              : 'Missing'
                        }
                        color={
                          i < 3
                            ? '#22c55e'
                            : i === 3
                              ? '#f5a623'
                              : '#f0455f'
                        }
                      />
                    </div>
                  ))}
                </Section>

                <Section title="Applications">
                  <div
                    className="text-[10px]"
                    style={{ color: '#6a8298' }}
                  >
                    {detailApps.length === 0
                      ? 'No applications yet'
                      : detailApps.map(a => (
                          <div
                            key={a.id}
                            className="flex items-center justify-between py-1"
                            style={{ borderBottom: '1px solid #0e1520' }}
                          >
                            <span style={{ color: '#c8d8e8' }}>
                              {a.applicationNo.slice(-5)}
                            </span>
                            <Badge
                              label={a.status}
                              color={
                                a.status === 'Disbursed' ||
                                a.status === 'Approved'
                                  ? '#22c55e'
                                  : a.status === 'Rejected'
                                    ? '#f0455f'
                                    : '#5ba3ff'
                              }
                            />
                          </div>
                        ))}
                  </div>
                </Section>
              </div>

              {/* Action buttons */}
              <div
                className="px-5 py-4 space-y-2"
                style={{ borderTop: '1px solid #1a2030' }}
              >
                <div className="flex gap-2">
                  <button
                    onClick={() => {
                      if (detail) {
                        setSelected(detail.id)
                        setPanelMode('detail')
                      }
                    }}
                    className="flex-1 py-2 text-[10px] font-mono font-medium rounded transition-all"
                    style={{ background: '#5ba3ff', color: '#000' }}
                  >
                    Initiate KYC Review
                  </button>

                  <button
                    disabled={detail.activeStatus === 'Inactive'}
                    title={
                      detail.activeStatus === 'Inactive'
                        ? 'Reactivate customer to create a new application.'
                        : ''
                    }
                    onClick={() => {
                      if (detail.activeStatus === 'Inactive') return

                      onStartNewApplication?.({
                        id: detail.id,
                        name: detail.name,
                        pan: detail.pan,
                        Aadhaar: detail.Aadhaar,
                        mobile: detail.mobile,
                        email: detail.email,
                      })
                    }}
                    className="flex-1 py-2 text-[10px] font-mono font-medium rounded transition-all"
                    style={{
                      background: '#1a2030',
                      color:
                        detail.activeStatus === 'Inactive'
                          ? '#3a5060'
                          : '#c8d8e8',
                      border: '1px solid #1a2030',
                      cursor:
                        detail.activeStatus === 'Inactive'
                          ? 'not-allowed'
                          : 'pointer',
                    }}
                  >
                    New Loan App
                  </button>
                </div>

                <div className="flex gap-2">
                  <button
                    onClick={openEdit}
                    className="flex-1 py-2 text-[10px] font-mono font-medium rounded transition-all"
                    style={{
                      background: '#1a2030',
                      color: '#c8d8e8',
                      border: '1px solid #1a2030',
                    }}
                  >
                    Edit
                  </button>

                  {detail.activeStatus === 'Active' ? (
                    <button
                      onClick={toggleActiveStatus}
                      className="flex-1 py-2 text-[10px] font-mono font-medium rounded transition-all"
                      style={{
                        background: '#1a2030',
                        color: '#f0455f',
                        border: '1px solid #1a2030',
                      }}
                    >
                      Deactivate
                    </button>
                  ) : (
                    <button
                      onClick={toggleActiveStatus}
                      className="flex-1 py-2 text-[10px] font-mono font-medium rounded transition-all"
                      style={{
                        background: '#5ba3ff18',
                        color: '#5ba3ff',
                        border: '1px solid #5ba3ff44',
                      }}
                    >
                      Reactivate
                    </button>
                  )}
                </div>

                {!hasApps && (
                  <div className="flex justify-center pt-1">
                    <button
                      onClick={() => {
                        setPanelMode('delete-confirm')
                        setDeleteConfirmName('')
                      }}
                      className="text-[9px] font-mono underline"
                      style={{
                        color: '#f0455f',
                        background: 'none',
                        border: 'none',
                      }}
                    >
                      Delete customer record
                    </button>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  )
}

const INPUT =
  'w-full px-2.5 py-1.5 rounded text-[11px] font-mono outline-none bg-[#0e1520] border border-[#1a2030] text-[#c8d8e8]'

function Badge({ label, color }: { label: string; color: string }) {
  return (
    <span
      className="text-[9px] font-mono px-1.5 py-0.5 rounded"
      style={{
        color,
        background: color + '18',
        border: `1px solid ${color}30`,
      }}
    >
      {label}
    </span>
  )
}

function FormField({
  label,
  children,
}: {
  label: string
  children: React.ReactNode
}) {
  return (
    <div>
      <label
        className="block text-[9px] font-mono uppercase mb-1"
        style={{ color: '#3a5060' }}
      >
        {label}
      </label>
      {children}
    </div>
  )
}

function Section({
  title,
  children,
}: {
  title: string
  children: React.ReactNode
}) {
  return (
    <div>
      <div
        className="text-[9px] font-mono uppercase tracking-wider mb-2"
        style={{ color: '#3a5060' }}
      >
        {title}
      </div>
      <div className="space-y-1">{children}</div>
    </div>
  )
}

function Field({
  label,
  value,
  mono,
  color,
}: {
  label: string
  value: string
  mono?: boolean
  color?: string
}) {
  return (
    <div className="flex items-start justify-between gap-2">
      <span
        className="text-[10px] shrink-0"
        style={{ color: '#3a5060' }}
      >
        {label}
      </span>
      <span
        className={`text-[10px] text-right ${mono ? 'font-mono' : ''}`}
        style={{ color: color ?? '#c8d8e8' }}
      >
        {value}
      </span>
    </div>
  )
}