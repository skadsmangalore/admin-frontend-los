import { useEffect,useState, useMemo } from 'react'
import { Search, ArrowLeft, Plus, LayoutDashboard, List as ListIcon, Upload } from 'lucide-react'
import { CUSTOMERS, LOAN_APPLICATIONS } from '../../data'
import type { Customer, CustomerActiveStatus, CustomerSource, EmploymentType, Gender, KYCStatus } from './customer.types'
import type { Screen } from '../../types'
import {
  KYC_STATUS_COLOR, DOCUMENT_STATUS_COLOR, ACTIVE_STATUS_COLOR, SOURCE_COLOR,
  STATES, GENDERS,
  formatCurrency, netAvailableIncome, validateMobile, validateEmail, validatePincode,
} from './customerConstants'
import { Badge, Pagination, DataToolbar, StatusToggleBadge, StatusChangeModal } from './customerUI'
import { customersToCSV, downloadCSV, downloadBlob, parseCustomersCSV } from './customerIO'
import {
  fetchCustomers, fetchCustomerById, importCustomersFile, exportCustomers,
  downloadCustomerDocument, uploadCustomerDocument,
  updateCustomer as updateCustomerApi, addCustomerActivity as addCustomerActivityApi,
  ApiUnavailableError, isBackendConfigured, type CustomerListQuery,
} from './api/customerApi'
import { useAppSelector, useAppDispatch } from '../../store/hooks'
import { customersSet, customersAdded, customerUpdated, customerActivityAdded } from '../../store/customersSlice'

const PAGE_SIZE = 10
const PROFILE_TABS = ['Overview', 'Applications', 'KYC', 'Documents', 'Employment', 'Financial', 'Account', 'Activity'] as const
const EMPLOYMENT_TYPE_OPTIONS: EmploymentType[] = ['Salaried', 'Self-Employed', 'Business', 'Professional', 'Pensioner', 'Other']
// Mirrors CustomerCreation's DOC_TYPE_OPTIONS / ENTITY_DOC_TYPE_OPTIONS so a
// document added later from this screen offers the same picklist as one
// added during onboarding.
const DOCUMENT_TYPE_OPTIONS = [
  'Identity Proof', 'Address Proof', 'PAN Card', 'Aadhaar Card', 'Driving Licence',
  'Passport', 'Voter ID', 'Income Proof', 'Salary Slip', 'Bank Statement',
  'ITR / Income Tax Return', 'Photograph', 'Employment Proof', 'Business Proof',
  'Signature', 'Other Supporting Document',
]
const ENTITY_DOCUMENT_TYPE_OPTIONS = [
  'Entity PAN', 'Certificate of Incorporation', 'Certificate of Registration',
  'GST Registration Certificate', 'Partnership Deed', 'LLP Agreement',
  'Memorandum of Association (MOA)', 'Articles of Association (AOA)', 'Trust Deed',
  'Society Registration Certificate', 'Business Address Proof', 'Registered Office Proof',
  'Board Resolution / Authorisation', 'Authorised Signatory Proof', 'Director / Partner KYC',
  'Beneficial Owner KYC', 'GST Certificate', 'Income Tax Return', 'Financial Statements',
  'Bank Statement', 'Business Licence', 'Photograph', 'Signature', 'Other Supporting Document',
]
const MAX_DOCUMENT_SIZE = 5 * 1024 * 1024 // 5 MB — matches CustomerCreation's limit
const ALLOWED_DOCUMENT_TYPES = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp']
const ALLOWED_DOCUMENT_EXTENSIONS = '.pdf,.jpg,.jpeg,.png,.webp'


function positiveNumberInput(e: React.ChangeEvent<HTMLInputElement>, setter: (value: string) => void) {
  const value = e.target.value.replace(/[^0-9.]/g, '')
  const parts = value.split('.')
  setter(parts.length > 1 ? `${parts[0]}.${parts.slice(1).join('')}` : value)
}

function blockNegativeNumberKeys(e: React.KeyboardEvent<HTMLInputElement>) {
  if (['-', '+', 'e', 'E'].includes(e.key)) e.preventDefault()
}

type ProfileTab = typeof PROFILE_TABS[number]


type CustomerFilter = {
  value: string
  set: (value: string) => void
  options: string[]
  label: string
}



interface CustomerDetailsProps {
  initialCustomerId?: string | null
  onConsumeInitialCustomerId?: () => void
  onNavigateToCreation?: () => void
  onCreateApplicationFor?: (customer: {
    id: string
    name: string
    pan: string
    mobile: string
    email: string
  }) => void
  returnScreen?: Screen | "dashboard"
  onNavigate?: (screen: Screen | "dashboard") => void
}

export default function CustomerDetails({
  initialCustomerId, onConsumeInitialCustomerId, onNavigateToCreation, onCreateApplicationFor,
  returnScreen, onNavigate,
}: CustomerDetailsProps) {
  const dispatch = useAppDispatch()
  // Reactive list from the Redux store (single source of truth shared with
  // CustomerCreation/OnboardingRequests), kept in sync with the shared
  // data.ts CUSTOMERS array so KYC.tsx etc. keep working unchanged.
  
  const customers = useAppSelector((s) => s.customers.items)
  const [view, setView] = useState<'dashboard' | 'list'>('list')
  const [selectedId, setSelectedId] = useState<string | null>(initialCustomerId ?? null)
  const [profileTab, setProfileTab] = useState<ProfileTab>('Overview')
  // Status-change modal opened from a row in the list table (as opposed to
  // the one opened from inside a customer's own profile).

  // Whether this mount was opened directly at a customer's profile from
  // another screen (e.g. Onboarding Requests' "View Profile"), fixed for
  // the lifetime of this mount so the Back button knows where "back" means.
  const [openedExternally] = useState<boolean>(!!initialCustomerId)

  // consume the "open this customer directly" signal from other sub-modules once
  useEffect(() => { if (initialCustomerId) onConsumeInitialCustomerId?.() }, [initialCustomerId, onConsumeInitialCustomerId])

  // ── List filters/search/pagination state ─────────────────────────────────────
  const [search, setSearch] = useState("")
  const [typeFilter, setTypeFilter] = useState('All')
  const [sourceFilter, setSourceFilter] = useState('All')
  const [kycFilter, setKycFilter] = useState('All')
  const [statusFilter, setStatusFilter] = useState('All')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [page, setPage] = useState(1)
  const [statusModalCustomerId, setStatusModalCustomerId] = useState<string | null>(null)

  const selected = customers.find((c: Customer) => c.id === selectedId) ?? null

  // ── Refresh / Import / Export ─────────────────────────────────────────────────
  // usingLocalData starts true whenever no backend is configured at all (the
  // common case until Spring Boot exists) so the toolbar can say so plainly
  // rather than silently pretending everything's live.
  const [refreshing, setRefreshing] = useState(false)
  const [exporting, setExporting] = useState(false)
  const [usingLocalData, setUsingLocalData] = useState(!isBackendConfigured())
  const [dataError, setDataError] = useState('')

  function currentListQuery(): CustomerListQuery {
    return {
      page, pageSize: PAGE_SIZE,
      search: search || undefined,
      type: typeFilter as CustomerListQuery['type'],
      source: sourceFilter as CustomerListQuery['source'],
      kycStatus: kycFilter as CustomerListQuery['kycStatus'],
      activeStatus: statusFilter as CustomerListQuery['activeStatus'],
      registeredFrom: dateFrom || undefined,
      registeredTo: dateTo || undefined,
    }
  }

  async function handleRefresh() {
    setRefreshing(true)
    setDataError('')
    try {
      const response = await fetchCustomers(currentListQuery())
      dispatch(customersSet(response.items))
      setUsingLocalData(false)
    } catch (err) {
      // No backend yet, or it's unreachable right now - fall back to
      // re-syncing from the local/mock source array so Refresh still does
      // something useful today. A real ApiError (backend up but rejected
      // the request) surfaces to the user instead of failing silently.
      if (err instanceof ApiUnavailableError) {
        dispatch(customersSet([...CUSTOMERS]))
        setUsingLocalData(true)
      } else {
        setDataError(err instanceof Error ? err.message : 'Could not refresh the customer list.')
      }
    } finally {
      setPage(1)
      setRefreshing(false)
    }
  }

  // Load the authoritative customer list from the server as soon as this
  // screen opens, instead of waiting for the user to click Refresh.
  useEffect(() => {
    void handleRefresh()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  async function handleExport() {
    setExporting(true)
    setDataError('')
    try {
      const blob = await exportCustomers(currentListQuery())
      downloadBlob(`customers-${new Date().toISOString().slice(0, 10)}.csv`, blob)
    } catch (err) {
      if (err instanceof ApiUnavailableError) {
        const rows = filtered.length > 0 ? filtered : customers
        downloadCSV(`customers-${new Date().toISOString().slice(0, 10)}.csv`, customersToCSV(rows))
      } else {
        setDataError(err instanceof Error ? err.message : 'Could not export the customer list.')
      }
    } finally {
      setExporting(false)
    }
  }

  async function handleImportFile(file: File) {
    try {
      const response = await importCustomersFile(file)
      if (response.importedCount > 0) {
        CUSTOMERS.push(...response.imported)
        dispatch(customersAdded(response.imported))
      }
      return { importedCount: response.importedCount, skipped: response.skipped }
    } catch (err) {
      if (!(err instanceof ApiUnavailableError)) throw err // real backend validation error - surface it as-is
      const text = await file.text()
      const nextIdStart = customers.length + 1
      const { imported, skipped } = parseCustomersCSV(text, customers, nextIdStart)
      if (imported.length > 0) {
        CUSTOMERS.push(...imported)
        dispatch(customersAdded(imported))
      }
      return { importedCount: imported.length, skipped }
    }
  }

  async function updateCustomer(id: string, patch: Partial<Customer>) {
    // Optimistic local update keeps the UI responsive while the API request runs.
    const stamped = { ...patch, updatedAt: new Date().toISOString().slice(0, 10), updatedBy: 'CURRENT_USER' }
    dispatch(customerUpdated({ id, patch: stamped }))
    const idx = CUSTOMERS.findIndex((c) => c.id === id)
    if (idx !== -1) CUSTOMERS[idx] = { ...CUSTOMERS[idx], ...stamped }

    try {
      const updated = await updateCustomerApi(id, patch)
      // The server response is authoritative: replace the optimistic record
      // with the complete updated Customer returned by Spring Boot.
      dispatch(customerUpdated({ id, patch: updated }))
      const serverIdx = CUSTOMERS.findIndex((c) => c.id === id)
      if (serverIdx !== -1) CUSTOMERS[serverIdx] = updated
    } catch (err) {
      if (err instanceof ApiUnavailableError) return
      setDataError(err instanceof Error ? err.message : 'Could not save the change to the server.')
      // Re-sync the affected record after a real server error so the UI does
      // not keep an optimistic value that cannot be persisted.
      try {
        const refreshed = await fetchCustomerById(id)
        dispatch(customerUpdated({ id, patch: refreshed }))
        const refreshIdx = CUSTOMERS.findIndex((c) => c.id === id)
        if (refreshIdx !== -1) CUSTOMERS[refreshIdx] = refreshed
      } catch (refreshErr) {
        if (!(refreshErr instanceof ApiUnavailableError)) {
          setDataError(refreshErr instanceof Error ? refreshErr.message : 'Could not refresh the customer after save failure.')
        }
      }
    }
  }

  async function addActivity(id: string, description: string) {
    try {
      const updated = await addCustomerActivityApi(id, description)
      // Replace the local optimistic activity with the complete server record,
      // including server-generated id/date/actor.
      dispatch(customerUpdated({ id, patch: updated }))
      const idx = CUSTOMERS.findIndex((c) => c.id === id)
      if (idx !== -1) CUSTOMERS[idx] = updated
    } catch (err) {
      if (err instanceof ApiUnavailableError) {
        const entry = { id: `AC-${id}-${Date.now()}`, date: new Date().toISOString().slice(0, 10), description, actor: 'CURRENT_USER' }
        dispatch(customerActivityAdded({ id, entry }))
        const idx = CUSTOMERS.findIndex((c) => c.id === id)
        if (idx !== -1) CUSTOMERS[idx] = { ...CUSTOMERS[idx], activity: [...CUSTOMERS[idx].activity, entry] }
        return
      }
      setDataError(err instanceof Error ? err.message : 'Could not save the activity entry to the server.')
    }
  }

  // ── Dashboard metrics ──────────────────────────────────────────────────────────
  const metrics = useMemo(() => {
    const total = customers.length
    const active = customers.filter((c: Customer) => c.status === 'Active').length
    const inactive = total - active
    const individual = customers.filter((c: Customer) => c.type === 'Individual').length
    const organisation = total - individual
    const manual = customers.filter((c: Customer) => c.source !== 'Consumer App').length
    const viaApp = total - manual
    const kycPending = customers.filter((c: Customer) => c.kycStatus === 'Pending' || c.kycStatus === 'In Review').length
    const kycVerified = customers.filter((c: Customer) => c.kycStatus === 'Verified').length
    const withApplications = customers.filter((c: Customer) => LOAN_APPLICATIONS.some((a) => a.customerId === c.id)).length

    const sourceCounts: Record<string, number> = {}
    customers.forEach((c: Customer) => { sourceCounts[c.source] = (sourceCounts[c.source] ?? 0) + 1 })

    const monthCounts: Record<string, number> = {}
    customers.forEach((c: Customer) => {
      const m = c.createdAt.slice(0, 7)
      monthCounts[m] = (monthCounts[m] ?? 0) + 1
    })
    const months = Object.keys(monthCounts).sort()

    return { total, active, inactive, individual, organisation, manual, viaApp, kycPending, kycVerified, withApplications, sourceCounts, months, monthCounts }
  }, [customers])

  // ── Filtered + paginated list ───────────────────────────────────────────────
const filtered = useMemo(() => {
  return customers.filter((customer: Customer) => {
    if (typeFilter !== "All" && customer.type !== typeFilter) return false
    if (sourceFilter !== "All" && customer.source !== sourceFilter) return false
    if (kycFilter !== "All" && customer.kycStatus !== kycFilter) return false
    if (statusFilter !== "All" && customer.status !== statusFilter) return false
    if (dateFrom && customer.createdAt < dateFrom) return false
    if (dateTo && customer.createdAt > dateTo) return false

    if (search.trim()) {
      const query = search.toLowerCase().trim()

      const searchableValues = [
        customer.id,
        customer.name,
        customer.memberId,
        customer.membershipNumber,
        customer.pan,
        customer.aadhaar,
        customer.mobile,
        customer.email,
      ]

      const matches = searchableValues.some(
        (value) =>
          value != null &&
          value.toString().toLowerCase().includes(query)
      )

      if (!matches) return false
    }

    return true
  })
}, [
  customers,
  search,
  typeFilter,
  sourceFilter,
  kycFilter,
  statusFilter,
  dateFrom,
  dateTo,
])
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const pageSafe = Math.min(page, totalPages)
  const pageItems = filtered.slice(
    (pageSafe - 1) * PAGE_SIZE,
    pageSafe * PAGE_SIZE,
  )
    function openProfile(id: string) {
    setSelectedId(id)
    setProfileTab("Overview")
  }
  // ═══════════════════════════════════════════════════════════════════════════
  // PROFILE VIEW
  // ═══════════════════════════════════════════════════════════════════════════
  if (selected) {
    const apps = LOAN_APPLICATIONS.filter((a) => a.customerId === selected.id)
     return (
  <CustomerProfile
    customer={selected}
    applications={apps}
    activeTab={profileTab}
    onTabChange={setProfileTab}
    onBack={() => {
      setSelectedId(null)

      if (openedExternally && returnScreen && returnScreen !== "customer-details") {
        onNavigate?.(returnScreen)
      }
    }}
    onUpdate={(patch) => updateCustomer(selected.id, patch)}
    onActivity={(description) => addActivity(selected.id, description)}
    onCreateApplication={() =>
      onCreateApplicationFor?.({
        id: selected.id,
        name: selected.name,
        pan: selected.pan,
        mobile: selected.mobile,
        email: selected.email,
      })
    }
  />
 )
}

  

  // ═══════════════════════════════════════════════════════════════════════════
  // DASHBOARD + LIST VIEW
  // ═══════════════════════════════════════════════════════════════════════════
  return (
    <div className="flex flex-col h-full">
      <div className="px-6 py-4 flex items-center justify-between" style={{ borderBottom: '1px solid #1a2030' }}>
        <div>
          <h2 className="text-sm font-semibold" style={{ color: '#c8d8e8' }}>Customer Details</h2>
          <p className="text-[10px] font-mono mt-0.5" style={{ color: '#698199' }}>
            Manage customer profiles, KYC status, applications and documents
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex rounded overflow-hidden" style={{ border: '1px solid #1a2030' }}>
            <button
              onClick={() => setView('dashboard')}
              className="flex items-center gap-1.5 px-3 py-1.5 text-[10px] font-mono"
              style={{ background: view === 'dashboard' ? '#1a2030' : 'transparent', color: view === 'dashboard' ? '#c8d8e8' : '#698199' }}
            >
              <LayoutDashboard size={12} /> Dashboard
            </button>
            <button
              onClick={() => setView('list')}
              className="flex items-center gap-1.5 px-3 py-1.5 text-[10px] font-mono"
              style={{ background: view === 'list' ? '#1a2030' : 'transparent', color: view === 'list' ? '#c8d8e8' : '#698199' }}
            >
              <ListIcon size={12} /> Customer List
            </button>
          </div>
          <button
            onClick={() => onNavigateToCreation?.()}
            className="flex items-center gap-1.5 px-3 py-1.5 text-[10px] font-mono rounded font-bold"
            style={{ background: '#5ba3ff', color: '#000' }}
          >
            <Plus size={12} /> Add Customer
          </button>
        </div>
      </div>

      {view === 'dashboard' ? (
        <DashboardView metrics={metrics} />
      ) : (
        <>
          

          <div className="px-6 py-3 flex items-center gap-2 flex-wrap" style={{ borderBottom: '2px solid #1a2030' }}>
            <div
              className="flex rounded overflow-hidden flex-1 min-w-[400px]  w-[500px]"
              style={{ border: "1px solid #1a2030" }}
            >
              <div
                className="flex items-center gap-3 px-4 py-1.5 flex-1"
                style={{ background: "#0e1520" }}
              >
                <Search size={13} color="#3a5060" />
                <input
                  placeholder="Search by Customer ID, Name, Member ID, Membership No., PAN, Aadhaar, Mobile, Email..."
                  value={search}
                  onChange={(event) => {
                    setSearch(event.target.value)
                    setPage(1)
                  }}
                  className="bg-transparent outline-none text-[11px] font-mono flex-1"
                  style={{ color: "#c8d8e8" }}
                />
              </div>
        </div>
            {([
              { value: typeFilter, set: setTypeFilter, options: ['All', 'Individual', 'Organisation'], label: 'Type' },
              { value: sourceFilter, set: setSourceFilter, options: ['All', 'Branch', 'Consumer App'], label: 'Source' },
              { value: kycFilter, set: setKycFilter, options: ['All', 'Pending', 'In Review', 'Verified', 'Rejected',], label: 'KYC' },
              { value: statusFilter, set: setStatusFilter, options: ['All', 'Active', 'Inactive', 'Pending KYC'], label: 'Status' },
              ] satisfies CustomerFilter[]).map((f) => (
              <select
                key={f.label}
                value={f.value}
                onChange={(e) => { f.set(e.target.value); setPage(1) }}
                className="px-2.5 py-1.5 text-[10px] font-mono rounded"
                style={{ background: '#0e1520', color: '#8c9bab', border: '1px solid #1a2030' }}
              >
                {f.options.map((o) => <option key={o} value={o}>{f.label === 'Type' || f.label === 'Source' || f.label === 'KYC' || f.label === 'Status' ? o : o}</option>)}
              </select>
            ))}
            <div className="flex items-center gap-1">
              <input type="date" value={dateFrom} onChange={(e) => { setDateFrom(e.target.value); setPage(1) }} className="px-2 py-1.5 text-[9px] font-mono rounded" style={{ background: '#0e1520', color: '#8c9bab', border: '1px solid #1a2030' }} />
              <span className="text-[9px]" style={{ color: '#3a5060' }}>to</span>
              <input type="date" value={dateTo} onChange={(e) => { setDateTo(e.target.value); setPage(1) }} className="px-2 py-1.5 text-[9px] font-mono rounded" style={{ background: '#0e1520', color: '#8c9bab', border: '1px solid #1a2030' }} />
            </div>
            <DataToolbar
              onRefresh={handleRefresh}
              onExport={handleExport}
              onImportFile={handleImportFile}
              refreshing={refreshing}
              exporting={exporting}
              usingLocalData={usingLocalData}
              dataError={dataError}
              onDismissError={() => setDataError('')}
            />
          </div>

          <div className="flex-1 overflow-y-auto">
            {filtered.length === 0 ? (
              <div className="flex items-center justify-center h-full">
                <p className="text-[11px] font-mono" style={{ color: '#3a5060' }}>No customers match your search or filters.</p>
              </div>
            ) : (
              <table className="w-full text-[11px]">
                <thead className="sticky top-0" style={{ background: '#0a0f1a' }}>
                  <tr style={{ borderBottom: '1px solid #1a2030' }}>
                    {['Customer ID', 'Name', 'Member ID', 'Membership No.', 'Branch', 'Aadhaar', 'Type', 'Source', 'KYC', 'Status', 'Applications', 'Last Updated', ''].map((h) => (
                      <th key={h} className="text-left px-4 py-2 text-[9px] font-mono uppercase tracking-wider whitespace-nowrap" style={{ color: '#3a5060' }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {pageItems.map((c: Customer) => {
                    const appCount = LOAN_APPLICATIONS.filter((a) => a.customerId === c.id).length
                    return (
                      <tr
                        key={c.id}
                        className="cursor-pointer transition-colors duration-150 hover:bg-[#0f141f]"
                        style={{ borderBottom: '1px solid #0e1520' }}
                        onClick={() => openProfile(c.id)}
                      >
                        <td className="px-4 py-2.5 font-mono" style={{ color: '#5ba3ff' }}>{c.id}</td>
                        <td className="px-4 py-2.5 font-medium" style={{ color: '#c8d8e8' }}>{c.name}</td>
                        <td className="px-4 py-2.5 font-mono" style={{ color: '#8c9bab' }}>{c.memberId ?? '—'}</td>
                        <td className="px-4 py-2.5 font-mono" style={{ color: '#8c9bab' }}>{c.membershipNumber ?? '—'}</td>
                        <td className="px-4 py-2.5" style={{ color: '#8c9bab' }}>{c.registeredBranch ?? '—'}</td>
                        <td className="px-4 py-2.5 font-mono" style={{ color: '#8c9bab' }}>{c.aadhaar || '—'}</td>
                        <td className="px-4 py-2.5" style={{ color: '#8c9bab' }}>{c.type}</td>
                        <td className="px-4 py-2.5"><Badge label={c.source} color={SOURCE_COLOR[c.source as CustomerSource]} /></td>
                        <td className="px-4 py-2.5"><Badge label={c.kycStatus} color={KYC_STATUS_COLOR[c.kycStatus as KYCStatus]} /></td>
                        <td className="px-4 py-2.5">
                          <StatusToggleBadge
                            label={c.status}
                            color={ACTIVE_STATUS_COLOR[c.status as CustomerActiveStatus]}
                            title="Click to change Active / Inactive status"
                            onClick={(e) => { e.stopPropagation(); setStatusModalCustomerId(c.id) }}
                          />
                        </td>
                        <td className="px-4 py-2.5 font-mono text-center" style={{ color: '#8c9bab' }}>{appCount}</td>
                        <td className="px-4 py-2.5 font-mono text-[10px]" style={{ color: '#3a5060' }}>{c.updatedAt ?? c.createdAt}</td>
                        <td className="px-4 py-2.5">
                          <button
                            onClick={(e) => { e.stopPropagation(); openProfile(c.id) }}
                            className="text-[9px] font-mono transition-opacity duration-150 hover:opacity-70"
                            style={{ color: '#5ba3ff' }}
                          >
                            View
                          </button>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            )}
          </div>

          {filtered.length > PAGE_SIZE && (
            <Pagination page={pageSafe} pageSize={PAGE_SIZE} total={filtered.length} onPageChange={setPage} />
          )}
        </>
      )}

      {statusModalCustomerId && (() => {
        const target = customers.find((c: Customer) => c.id === statusModalCustomerId)
        if (!target) return null
        return (
          <StatusChangeModal
            customer={target}
            onClose={() => setStatusModalCustomerId(null)}
            onConfirm={(newStatus, reason) => {
              updateCustomer(target.id, {
                status: newStatus,
                statusReason: reason,
                statusChangedDate: new Date().toISOString().slice(0, 10),
                statusChangedBy: 'CURRENT_USER',
              })
              addActivity(target.id, `Customer status changed to ${newStatus}${reason ? ` — ${reason}` : ''}`)
              setStatusModalCustomerId(null)
            }}
          />
        )
      })()}
    </div>
  )
}

// ═══════════════════════════════════════════════════════════════════════════
// DASHBOARD SUB-VIEW
// ═══════════════════════════════════════════════════════════════════════════

function DashboardView({ metrics }: { metrics: any }) {
  const cards = [
    { label: 'Total Customers', value: metrics.total, color: '#c8d8e8' },
    { label: 'Active', value: metrics.active, color: '#22c55e' },
    { label: 'Inactive', value: metrics.inactive, color: '#6a8298' },
    { label: 'Individual', value: metrics.individual, color: '#5ba3ff' },
    { label: 'Organisation', value: metrics.organisation, color: '#f5a623' },
    { label: 'Registered Manually', value: metrics.manual, color: '#8c9bab' },
    { label: 'Via Consumer App', value: metrics.viaApp, color: '#8b5cf6' },
    { label: 'KYC Pending', value: metrics.kycPending, color: '#f5a623' },
    { label: 'KYC Verified', value: metrics.kycVerified, color: '#22c55e' },
    { label: 'With Applications', value: metrics.withApplications, color: '#5ba3ff' },
  ]

  const maxMonth = Math.max(1, ...Object.values(metrics.monthCounts as Record<string, number>))
  const maxSource = Math.max(1, ...Object.values(metrics.sourceCounts as Record<string, number>))

  return (
    <div className="flex-1 overflow-y-auto p-6">
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-6">
        {cards.map((c) => (
          <div key={c.label} className="rounded p-3" style={{ background: '#0d1017', border: '1px solid #1a2333' }}>
            <div className="text-lg font-mono font-bold" style={{ color: c.color }}>{c.value.toLocaleString('en-IN')}</div>
            <div className="text-[9px] font-mono mt-1" style={{ color: '#698199' }}>{c.label}</div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded p-4" style={{ background: '#0d1017', border: '1px solid #1a2333' }}>
          <div className="text-[9px] font-mono uppercase tracking-wider mb-3" style={{ color: '#3a5060' }}>Customer Registration Trend</div>
          {metrics.months.length === 0 ? (
            <p className="text-[10px] font-mono" style={{ color: '#3a5060' }}>No registration data yet.</p>
          ) : (
            <div className="flex items-end gap-2 h-24">
              {metrics.months.map((m: string) => (
                <div key={m} className="flex-1 flex flex-col items-center gap-1">
                  <div
                    className="w-full rounded-t"
                    style={{ height: `${Math.max(6, (metrics.monthCounts[m] / maxMonth) * 80)}px`, background: '#5ba3ff' }}
                    title={`${metrics.monthCounts[m]} registered`}
                  />
                  <span className="text-[8px] font-mono" style={{ color: '#3a5060' }}>{m.slice(5)}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded p-4" style={{ background: '#0d1017', border: '1px solid #1a2333' }}>
          <div className="text-[9px] font-mono uppercase tracking-wider mb-3" style={{ color: '#3a5060' }}>Customer Source</div>
          <div className="space-y-2.5">
            {Object.entries(metrics.sourceCounts as Record<string, number>).map(([source, count]) => (
              <div key={source}>
                <div className="flex justify-between text-[10px] font-mono mb-1">
                  <span style={{ color: '#8c9bab' }}>{source}</span>
                  <span style={{ color: '#c8d8e8' }}>{count} ({Math.round((count / metrics.total) * 100)}%)</span>
                </div>
                <div className="h-1.5 rounded-full" style={{ background: '#1a2030' }}>
                  <div className="h-full rounded-full" style={{ width: `${(count / maxSource) * 100}%`, background: SOURCE_COLOR[source as CustomerSource] ?? '#5ba3ff' }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

// ═══════════════════════════════════════════════════════════════════════════
// PROFILE SUB-VIEW (with 7 tabs)
// ═══════════════════════════════════════════════════════════════════════════

interface CustomerProfileProps {
  customer: Customer
  applications: typeof LOAN_APPLICATIONS
  activeTab: ProfileTab
  onTabChange: (t: ProfileTab) => void
  onBack: () => void
  onUpdate: (patch: Partial<Customer>) => void
  onActivity: (description: string) => void
  onCreateApplication: () => void
}

function CustomerProfile({
  customer,
  applications,
  activeTab,
  onTabChange,
  onBack,
  onUpdate,
  onActivity,
  onCreateApplication,
}: CustomerProfileProps) {
  const [showStatusModal, setShowStatusModal] = useState(false)

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="px-6 py-4" style={{ borderBottom: '1px solid #1a2030' }}>
        <button
          onClick={onBack}
          className="flex items-center gap-1.5 text-[10px] font-mono mb-3 cursor-pointer transition-colors duration-150 hover:text-[#c8d8e8]"
          style={{ color: '#698199' }}
        >
          <ArrowLeft size={12} /> Customers
        </button>
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-semibold" style={{ color: '#c8d8e8' }}>{customer.name}</h2>
              <StatusToggleBadge
              label={customer.status}
              color={ACTIVE_STATUS_COLOR[customer.status]}
              title="Click to change Active / Inactive status"
              onClick={() => setShowStatusModal(true)}
              />
            </div>
            <p className="text-[10px] font-mono mt-0.5" style={{ color: '#5ba3ff' }}>{customer.id}</p>
            <p className="text-[10px] font-mono mt-0.5" style={{ color: '#698199' }}>
              {customer.type} • {customer.source}
              {customer.status === 'Inactive' && customer.statusReason && (
                <span style={{ color: '#f0455f' }}> — {customer.statusReason}</span>
              )}
            </p>
          </div>
          <div className="flex gap-2">
            <button
              disabled={customer.status === 'Inactive'}
              onClick={onCreateApplication}
              title={customer.status === 'Inactive' ? 'Reactivate customer to create a new application' : ''}
              className="px-3 py-1.5 text-[10px] font-mono rounded font-bold"
              style={{ background: customer.status === 'Inactive' ? '#1a2030' : '#5ba3ff', color: customer.status === 'Inactive' ? '#3a5060' : '#000', cursor: customer.status === 'Inactive' ? 'not-allowed' : 'pointer' }}
            >
              Create Application
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 mt-4 flex-wrap">
          {PROFILE_TABS.map((tab) => (
            <button
              key={tab}
              onClick={() => onTabChange(tab)}
              className="px-3 py-1.5 text-[10px] font-mono rounded-t"
              style={{
                background: activeTab === tab ? '#0e1520' : 'transparent',
                color: activeTab === tab ? '#c8d8e8' : '#698199',
                borderBottom: activeTab === tab ? '2px solid #5ba3ff' : '2px solid transparent',
              }}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-6">
        {activeTab === 'Overview' && <OverviewTab customer={customer} onUpdate={onUpdate} onActivity={onActivity} />}
        {activeTab === 'Applications' && <ApplicationsTab applications={applications} onCreateApplication={onCreateApplication} customerStatus={customer.status} />}
        {activeTab === 'KYC' && <KYCTab customer={customer} />}
        {activeTab === 'Documents' && <DocumentsTab customer={customer} onUpdate={onUpdate} onActivity={onActivity} />}
        {activeTab === 'Employment' && <EmploymentTab customer={customer} onUpdate={onUpdate} onActivity={onActivity} />}
        {activeTab === 'Financial' && <FinancialTab customer={customer} onUpdate={onUpdate} onActivity={onActivity} />}
        {activeTab === 'Account' && <AccountTab customer={customer} />}
        {activeTab === 'Activity' && <ActivityTab customer={customer} />}
      </div>
            {showStatusModal && (
        <StatusChangeModal
          customer={customer}
          onClose={() => setShowStatusModal(false)}
          onConfirm={(newStatus, reason) => {
            onUpdate({
              status: newStatus,
              statusReason: reason,
              statusChangedDate: new Date().toISOString().slice(0, 10),
              statusChangedBy: "CURRENT_USER",
            })
            onActivity(
              `Status changed to ${newStatus}${reason ? ` — ${reason}` : ""}`,
            )
            setShowStatusModal(false)
          }}
        />
      )}
    </div>
  )
}

// ── Overview Tab ─────────────────────────────────────────────────────────────
function OverviewTab({ customer, onUpdate, onActivity }: { customer: Customer; onUpdate: (p: Partial<Customer>) => void; onActivity: (d: string) => void }) {
  const [editing, setEditing] = useState(false)
  const [mobile, setMobile] = useState(customer.mobile)
  const [email, setEmail] = useState(customer.email)
  const [firstName, setFirstName] = useState(customer.firstName ?? '')
  const [middleName, setMiddleName] = useState(customer.middleName ?? '')
  const [lastName, setLastName] = useState(customer.lastName ?? '')
  const [gender, setGender] = useState<Gender | ''>(customer.gender ?? '')
  const [address, setAddress] = useState(customer.address)
  const [errors, setErrors] = useState<Record<string, string>>({})

  function save() {
    const e: Record<string, string> = {}
    if (!validateMobile(mobile)) e.mobile = 'Invalid mobile number'
    if (!validateEmail(email)) e.email = 'Invalid email'
    if (!validatePincode(address.pincode)) e.pincode = 'PIN code must be 6 digits'
    if (!address.line1.trim()) e.line1 = 'Address line 1 required'
    if (!address.city.trim()) e.city = 'City required'
    setErrors(e)
    if (Object.keys(e).length > 0) return
    onUpdate({ mobile, email, gender: gender || undefined, address, firstName: firstName.trim() || undefined, middleName: middleName.trim() || undefined, lastName: lastName.trim() || undefined })
    onActivity('Profile updated — contact/address information')
    setEditing(false)
  }

  const INPUT = "w-full px-2.5 py-1.5 rounded text-[11px] font-mono outline-none bg-[#121620] border border-[#1a2030] text-[#c8d8e8]"

  return (
    <div className="max-w-3xl">
      <div className="flex justify-end mb-3">
        {editing ? (
          <div className="flex gap-2">
            <button onClick={() => { setEditing(false); setMobile(customer.mobile); setEmail(customer.email); setFirstName(customer.firstName ?? ''); setMiddleName(customer.middleName ?? ''); setLastName(customer.lastName ?? ''); setAddress(customer.address); setErrors({}) }} className="px-3 py-1.5 text-[10px] font-mono rounded" style={{ background: '#1a2030', color: '#c8d8e8' }}>Cancel</button>
            <button onClick={save} className="px-3 py-1.5 text-[10px] font-mono rounded font-bold" style={{ background: '#22c55e', color: '#000' }}>Save</button>
          </div>
        ) : (
          <button onClick={() => setEditing(true)} className="px-3 py-1.5 text-[10px] font-mono rounded" style={{ background: '#1a2030', color: '#5ba3ff' }}>Edit</button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
        <div className="rounded p-4" style={{ background: '#0d1017', border: '1px solid #1a2333' }}>
          <div className="text-[9px] font-mono uppercase tracking-wider mb-3" style={{ color: '#3a5060' }}>Personal Information</div>
          <InfoRow label="Name" value={customer.name} />
          {customer.type === 'Individual' && (editing ? <>
            <div><label className="text-[9px] font-mono" style={{ color: '#698199' }}>First Name</label><input className={INPUT} value={firstName} onChange={(e) => setFirstName(e.target.value)} /></div>
            <div><label className="text-[9px] font-mono" style={{ color: '#698199' }}>Middle Name</label><input className={INPUT} value={middleName} onChange={(e) => setMiddleName(e.target.value)} /></div>
            <div><label className="text-[9px] font-mono" style={{ color: '#698199' }}>Last Name</label><input className={INPUT} value={lastName} onChange={(e) => setLastName(e.target.value)} /></div>
          </> : <>
            <InfoRow label="First Name" value={customer.firstName ?? '—'} />
            <InfoRow label="Middle Name" value={customer.middleName ?? '—'} />
            <InfoRow label="Last Name" value={customer.lastName ?? '—'} />
          </>)}
          <InfoRow label="Type" value={customer.type} />
          <InfoRow label={customer.type === 'Organisation' ? 'Incorporation Date' : 'Date of Birth'} value={customer.dob} />
          {customer.type === 'Individual' && (
            editing ? (
              <div className="flex justify-between items-center py-1">
                <span className="text-[10px]" style={{ color: '#698199' }}>Gender</span>
                <select className="text-[11px] font-mono px-2 py-1 rounded" style={{ background: '#121620', color: '#c8d8e8', border: '1px solid #1a2030' }} value={gender} onChange={(e) => setGender(e.target.value as Gender)}>
                  <option value="">—</option>
                  {GENDERS.map((g) => <option key={g}>{g}</option>)}
                </select>
              </div>
            ) : <InfoRow label="Gender" value={customer.gender ?? '—'} />
          )}
          <InfoRow label="PAN" value={customer.pan} mono />
          <InfoRow label="Aadhaar" value={customer.aadhaar} mono />
          <InfoRow label="Member ID" value={customer.memberId ?? '—'} />
          <InfoRow label="Membership Number" value={customer.membershipNumber ?? '—'} />
          <InfoRow label="Marital Status" value={customer.maritalStatus ?? '—'} />
          <InfoRow label="Father / Spouse Name" value={customer.fatherSpouseName ?? '—'} />
          <InfoRow label="Nationality" value={customer.nationality ?? '—'} />
          <InfoRow label="Residential Status" value={customer.residentialStatus ?? '—'} />
          <InfoRow label="Number of Dependents" value={customer.numberOfDependents != null ? String(customer.numberOfDependents) : '—'} />
          <InfoRow label="Registered Branch" value={customer.registeredBranch ?? '—'} />
        </div>

        <div className="rounded p-4" style={{ background: '#0d1017', border: '1px solid #1a2333' }}>
          <div className="text-[9px] font-mono uppercase tracking-wider mb-3" style={{ color: '#3a5060' }}>Contact Information</div>
          {editing ? (
            <>
              <div className="mb-2">
                <label className="text-[9px] font-mono" style={{ color: '#698199' }}>Mobile</label>
                <input className={INPUT} value={mobile} onChange={(e) => setMobile(e.target.value.replace(/\D/g, ''))} maxLength={10} />
                {errors.mobile && <div className="text-[9px] font-mono mt-0.5" style={{ color: '#f0455f' }}>{errors.mobile}</div>}
              </div>
              <div>
                <label className="text-[9px] font-mono" style={{ color: '#698199' }}>Email</label>
                <input className={INPUT} value={email} onChange={(e) => setEmail(e.target.value)} />
                {errors.email && <div className="text-[9px] font-mono mt-0.5" style={{ color: '#f0455f' }}>{errors.email}</div>}
              </div>
            </>
          ) : (
            <>
              <InfoRow label="Mobile" value={customer.mobile} mono />
              <InfoRow label="Alternate Mobile" value={customer.alternateMobile ?? '—'} mono />
              <InfoRow label="Email" value={customer.email} mono />
            </>
          )}
        </div>
      </div>

      <div className="rounded p-4 mb-4" style={{ background: '#0d1017', border: '1px solid #1a2333' }}>
        <div className="text-[9px] font-mono uppercase tracking-wider mb-3" style={{ color: '#3a5060' }}>Address ({customer.address.type})</div>
        {editing ? (
          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2">
              <label className="text-[9px] font-mono" style={{ color: '#698199' }}>Address Line 1</label>
              <input className={INPUT} value={address.line1} onChange={(e) => setAddress((p) => ({ ...p, line1: e.target.value }))} />
              {errors.line1 && <div className="text-[9px] font-mono mt-0.5" style={{ color: '#f0455f' }}>{errors.line1}</div>}
            </div>
            <div className="col-span-2">
              <label className="text-[9px] font-mono" style={{ color: '#698199' }}>Address Line 2</label>
              <input className={INPUT} value={address.line2 ?? ''} onChange={(e) => setAddress((p) => ({ ...p, line2: e.target.value }))} />
            </div>
            <div>
              <label className="text-[9px] font-mono" style={{ color: '#698199' }}>City</label>
              <input className={INPUT} value={address.city} onChange={(e) => setAddress((p) => ({ ...p, city: e.target.value }))} />
              {errors.city && <div className="text-[9px] font-mono mt-0.5" style={{ color: '#f0455f' }}>{errors.city}</div>}
            </div>
            <div>
              <label className="text-[9px] font-mono" style={{ color: '#698199' }}>District</label>
              <input className={INPUT} value={address.district ?? ''} onChange={(e) => setAddress((p) => ({ ...p, district: e.target.value }))} />
            </div>
            <div>
              <label className="text-[9px] font-mono" style={{ color: '#698199' }}>State</label>
              <select className={INPUT} value={address.state} onChange={(e) => setAddress((p) => ({ ...p, state: e.target.value }))}>
                {STATES.map((s) => <option key={s}>{s}</option>)}
              </select>
            </div>
            <div>
              <label className="text-[9px] font-mono" style={{ color: '#698199' }}>PIN Code</label>
              <input className={INPUT} value={address.pincode} onChange={(e) => setAddress((p) => ({ ...p, pincode: e.target.value.replace(/\D/g, '') }))} maxLength={6} />
              {errors.pincode && <div className="text-[9px] font-mono mt-0.5" style={{ color: '#f0455f' }}>{errors.pincode}</div>}
            </div>
          </div>
        ) : (
          <p className="text-[11px] font-mono leading-relaxed" style={{ color: '#c8d8e8' }}>
            {customer.address.line1}{customer.address.line2 ? `, ${customer.address.line2}` : ''}<br />
            {customer.address.city}{customer.address.district ? `, ${customer.address.district}` : ''}<br />
            {customer.address.state}, {customer.address.country} — {customer.address.pincode}
          </p>
        )}
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="rounded p-4" style={{ background: '#0d1017', border: '1px solid #1a2333' }}>
          <div className="text-[9px] font-mono uppercase tracking-wider mb-2" style={{ color: '#3a5060' }}>Customer Status</div>
          <Badge label={customer.status} color={ACTIVE_STATUS_COLOR[customer.status]} />
          <p className="text-[8px] font-mono mt-2" style={{ color: '#3a5060' }}>
            Placeholder: inactive for more than 12 months → status auto-changes to Inactive.
          </p>
        </div>
        <div className="rounded p-4" style={{ background: '#0d1017', border: '1px solid #1a2333' }}>
          <div className="text-[9px] font-mono uppercase tracking-wider mb-2" style={{ color: '#3a5060' }}>Source</div>
          <Badge label={customer.source} color={SOURCE_COLOR[customer.source]} />
          {customer.consumerAppCustomerId && <p className="text-[9px] font-mono mt-1.5" style={{ color: '#698199' }}>App ID: {customer.consumerAppCustomerId}</p>}
          {customer.registeredBranch && <p className="text-[9px] font-mono mt-1.5" style={{ color: '#698199' }}>Branch: {customer.registeredBranch}</p>}
        </div>
      </div>
    </div>
  )
}

function InfoRow({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="flex justify-between py-1">
      <span className="text-[10px]" style={{ color: '#698199' }}>{label}</span>
      <span className={mono ? 'text-[11px] font-mono' : 'text-[11px]'} style={{ color: '#c8d8e8' }}>{value || '—'}</span>
    </div>
  )
}

// ── Applications Tab ────────────────────────────────────────────────────────
function ApplicationsTab({ applications, onCreateApplication, customerStatus }: { applications: typeof LOAN_APPLICATIONS; onCreateApplication: () => void; customerStatus: CustomerActiveStatus }) {
  const disabled = customerStatus === 'Inactive'
  return (
    <div>
      <div className="flex justify-between items-center mb-3">
        <span className="text-[9px] font-mono uppercase tracking-wider" style={{ color: '#3a5060' }}>Applications ({applications.length})</span>
        <button
          disabled={disabled}
          onClick={onCreateApplication}
          title={disabled ? 'Reactivate customer to create a new application' : ''}
          className="px-3 py-1.5 text-[10px] font-mono rounded font-bold"
          style={{ background: disabled ? '#1a2030' : '#5ba3ff', color: disabled ? '#3a5060' : '#000', cursor: disabled ? 'not-allowed' : 'pointer' }}
        >
          + New Application
        </button>
      </div>
      {applications.length === 0 ? (
        <p className="text-[11px] font-mono py-8 text-center" style={{ color: '#3a5060' }}>No applications yet for this customer.</p>
      ) : (
        <table className="w-full text-[11px]">
          <thead><tr style={{ borderBottom: '1px solid #1a2030' }}>
            {['Application ID', 'Product', 'Amount', 'Status', 'Applied Date'].map((h) => (
              <th key={h} className="text-left px-3 py-2 text-[9px] font-mono uppercase" style={{ color: '#3a5060' }}>{h}</th>
            ))}
          </tr></thead>
          <tbody>
            {applications.map((a) => (
              <tr key={a.id} style={{ borderBottom: '1px solid #0e1520' }}>
                <td className="px-3 py-2 font-mono" style={{ color: '#5ba3ff' }}>{a.applicationNo}</td>
                <td className="px-3 py-2" style={{ color: '#c8d8e8' }}>{a.productName}</td>
                <td className="px-3 py-2 font-mono" style={{ color: '#c8d8e8' }}>{formatCurrency(a.amount)}</td>
                <td className="px-3 py-2"><Badge label={a.status} color="#5ba3ff" /></td>
                <td className="px-3 py-2 font-mono text-[10px]" style={{ color: '#3a5060' }}>{a.appliedDate}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  )
}

// ── KYC Tab ──────────────────────────────────────────────────────────────────
function KYCTab({ customer }: { customer: Customer }) {
  return (
    <div className="max-w-xl">
      <div className="rounded p-4 mb-4" style={{ background: '#0d1017', border: '1px solid #1a2333' }}>
        <div className="flex justify-between items-center mb-3">
          <span className="text-[9px] font-mono uppercase tracking-wider" style={{ color: '#3a5060' }}>KYC Status</span>
          <Badge label={customer.kycStatus} color={KYC_STATUS_COLOR[customer.kycStatus]} />
        </div>
        <InfoRow label="KYC Reference" value={customer.kycDetails.referenceNumber ?? '—'} mono />
        <InfoRow label="CKYC Number" value={customer.kycDetails.ckycNumber ?? '—'} mono />
        <InfoRow label="Verification Date" value={customer.kycDetails.verificationDate ?? '—'} />
        <InfoRow label="Verification Source" value={customer.kycDetails.verificationSource ?? '—'} />
        {customer.kycDetails.remarks && (
          <div className="mt-3 pt-3" style={{ borderTop: '1px solid #1a2030' }}>
            <span className="text-[9px] font-mono uppercase" style={{ color: '#3a5060' }}>Remarks</span>
            <p className="text-[11px] mt-1" style={{ color: '#8c9bab' }}>{customer.kycDetails.remarks}</p>
          </div>
        )}
      </div>
      <div className="rounded p-4" style={{ background: '#0d1017', border: '1px solid #1a2333' }}>
        <div className="text-[9px] font-mono uppercase tracking-wider mb-3" style={{ color: '#3a5060' }}>Documents ({customer.documents.length})</div>
        {customer.documents.length === 0 ? (
          <p className="text-[10px] font-mono" style={{ color: '#3a5060' }}>No documents uploaded yet.</p>
        ) : (
          <div className="space-y-1.5">
            {customer.documents.map((d) => (
              <div key={d.id} className="flex justify-between items-center text-[11px]">
                <span style={{ color: '#c8d8e8' }}>{d.type}</span>
                <Badge label={d.status} color={DOCUMENT_STATUS_COLOR[d.status]} />
              </div>
            ))}
          </div>
        )}
        <p className="text-[9px] font-mono mt-3" style={{ color: '#3a5060' }}>Full KYC processing continues under KYC & CKYC.</p>
      </div>
    </div>
  )
}

// ── Documents Tab ────────────────────────────────────────────────────────────
function DocumentsTab({ customer, onUpdate, onActivity }: { customer: Customer; onUpdate: (p: Partial<Customer>) => void; onActivity: (d: string) => void }) {
  const [preview, setPreview] = useState<{ url: string; name: string; owned: boolean } | null>(null)
  const [previewError, setPreviewError] = useState('')
  const [previewingId, setPreviewingId] = useState<string | null>(null)
  const [docType, setDocType] = useState('')
  const [uploading, setUploading] = useState(false)
  const [uploadError, setUploadError] = useState('')
  const options = customer.type === 'Organisation' ? ENTITY_DOCUMENT_TYPE_OPTIONS : DOCUMENT_TYPE_OPTIONS

  useEffect(() => () => {
    if (preview?.owned) URL.revokeObjectURL(preview.url)
  }, [preview])

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setUploadError('')

    if (!docType) { setUploadError('Select a document type first.'); return }
    if (file.size > MAX_DOCUMENT_SIZE) { setUploadError(`"${file.name}" is too large. Maximum allowed size is 5 MB.`); return }
    if (!ALLOWED_DOCUMENT_TYPES.includes(file.type)) { setUploadError('Invalid file type. Please upload PDF, JPG, JPEG, PNG or WEBP.'); return }

    setUploading(true)
    try {
      const record = await uploadCustomerDocument(customer.id, file, {
        docType,
        originalFileName: file.name,
        contentType: file.type || 'application/octet-stream',
        fileSize: file.size,
        reference: `${customer.id}-DOC-${customer.documents.length + 1}`,
      })
      onUpdate({ documents: [...customer.documents, record] })
      onActivity(`Document uploaded: ${docType}`)
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Could not upload the document.')
    } finally {
      setUploading(false)
    }
  }

  async function openPreview(document: Customer['documents'][number]) {
    setPreviewError('')
    setPreviewingId(document.id)
    try {
      if (document.fileUrl) {
        setPreview({
          url: document.fileUrl,
          name: document.originalFileName ?? document.reference ?? document.type,
          owned: false,
        })
        return
      }

      const blob = await downloadCustomerDocument(customer.id, document.id)
      setPreview({
        url: URL.createObjectURL(blob),
        name: document.originalFileName ?? document.reference ?? document.type,
        owned: true,
      })
    } catch (error) {
      setPreviewError(error instanceof Error ? error.message : 'Could not preview this document.')
    } finally {
      setPreviewingId(null)
    }
  }

  function closePreview() {
    setPreview(null)
  }

  return (
    <div>
      <span className="text-[9px] font-mono uppercase tracking-wider" style={{ color: '#3a5060' }}>Customer Documents ({customer.documents.length})</span>

      {/* Add Document */}
      <div className="mt-3 flex flex-col gap-2 rounded p-3 md:flex-row md:items-end" style={{ background: '#0d1017', border: '1px solid #1a2333' }}>
        <div className="flex-1">
          <label className="mb-1 block text-[9px] font-mono uppercase tracking-wider" style={{ color: '#3a5060' }}>Document Type</label>
          <select
            className="w-full px-2.5 py-1.5 rounded text-[11px] font-mono outline-none bg-[#121620] border border-[#1a2030] text-[#c8d8e8]"
            value={docType}
            onChange={(e) => { setDocType(e.target.value); setUploadError('') }}
          >
            <option value="">Select type</option>
            {options.map((o) => <option key={o} value={o}>{o}</option>)}
          </select>
        </div>
        <label className="flex cursor-pointer items-center justify-center gap-1.5 rounded px-3 py-1.5 text-[11px] font-mono" style={{ background: '#121620', border: '1px solid #1a2030', color: '#8c9bab', opacity: uploading ? 0.5 : 1, pointerEvents: uploading ? 'none' : 'auto' }}>
          <Upload size={13} />
          {uploading ? 'Uploading…' : 'Upload Document'}
          <input type="file" className="hidden" accept={ALLOWED_DOCUMENT_EXTENSIONS} onChange={handleFileChange} disabled={uploading} />
        </label>
      </div>
      {uploadError && <p className="mt-2 text-[10px] font-mono" style={{ color: '#f87171' }}>{uploadError}</p>}

      {customer.documents.length === 0 ? (
        <p className="text-[11px] font-mono py-8 text-center" style={{ color: '#3a5060' }}>No documents on file.</p>
      ) : (
        <div className="overflow-x-auto mt-3">
          <table className="w-full text-[11px] min-w-[1120px]">
            <thead><tr style={{ borderBottom: '1px solid #1a2030' }}>
              {['Document ID', 'Customer ID', 'Document Type', 'Original File Name', 'Content Type', 'File Size', 'Reference', 'Status', 'Uploaded At', 'Uploaded By', 'Verified At', 'Verified By', 'Remarks', ''].map((h) => (
                <th key={h} className="text-left px-3 py-2 text-[9px] font-mono uppercase" style={{ color: '#3a5060' }}>{h}</th>
              ))}
            </tr></thead>
            <tbody>
              {customer.documents.map((d) => (
                <tr key={d.id} style={{ borderBottom: '1px solid #0e1520' }}>
                  <td className="px-3 py-2 font-mono text-[10px]" style={{ color: '#8c9bab' }}>{d.id}</td>
                  <td className="px-3 py-2 font-mono text-[10px]" style={{ color: '#8c9bab' }}>{d.customerId ?? customer.id}</td>
                  <td className="px-3 py-2" style={{ color: '#c8d8e8' }}>{d.type}</td>
                  <td className="px-3 py-2 text-[10px]" style={{ color: '#c8d8e8' }}>{d.originalFileName ?? d.reference ?? '—'}</td>
                  <td className="px-3 py-2 font-mono text-[10px]" style={{ color: '#8c9bab' }}>{d.contentType ?? '—'}</td>
                  <td className="px-3 py-2 font-mono text-[10px]" style={{ color: '#8c9bab' }}>{d.fileSize != null ? `${d.fileSize.toLocaleString()} B` : '—'}</td>
                  <td className="px-3 py-2 font-mono text-[10px]" style={{ color: '#8c9bab' }}>{d.reference ?? '—'}</td>
                  <td className="px-3 py-2"><Badge label={d.status} color={DOCUMENT_STATUS_COLOR[d.status]} /></td>
                  <td className="px-3 py-2 font-mono text-[10px]" style={{ color: '#3a5060' }}>{d.uploadedDate ?? '—'}</td>
                  <td className="px-3 py-2 font-mono text-[10px]" style={{ color: '#3a5060' }}>{d.uploadedBy ?? '—'}</td>
                  <td className="px-3 py-2 font-mono text-[10px]" style={{ color: '#3a5060' }}>{d.verifiedDate ?? '—'}</td>
                  <td className="px-3 py-2 font-mono text-[10px]" style={{ color: '#3a5060' }}>{d.verifiedBy ?? '—'}</td>
                  <td className="px-3 py-2 text-[10px]" style={{ color: '#8c9bab' }}>{d.remarks ?? '—'}</td>
                  <td className="px-3 py-2">
                    <button type="button" onClick={() => openPreview(d)} disabled={previewingId === d.id} className="text-[9px] font-mono transition-opacity duration-150 hover:opacity-70 disabled:opacity-50" style={{ color: '#5ba3ff' }}>{previewingId === d.id ? 'Loading…' : 'Preview'}</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {previewError&&<div className="mt-3 rounded border border-red-800/40 bg-red-500/10 px-3 py-2 text-[11px] text-red-400">{previewError}</div>}
      {preview&&(
        <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/80 p-4" role="dialog" aria-modal="true" aria-label={`Preview ${preview.name}`}>
          <div className="flex h-[90vh] w-full max-w-5xl flex-col overflow-hidden rounded-xl border border-[#293545] bg-[#0d1017] shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#293545] px-4 py-3">
              <span className="truncate text-sm font-semibold text-white">{preview.name}</span>
              <button type="button" onClick={closePreview} className="rounded px-3 py-1 text-xl text-[#8c9bab] hover:bg-[#1a2030] hover:text-white" aria-label="Close preview">×</button>
            </div>
            <iframe src={preview.url} title={preview.name} className="min-h-0 flex-1 bg-white" />
          </div>
        </div>
      )}
    </div>
  )
}

// ── Employment Tab ───────────────────────────────────────────────────────────
function EmploymentTab({ customer, onUpdate, onActivity }: { customer: Customer; onUpdate: (p: Partial<Customer>) => void; onActivity: (d: string) => void }) {
  const [editing, setEditing] = useState(false)
  const [form, setForm] = useState(customer.employment)
  const isOrg = customer.type === 'Organisation'

  function save() {
    onUpdate({ employment: form })
    onActivity(`${isOrg ? 'Business' : 'Employment'} profile updated`)
    setEditing(false)
  }

  const INPUT = "w-full px-2.5 py-1.5 rounded text-[11px] font-mono outline-none bg-[#121620] border border-[#1a2030] text-[#c8d8e8]"

  return (
    <div className="max-w-xl rounded p-4" style={{ background: '#0d1017', border: '1px solid #1a2333' }}>
      <div className="flex justify-between items-center mb-3">
        <span className="text-[9px] font-mono uppercase tracking-wider" style={{ color: '#3a5060' }}>{isOrg ? 'Business Profile' : 'Employment Profile'}</span>
        {editing ? (
          <div className="flex gap-2">
            <button onClick={() => { setEditing(false); setForm(customer.employment) }} className="px-2.5 py-1 text-[9px] font-mono rounded" style={{ background: '#1a2030', color: '#c8d8e8' }}>Cancel</button>
            <button onClick={save} className="px-2.5 py-1 text-[9px] font-mono rounded font-bold" style={{ background: '#22c55e', color: '#000' }}>Save</button>
          </div>
        ) : (
          <button onClick={() => setEditing(true)} className="px-2.5 py-1 text-[9px] font-mono rounded" style={{ background: '#1a2030', color: '#5ba3ff' }}>Edit</button>
        )}
      </div>

      {editing ? (
        <div className="space-y-3">
          <div>
            <label className="text-[9px] font-mono" style={{ color: '#698199' }}>{isOrg ? 'Business Type' : 'Employment Type'}</label>
            <select className={INPUT} value={form.type} onChange={(e) => setForm((p) => ({ ...p, type: e.target.value as EmploymentType }))}>
              {EMPLOYMENT_TYPE_OPTIONS.map((t) => <option key={t}>{t}</option>)}
            </select>
          </div>
          <div>
            <label className="text-[9px] font-mono" style={{ color: '#698199' }}>{isOrg ? 'Business Name' : 'Employer / Business Name'}</label>
            <input className={INPUT} value={form.employerOrBusinessName} onChange={(e) => setForm((p) => ({ ...p, employerOrBusinessName: e.target.value }))} />
          </div>
          <div>
            <label className="text-[9px] font-mono" style={{ color: '#698199' }}>Designation / Business Type</label>
            <input className={INPUT} value={form.designationOrBusinessType ?? ''} onChange={(e) => setForm((p) => ({ ...p, designationOrBusinessType: e.target.value }))} />
          </div>
          <div>
            <label className="text-[9px] font-mono" style={{ color: '#698199' }}>{!isOrg && customer.employment.type === 'Salaried' ? 'Date of Joining' : 'Start Date'}</label>
            <input type="date" className={INPUT} value={form.startDate ?? ''} onChange={(e) => setForm((p) => ({ ...p, startDate: e.target.value }))} />
          </div>
          {!isOrg && <>
            <div><label className="text-[9px] font-mono" style={{ color: '#698199' }}>Employee ID</label><input className={INPUT} value={form.employeeId ?? ''} onChange={(e) => setForm((p) => ({ ...p, employeeId: e.target.value }))} /></div>
            <div><label className="text-[9px] font-mono" style={{ color: '#698199' }}>Department</label><input className={INPUT} value={form.department ?? ''} onChange={(e) => setForm((p) => ({ ...p, department: e.target.value }))} /></div>
            <div><label className="text-[9px] font-mono" style={{ color: '#698199' }}>Salary Account Bank</label><input className={INPUT} value={form.salaryAccountBank ?? ''} onChange={(e) => setForm((p) => ({ ...p, salaryAccountBank: e.target.value }))} /></div>
            <div><label className="text-[9px] font-mono" style={{ color: '#698199' }}>Existing Employer Loans</label><input type="number" min={0} className={INPUT} value={form.existingEmployerLoans ?? ''} onChange={(e) => setForm((p) => ({ ...p, existingEmployerLoans: e.target.value === '' ? undefined : Number(e.target.value) }))} /></div>
            <div><label className="text-[9px] font-mono" style={{ color: '#698199' }}>Retirement Date</label><input type="date" className={INPUT} value={form.retirementDate ?? ''} onChange={(e) => setForm((p) => ({ ...p, retirementDate: e.target.value }))} /></div>
          </>}
        </div>
      ) : (
        <>
          <InfoRow label={isOrg ? 'Business Type' : 'Employment Type'} value={customer.employment.type} />
          <InfoRow label={isOrg ? 'Business Name' : 'Employer'} value={customer.employment.employerOrBusinessName} />
          <InfoRow label="Designation / Business Type" value={customer.employment.designationOrBusinessType ?? '—'} />
          <InfoRow label={!isOrg && customer.employment.type === 'Salaried' ? 'Date of Joining' : 'Start Date'} value={customer.employment.startDate ?? '—'} />
          {!isOrg && <>
            <InfoRow label="Employee ID" value={customer.employment.employeeId ?? '—'} />
            <InfoRow label="Department" value={customer.employment.department ?? '—'} />
            <InfoRow label="Salary Account Bank" value={customer.employment.salaryAccountBank ?? '—'} />
            <InfoRow label="Existing Employer Loans" value={customer.employment.existingEmployerLoans != null ? formatCurrency(customer.employment.existingEmployerLoans) : '—'} mono />
            <InfoRow label="Retirement Date" value={customer.employment.retirementDate ?? '—'} />
          </>}
          {!isOrg && customer.occupationDetails && (
            <div className="mt-3 pt-3" style={{ borderTop: '1px solid #1a2030' }}>
              <div className="text-[9px] font-mono uppercase tracking-wider mb-2" style={{ color: '#3a5060' }}>Occupation Details</div>
              {customer.occupationDetails.practiceName && <InfoRow label="Business / Practice Name" value={customer.occupationDetails.practiceName} />}
              {customer.occupationDetails.natureOfWork && <InfoRow label="Nature of Work" value={customer.occupationDetails.natureOfWork} />}
              {customer.occupationDetails.selfEmployedStartDate && <InfoRow label="Start Date" value={customer.occupationDetails.selfEmployedStartDate} />}
              {customer.occupationDetails.profession && <InfoRow label="Profession" value={customer.occupationDetails.profession} />}
              {customer.occupationDetails.practiceOrgName && <InfoRow label="Practice / Organisation Name" value={customer.occupationDetails.practiceOrgName} />}
              {customer.occupationDetails.yearsInProfession != null && <InfoRow label="Years in Profession" value={String(customer.occupationDetails.yearsInProfession)} />}
              {customer.occupationDetails.agricultureType && <InfoRow label="Type of Agriculture" value={customer.occupationDetails.agricultureType} />}
              {customer.occupationDetails.landOwnershipType && <InfoRow label="Land Ownership / Type" value={customer.occupationDetails.landOwnershipType} />}
              {customer.occupationDetails.landArea != null && <InfoRow label="Area of Land" value={String(customer.occupationDetails.landArea)} />}
              {customer.occupationDetails.landAreaUnit && <InfoRow label="Land Area Unit" value={customer.occupationDetails.landAreaUnit} />}
              {customer.occupationDetails.yearsInAgriculture != null && <InfoRow label="Years in Agriculture" value={String(customer.occupationDetails.yearsInAgriculture)} />}
              {customer.occupationDetails.institutionName && <InfoRow label="Institution Name" value={customer.occupationDetails.institutionName} />}
              {customer.occupationDetails.courseProgram && <InfoRow label="Course / Program" value={customer.occupationDetails.courseProgram} />}
              {customer.occupationDetails.expectedGraduationYear && <InfoRow label="Expected Graduation Year" value={customer.occupationDetails.expectedGraduationYear} />}
              {customer.occupationDetails.previousOccupation && <InfoRow label="Previous Occupation" value={customer.occupationDetails.previousOccupation} />}
              {customer.occupationDetails.previousEmployer && <InfoRow label="Previous Employer / Organisation" value={customer.occupationDetails.previousEmployer} />}
              {customer.occupationDetails.pensionType && <InfoRow label="Pension Type" value={customer.occupationDetails.pensionType} />}
              {customer.occupationDetails.occupationDescription && <InfoRow label="Occupation Description" value={customer.occupationDetails.occupationDescription} />}
            </div>
          )}
        </>
      )}
    </div>
  )
}

// ── Financial Tab ────────────────────────────────────────────────────────────
function FinancialTab({ customer, onUpdate, onActivity }: { customer: Customer; onUpdate: (p: Partial<Customer>) => void; onActivity: (d: string) => void }) {
  const [editing, setEditing] = useState(false)
  const [form, setForm] = useState({
        monthlyNetIncome: String(customer.financial.monthlyNetIncome ?? 0),
        otherMonthlyIncome: String(customer.financial.otherMonthlyIncome ?? 0),
  })
  const [error, setError] = useState('')

  function save() {
    const vals = [form.monthlyNetIncome, form.otherMonthlyIncome]
    if (vals.some((v) => v.trim() !== '' && (isNaN(Number(v)) || Number(v) < 0))) {
      setError('Enter valid non-negative amounts')
      return
    }
    onUpdate({
      financial: {
        monthlyNetIncome: Number(form.monthlyNetIncome) || 0,
        otherMonthlyIncome: Number(form.otherMonthlyIncome) || 0,
      },
    })
    onActivity('Financial profile updated')
    setEditing(false)
    setError('')
  }

  const INPUT = "w-full px-2.5 py-1.5 rounded text-[11px] font-mono outline-none bg-[#121620] border border-[#1a2030] text-[#c8d8e8]"
  const net = netAvailableIncome({
  monthlyNetIncome: customer.financial.monthlyNetIncome ?? 0,
  otherMonthlyIncome: customer.financial.otherMonthlyIncome ?? 0,
})

  return (
    <div className="max-w-xl rounded p-4" style={{ background: '#0d1017', border: '1px solid #1a2333' }}>
      <div className="flex justify-between items-center mb-3">
        <span className="text-[9px] font-mono uppercase tracking-wider" style={{ color: '#3a5060' }}>Financial Profile</span>
        {editing ? (
          <div className="flex gap-2">
            <button onClick={() => { setEditing(false); setError('') }} className="px-2.5 py-1 text-[9px] font-mono rounded" style={{ background: '#1a2030', color: '#c8d8e8' }}>Cancel</button>
            <button onClick={save} className="px-2.5 py-1 text-[9px] font-mono rounded font-bold" style={{ background: '#22c55e', color: '#000' }}>Save</button>
          </div>
        ) : (
          <button onClick={() => setEditing(true)} className="px-2.5 py-1 text-[9px] font-mono rounded" style={{ background: '#1a2030', color: '#5ba3ff' }}>Edit</button>
        )}
      </div>

      {editing ? (
        <div className="space-y-3">
          {error && <div className="text-[10px] font-mono" style={{ color: '#f0455f' }}>{error}</div>}
          <div>
            <label className="text-[9px] font-mono" style={{ color: '#698199' }}>Monthly Net Income (₹)</label>
            <input type="number" min={0} className={INPUT} value={form.monthlyNetIncome} onKeyDown={blockNegativeNumberKeys} onChange={(e) => positiveNumberInput(e, (value) => setForm((p) => ({ ...p, monthlyNetIncome: value })))} />
          </div>
          <div>
            <label className="text-[9px] font-mono" style={{ color: '#698199' }}>Other Monthly Income (₹)</label>
            <input type="number" min={0} className={INPUT} value={form.otherMonthlyIncome} onKeyDown={blockNegativeNumberKeys} onChange={(e) => positiveNumberInput(e, (value) => setForm((p) => ({ ...p, otherMonthlyIncome: value })))} />
          </div>
        </div>
      ) : (
        <>
          <InfoRow label="Monthly Net Income" value={formatCurrency(customer.financial.monthlyNetIncome ?? 0)} mono />
          <InfoRow label="Other Monthly Income" value={formatCurrency(customer.financial.otherMonthlyIncome ?? 0)} mono />
          <InfoRow label="Source of Income" value={customer.sourceOfIncome ?? '—'} />
          <InfoRow label="Annual Income" value={customer.annualIncome != null ? formatCurrency(customer.annualIncome) : '—'} mono />
          <div className="mt-2 pt-2" style={{ borderTop: '1px solid #1a2030' }}>
            <InfoRow label="Net Available Income" value={formatCurrency(net)} mono />
          </div>
        </>
      )}
    </div>
  )
}

// ── Account Tab ──────────────────────────────────────────────────────────────
// Categorized view of the fields collected by the onboarding wizard that
// don't already have a home in the other tabs: servicing branch details,
// nominee (Individual) / beneficial owners (Organisation), organisation
// registration details, occupation & income (Individual), and the
// signature/location verification captured during onboarding.
function AccountTab({ customer }: { customer: Customer }) {
  const isOrg = customer.type === 'Organisation'
  const acc = customer.accountDetails
  const loc = customer.locationVerification
  const accBankName = acc?.bankName ?? '—'

  return (
    <div className="max-w-3xl space-y-4">
      <div className="rounded p-4" style={{ background: '#0d1017', border: '1px solid #1a2333' }}>
        <div className="text-[9px] font-mono uppercase tracking-wider mb-3" style={{ color: '#3a5060' }}>Branch Details</div>
        <InfoRow label="Bank Name" value={accBankName} />
        <InfoRow label="Branch Name" value={acc?.branchName ?? '—'} />
        <InfoRow label="Branch ID" value={acc?.branchId ?? '—'} mono />
        <InfoRow label="IFSC Code" value={acc?.ifscCode ?? '—'} mono />
      </div>

      {!isOrg ? (
        <div className="rounded p-4" style={{ background: '#0d1017', border: '1px solid #1a2333' }}>
          <div className="text-[9px] font-mono uppercase tracking-wider mb-3" style={{ color: '#3a5060' }}>Occupation & Income</div>
          <InfoRow label="Occupation Type" value={customer.occupationType ?? '—'} />
          <InfoRow label="Source of Income" value={customer.sourceOfIncome ?? '—'} />
          <InfoRow label="Annual Income" value={customer.annualIncome != null ? formatCurrency(customer.annualIncome) : '—'} mono />
          <div className="mt-3 pt-3" style={{ borderTop: '1px solid #1a2030' }}>
            <div className="text-[9px] font-mono uppercase tracking-wider mb-2" style={{ color: '#3a5060' }}>Nominee</div>
            <InfoRow label="Nominee Name" value={customer.nominee?.name || '—'} />
            <InfoRow label="Relationship" value={customer.nominee?.relationship || '—'} />
          </div>
        </div>
      ) : (
        <div className="rounded p-4" style={{ background: '#0d1017', border: '1px solid #1a2333' }}>
          <div className="text-[9px] font-mono uppercase tracking-wider mb-3" style={{ color: '#3a5060' }}>Organisation Details</div>
          <InfoRow label="Entity Name" value={customer.organisation?.entityName ?? customer.name ?? '—'} />
          <InfoRow label="Trade Name (DBA)" value={customer.organisation?.tradeName ?? '—'} />
          <InfoRow label="Constitution" value={customer.organisation?.constitution ?? '—'} />
          <InfoRow label="Country of Incorporation" value={customer.organisation?.countryOfIncorporation ?? '—'} />
          <InfoRow label="State of Registration" value={customer.organisation?.stateOfRegistration ?? '—'} />
          <InfoRow label="Years in Business" value={customer.organisation?.yearsInBusiness != null ? String(customer.organisation.yearsInBusiness) : '—'} />
          <InfoRow label="Number of Employees" value={customer.organisation?.numberOfEmployees != null ? String(customer.organisation.numberOfEmployees) : '—'} />
          <InfoRow label="MCA Registration No." value={customer.organisation?.mcaRegistrationNo ?? '—'} mono />
          <InfoRow label="CIN" value={customer.organisation?.cin ?? '—'} mono />
          <InfoRow label="LLPIN" value={customer.organisation?.llpin ?? '—'} mono />
          <InfoRow label="TAN" value={customer.organisation?.tanNumber ?? '—'} mono />
          <InfoRow label="Udyam Registration No." value={customer.organisation?.udyamRegistrationNo ?? '—'} mono />
          <InfoRow label="Industry Type" value={customer.organisation?.industryType ?? '—'} />
          <InfoRow label="Sub-Industry" value={customer.organisation?.subIndustry ?? '—'} />
          <InfoRow label="Products / Services" value={customer.organisation?.productsServices ?? '—'} />
          <InfoRow label="Operating Locations" value={customer.organisation?.operatingLocations ?? '—'} />
          <InfoRow label="Business Description" value={customer.organisation?.businessDescription ?? '—'} />
          <InfoRow label="Annual Turnover" value={customer.organisation?.annualTurnover != null ? formatCurrency(customer.organisation.annualTurnover) : '—'} mono />
          <InfoRow label="Annual Revenue" value={customer.organisation?.annualRevenue != null ? formatCurrency(customer.organisation.annualRevenue) : '—'} mono />
          <InfoRow label="Annual Profit" value={customer.organisation?.annualProfit != null ? formatCurrency(customer.organisation.annualProfit) : '—'} mono />
          <InfoRow label="Net Worth" value={customer.organisation?.netWorth != null ? formatCurrency(customer.organisation.netWorth) : '—'} mono />
          <InfoRow label="Existing Debt / Obligations" value={customer.organisation?.existingDebt != null ? formatCurrency(customer.organisation.existingDebt) : '—'} mono />
          <InfoRow label="GSTIN" value={customer.organisation?.gstin ?? '—'} mono />
          <InfoRow label="Primary Contact Name" value={customer.organisation?.primaryContactName ?? '—'} />
          <InfoRow label="Primary Contact Designation" value={customer.organisation?.primaryContactDesignation ?? '—'} />

          <div className="mt-3 pt-3" style={{ borderTop: '1px solid #1a2030' }}>
            <div className="text-[9px] font-mono uppercase tracking-wider mb-2" style={{ color: '#3a5060' }}>Key Persons (Directors / Partners / Trustees)</div>
            {customer.organisation?.keyPersons?.length ? (
              <div className="space-y-2">
                {customer.organisation.keyPersons.map((k, i) => (
                  <div key={k.personId ?? i} className="rounded p-2.5" style={{ background: '#121620', border: '1px solid #1a2030' }}>
                    <div className="flex justify-between items-center">
                      <span className="text-[11px]" style={{ color: '#c8d8e8' }}>{k.name}{k.designation ? ` — ${k.designation}` : ''}</span>
                      <span className="text-[9px] font-mono" style={{ color: '#5ba3ff' }}>{k.role}</span>
                    </div>
                    <div className="flex flex-wrap gap-x-3 mt-1 text-[9px] font-mono" style={{ color: '#698199' }}>
                      {k.pan && <span>PAN: {k.pan}</span>}
                      {k.din && <span>DIN: {k.din}</span>}
                      {k.ownershipPercentage != null && <span>Ownership: {k.ownershipPercentage}%</span>}
                      {k.existingCustomerId && <span style={{ color: '#22c55e' }}>Linked: {k.existingCustomerId}</span>}
                      {k.kycStatus && <span>KYC: {k.kycStatus}</span>}
                    </div>
                  </div>
                ))}
              </div>
            ) : <p className="text-[10px] font-mono" style={{ color: '#3a5060' }}>None on record</p>}
          </div>

          <div className="mt-3 pt-3" style={{ borderTop: '1px solid #1a2030' }}>
            <div className="text-[9px] font-mono uppercase tracking-wider mb-2" style={{ color: '#3a5060' }}>Beneficial Owners (UBO)</div>
            {customer.organisation?.beneficialOwners?.length ? (
              <div className="space-y-2">
                {customer.organisation.beneficialOwners.map((b, i) => (
                  <div key={i} className="rounded p-2.5" style={{ background: '#121620', border: '1px solid #1a2030' }}>
                    <div className="flex justify-between items-center">
                      <span className="text-[11px]" style={{ color: '#c8d8e8' }}>{b.name}{b.panOrId ? ` (${b.panOrId})` : ''}</span>
                      <span className="font-mono text-[10px]" style={{ color: '#c8d8e8' }}>
                        {b.sharePercentage != null ? `${b.sharePercentage}% own.` : ''}{b.controlPercentage != null ? ` / ${b.controlPercentage}% ctrl.` : ''}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-x-3 mt-1 text-[9px] font-mono" style={{ color: '#698199' }}>
                      {b.natureOfControl && <span>Control: {b.natureOfControl}</span>}
                      {b.isPEP && <span style={{ color: '#f5a623' }}>PEP</span>}
                      {b.cersaiRegistrationNo && <span>CERSAI: {b.cersaiRegistrationNo}</span>}
                      {b.existingCustomerId && <span style={{ color: '#22c55e' }}>Linked: {b.existingCustomerId}</span>}
                      {b.kycStatus && <span>KYC: {b.kycStatus}</span>}
                    </div>
                  </div>
                ))}
              </div>
            ) : <p className="text-[10px] font-mono" style={{ color: '#3a5060' }}>None on record</p>}
          </div>

          <div className="mt-3 pt-3" style={{ borderTop: '1px solid #1a2030' }}>
            <div className="text-[9px] font-mono uppercase tracking-wider mb-2" style={{ color: '#3a5060' }}>Authorized Signatories</div>
            {customer.organisation?.authorizedSignatories?.length ? (
              <div className="space-y-2">
                {customer.organisation.authorizedSignatories.map((s, i) => (
                  <div key={s.personId ?? i} className="rounded p-2.5" style={{ background: '#121620', border: '1px solid #1a2030' }}>
                    <div className="flex justify-between items-center">
                      <span className="text-[11px]" style={{ color: '#c8d8e8' }}>{s.name}{s.designation ? ` — ${s.designation}` : ''}</span>
                      <span className="text-[9px] font-mono" style={{ color: '#5ba3ff' }}>{s.authorityType ?? '—'}</span>
                    </div>
                    <div className="flex flex-wrap gap-x-3 mt-1 text-[9px] font-mono" style={{ color: '#698199' }}>
                      {s.boardResolutionRef && <span>Resolution: {s.boardResolutionRef}</span>}
                      {s.effectiveDate && <span>From: {s.effectiveDate}</span>}
                      {s.expiryDate && <span>To: {s.expiryDate}</span>}
                      {s.existingCustomerId && <span style={{ color: '#22c55e' }}>Linked: {s.existingCustomerId}</span>}
                    </div>
                  </div>
                ))}
              </div>
            ) : <p className="text-[10px] font-mono" style={{ color: '#3a5060' }}>None on record</p>}
          </div>
        </div>
      )}

      {(customer.currentAddress || customer.permanentAddress) && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded p-4" style={{ background: '#0d1017', border: '1px solid #1a2333' }}>
            <div className="text-[9px] font-mono uppercase tracking-wider mb-2" style={{ color: '#3a5060' }}>Current Address</div>
            {customer.currentAddress ? (
              <p className="text-[11px] font-mono leading-relaxed" style={{ color: '#c8d8e8' }}>
                {customer.currentAddress.line1}{customer.currentAddress.line2 ? `, ${customer.currentAddress.line2}` : ''}<br />
                {customer.currentAddress.city}{customer.currentAddress.district ? `, ${customer.currentAddress.district}` : ''}<br />
                {customer.currentAddress.state}, {customer.currentAddress.country} — {customer.currentAddress.pincode}
              </p>
            ) : <p className="text-[10px] font-mono" style={{ color: '#3a5060' }}>Not on record</p>}
          </div>
          <div className="rounded p-4" style={{ background: '#0d1017', border: '1px solid #1a2333' }}>
            <div className="text-[9px] font-mono uppercase tracking-wider mb-2" style={{ color: '#3a5060' }}>Permanent Address</div>
            {customer.permanentAddress ? (
              <p className="text-[11px] font-mono leading-relaxed" style={{ color: '#c8d8e8' }}>
                {customer.permanentAddress.line1}{customer.permanentAddress.line2 ? `, ${customer.permanentAddress.line2}` : ''}<br />
                {customer.permanentAddress.city}{customer.permanentAddress.district ? `, ${customer.permanentAddress.district}` : ''}<br />
                {customer.permanentAddress.state}, {customer.permanentAddress.country} — {customer.permanentAddress.pincode}
              </p>
            ) : <p className="text-[10px] font-mono" style={{ color: '#3a5060' }}>Not on record</p>}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded p-4" style={{ background: '#0d1017', border: '1px solid #1a2333' }}>
          <div className="text-[9px] font-mono uppercase tracking-wider mb-2" style={{ color: '#3a5060' }}>Signature / eSign</div>
          <InfoRow label="Status" value={customer.eSignStatus ?? '—'} />
        </div>
        <div className="rounded p-4" style={{ background: '#0d1017', border: '1px solid #1a2333' }}>
          <div className="text-[9px] font-mono uppercase tracking-wider mb-2" style={{ color: '#3a5060' }}>Location Verification (Liveness)</div>
          <InfoRow label="Verified Live" value={loc?.verified ? 'Yes' : 'No'} />
          {loc?.checkedAt && <InfoRow label="Checked At" value={new Date(loc.checkedAt).toLocaleString()} />}
          {loc?.note && <p className="text-[9px] font-mono mt-1" style={{ color: '#698199' }}>{loc.note}</p>}
        </div>
      </div>
    </div>
  )
}

// ── Activity Tab ─────────────────────────────────────────────────────────────
function ActivityTab({ customer }: { customer: Customer }) {
  const sorted = [...customer.activity].sort((a, b) => b.date.localeCompare(a.date))
  return (
    <div className="max-w-xl">
      <span className="text-[9px] font-mono uppercase tracking-wider" style={{ color: '#3a5060' }}>Customer Activity</span>
      {sorted.length === 0 ? (
        <p className="text-[11px] font-mono py-8 text-center" style={{ color: '#3a5060' }}>No activity recorded yet.</p>
      ) : (
        <div className="mt-3 space-y-3">
          {sorted.map((entry) => (
            <div key={entry.id} className="flex gap-3">
              <div className="w-1.5 h-1.5 rounded-full mt-1.5 shrink-0" style={{ background: '#5ba3ff' }} />
              <div>
                <p className="text-[9px] font-mono" style={{ color: '#3a5060' }}>{entry.date}</p>
                <p className="text-[11px]" style={{ color: '#c8d8e8' }}>{entry.description}</p>
                {entry.actor && <p className="text-[9px] font-mono" style={{ color: '#698199' }}>By: {entry.actor}</p>}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

// StatusChangeModal now lives in ./customerUI (shared with the list view
// above and with Onboarding Requests) — see the import at the top of this file.