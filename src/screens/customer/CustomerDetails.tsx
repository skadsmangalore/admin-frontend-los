import { useState, useMemo } from 'react'
import { Search, ArrowLeft, Plus, LayoutDashboard, List as ListIcon } from 'lucide-react'
import { CUSTOMERS, LOAN_APPLICATIONS } from '../../data'
import type { Customer, CustomerSource, EmploymentType, Gender, Screen } from '../../types'
import {
  KYC_STATUS_COLOR, DOCUMENT_STATUS_COLOR, ACTIVE_STATUS_COLOR, SOURCE_COLOR,
  STATES, EMPLOYMENT_TYPES, GENDERS,
  formatCurrency, netAvailableIncome, validateMobile, validateEmail, validatePincode,
} from './customerConstants'
import { Badge, Pagination, DataToolbar, StatusToggleBadge, StatusChangeModal } from './customerUI'
import { customersToCSV, downloadCSV, downloadBlob, parseCustomersCSV } from './customerIO'
import {
  fetchCustomers, importCustomersFile, exportCustomers,
  updateCustomer as updateCustomerApi, addCustomerActivity as addCustomerActivityApi,
  ApiUnavailableError, isBackendConfigured, type CustomerListQuery,
} from './api/customerApi'
import { useAppSelector, useAppDispatch } from '../../store/hooks'
import { customersSet, customersAdded, customerUpdated, customerActivityAdded } from '../../store/customersSlice'

const PAGE_SIZE = 10
const PROFILE_TABS = ['Overview', 'Applications', 'KYC', 'Documents', 'Employment', 'Financial', 'Account', 'Activity'] as const
type ProfileTab = typeof PROFILE_TABS[number]

interface CustomerDetailsProps {
  initialCustomerId?: string | null
  onConsumeInitialCustomerId?: () => void
  onNavigateToCreation?: () => void
  onCreateApplicationFor?: (customer: { id: string; name: string; pan: string; mobile: string; email: string }) => void
  /** Screen the user was on immediately before navigating here (e.g. via
   * "View Profile" from Onboarding Requests). Used so the profile's Back
   * button can return to that screen instead of just this module's own list. */
  returnScreen?: Screen | 'dashboard'
  /** Same navigation function the Sidebar uses (App.tsx's setScreen). */
  onNavigate?: (screen: Screen | 'dashboard') => void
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
  const [statusModalCustomerId, setStatusModalCustomerId] = useState<string | null>(null)

  // Whether this mount was opened directly at a customer's profile from
  // another screen (e.g. Onboarding Requests' "View Profile"), fixed for
  // the lifetime of this mount so the Back button knows where "back" means.
  const [openedExternally] = useState<boolean>(!!initialCustomerId)

  // consume the "open this customer directly" signal from other sub-modules once
  useState(() => { if (initialCustomerId) onConsumeInitialCustomerId?.() })

  // ── List filters/search/pagination state ─────────────────────────────────────
  const [search, setSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState('All')
  const [sourceFilter, setSourceFilter] = useState('All')
  const [kycFilter, setKycFilter] = useState('All')
  const [statusFilter, setStatusFilter] = useState('All')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [page, setPage] = useState(1)

  const selected = customers.find((c) => c.id === selectedId) ?? null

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

  function updateCustomer(id: string, patch: Partial<Customer>) {
    // Optimistic local update so the UI reflects the edit immediately.
    const stamped = { ...patch, updatedAt: new Date().toISOString().slice(0, 10), updatedBy: 'CURRENT_USER' }
    dispatch(customerUpdated({ id, patch: stamped }))
    const idx = CUSTOMERS.findIndex((c) => c.id === id)
    if (idx !== -1) CUSTOMERS[idx] = { ...CUSTOMERS[idx], ...stamped }

    // Persist to the backend in the background (PATCH /api/customers/{id}).
    // On no-backend-configured this just resolves to the local state above,
    // which is already applied — no user-visible effect either way.
    updateCustomerApi(id, patch).catch((err) => {
      if (!(err instanceof ApiUnavailableError)) {
        setDataError(err instanceof Error ? err.message : 'Could not save the change to the server.')
      }
    })
  }

  function addActivity(id: string, description: string) {
    const entry = { id: `AC-${id}-${Date.now()}`, date: new Date().toISOString().slice(0, 10), description, actor: 'CURRENT_USER' }
    dispatch(customerActivityAdded({ id, entry }))
    const idx = CUSTOMERS.findIndex((c) => c.id === id)
    if (idx !== -1) CUSTOMERS[idx] = { ...CUSTOMERS[idx], activity: [...CUSTOMERS[idx].activity, entry] }

    // Persist to the backend in the background (POST /api/customers/{id}/activity).
    addCustomerActivityApi(id, description).catch((err) => {
      if (!(err instanceof ApiUnavailableError)) {
        setDataError(err instanceof Error ? err.message : 'Could not save the activity entry to the server.')
      }
    })
  }

  // ── Dashboard metrics ──────────────────────────────────────────────────────────
  const metrics = useMemo(() => {
    const total = customers.length
    const active = customers.filter((c) => c.status === 'Active').length
    const inactive = total - active
    const individual = customers.filter((c) => c.type === 'Individual').length
    const organisation = total - individual
    const manual = customers.filter((c) => c.source !== 'Consumer App').length
    const viaApp = total - manual
    const kycPending = customers.filter((c) => c.kycStatus === 'Pending' || c.kycStatus === 'In Review').length
    const kycVerified = customers.filter((c) => c.kycStatus === 'Verified').length
    const withApplications = customers.filter((c) => LOAN_APPLICATIONS.some((a) => a.customerId === c.id)).length

    const sourceCounts: Record<string, number> = {}
    customers.forEach((c) => { sourceCounts[c.source] = (sourceCounts[c.source] ?? 0) + 1 })

    const monthCounts: Record<string, number> = {}
    customers.forEach((c) => {
      const m = c.createdAt.slice(0, 7)
      monthCounts[m] = (monthCounts[m] ?? 0) + 1
    })
    const months = Object.keys(monthCounts).sort()

    return { total, active, inactive, individual, organisation, manual, viaApp, kycPending, kycVerified, withApplications, sourceCounts, months, monthCounts }
  }, [customers])

  // ── Filtered + paginated list ───────────────────────────────────────────────
  const filtered = useMemo(() => {
    return customers.filter((c) => {
      if (typeFilter !== 'All' && c.type !== typeFilter) return false
      if (sourceFilter !== 'All' && c.source !== sourceFilter) return false
      if (kycFilter !== 'All' && c.kycStatus !== kycFilter) return false
      if (statusFilter !== 'All' && c.status !== statusFilter) return false
      if (dateFrom && c.createdAt < dateFrom) return false
      if (dateTo && c.createdAt > dateTo) return false
      if (search) {
        const q = search.toLowerCase()
        const matches = c.id.toLowerCase().includes(q) || c.name.toLowerCase().includes(q) || c.pan.toLowerCase().includes(q) ||
          c.mobile.includes(q) || c.email.toLowerCase().includes(q) || (c.consumerAppCustomerId ?? '').toLowerCase().includes(q)
        if (!matches) return false
      }
      return true
    })
  }, [customers, search, typeFilter, sourceFilter, kycFilter, statusFilter, dateFrom, dateTo])

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const pageSafe = Math.min(page, totalPages)
  const pageItems = filtered.slice((pageSafe - 1) * PAGE_SIZE, pageSafe * PAGE_SIZE)

  function openProfile(id: string) {
    setSelectedId(id)
    setProfileTab('Overview')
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
          // If we landed straight on this profile from another screen
          // (Onboarding Requests, Customer Creation, ...), Back should
          // return there instead of stopping at this module's own list.
          if (openedExternally && returnScreen && returnScreen !== 'customer-details') {
            onNavigate?.(returnScreen)
          }
        }}
        onUpdate={(patch) => updateCustomer(selected.id, patch)}
        onActivity={(desc) => addActivity(selected.id, desc)}
        onCreateApplication={() => onCreateApplicationFor?.({ id: selected.id, name: selected.name, pan: selected.pan, mobile: selected.mobile, email: selected.email })}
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
          <div className="px-6 py-3 flex items-center gap-2 flex-wrap" style={{ borderBottom: '1px solid #1a2030' }}>
            <div className="flex items-center gap-2 px-3 py-1.5 rounded flex-1 min-w-[260px]" style={{ background: '#0e1520', border: '1px solid #1a2030' }}>
              <Search size={13} color="#3a5060" />
              <input
                placeholder="Search by Customer ID, Consumer App ID, Name, PAN, Mobile or Email"
                value={search}
                onChange={(e) => { setSearch(e.target.value); setPage(1) }}
                className="bg-transparent outline-none text-[11px] font-mono flex-1"
                style={{ color: '#c8d8e8' }}
              />
            </div>
            {[
              { value: typeFilter, set: setTypeFilter, options: ['All', 'Individual', 'Organisation'], label: 'Type' },
              { value: sourceFilter, set: setSourceFilter, options: ['All', 'Branch', 'Consumer App'], label: 'Source' },
              { value: kycFilter, set: setKycFilter, options: ['All', 'Pending', 'In Review', 'Verified', 'Rejected', 'Expired'], label: 'KYC' },
              { value: statusFilter, set: setStatusFilter, options: ['All', 'Active', 'Inactive'], label: 'Status' },
            ].map((f) => (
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
                    {['Customer', 'Customer ID', 'Type', 'Source', 'KYC', 'Status', 'Applications', 'Last Updated', ''].map((h) => (
                      <th key={h} className="text-left px-4 py-2 text-[9px] font-mono uppercase tracking-wider whitespace-nowrap" style={{ color: '#3a5060' }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {pageItems.map((c) => {
                    const appCount = LOAN_APPLICATIONS.filter((a) => a.customerId === c.id).length
                    return (
                      <tr
                        key={c.id}
                        className="cursor-pointer transition-colors duration-150 hover:bg-[#0f141f]"
                        style={{ borderBottom: '1px solid #0e1520' }}
                        onClick={() => openProfile(c.id)}
                      >
                        <td className="px-4 py-2.5 font-medium" style={{ color: '#c8d8e8' }}>{c.name}</td>
                        <td className="px-4 py-2.5 font-mono" style={{ color: '#5ba3ff' }}>{c.id}</td>
                        <td className="px-4 py-2.5" style={{ color: '#8c9bab' }}>{c.type}</td>
                        <td className="px-4 py-2.5"><Badge label={c.source} color={SOURCE_COLOR[c.source]} /></td>
                        <td className="px-4 py-2.5"><Badge label={c.kycStatus} color={KYC_STATUS_COLOR[c.kycStatus]} /></td>
                        <td className="px-4 py-2.5">
                          <StatusToggleBadge
                            label={c.status}
                            color={ACTIVE_STATUS_COLOR[c.status]}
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

function CustomerProfile({ customer, applications, activeTab, onTabChange, onBack, onUpdate, onActivity, onCreateApplication }: CustomerProfileProps) {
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
              <Badge label={customer.status} color={ACTIVE_STATUS_COLOR[customer.status]} />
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
            <div className="flex flex-col items-end gap-1">
              <button
                onClick={() => setShowStatusModal(true)}
                title="Toggle Active / Inactive status"
                className="flex items-center gap-2 px-3 py-1.5 text-[10px] font-mono rounded cursor-pointer transition-all duration-150 hover:opacity-80 hover:brightness-110"
                style={{ background: '#1a2030', color: '#c8d8e8' }}
              >
                <span
                  className="relative inline-block w-8 h-4 rounded-full shrink-0"
                  style={{ background: customer.status === 'Active' ? '#22c55e' : '#3a5060' }}
                >
                  <span
                    className="absolute top-0.5 w-3 h-3 rounded-full bg-white transition-all"
                    style={{ left: customer.status === 'Active' ? '18px' : '2px' }}
                  />
                </span>
                {customer.status === 'Active' ? 'Active' : 'Inactive'}
              </button>
              <span className="text-[8px] font-mono text-right max-w-[220px]" style={{ color: '#3a5060' }}>
                Placeholder: customers inactive for more than 12 months will automatically be marked Inactive.
              </span>
            </div>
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
        {activeTab === 'Applications' && <ApplicationsTab applications={applications} onCreateApplication={onCreateApplication} />}
        {activeTab === 'KYC' && <KYCTab customer={customer} />}
        {activeTab === 'Documents' && <DocumentsTab customer={customer} />}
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
            onUpdate({ status: newStatus, statusReason: reason, statusChangedDate: new Date().toISOString().slice(0, 10), statusChangedBy: 'CURRENT_USER' })
            onActivity(`Customer status changed to ${newStatus}${reason ? ` — ${reason}` : ''}`)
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
    onUpdate({ mobile, email, gender: gender || undefined, address })
    onActivity('Profile updated — contact/address information')
    setEditing(false)
  }

  const INPUT = "w-full px-2.5 py-1.5 rounded text-[11px] font-mono outline-none bg-[#121620] border border-[#1a2030] text-[#c8d8e8]"

  return (
    <div className="max-w-3xl">
      <div className="flex justify-end mb-3">
        {editing ? (
          <div className="flex gap-2">
            <button onClick={() => { setEditing(false); setMobile(customer.mobile); setEmail(customer.email); setAddress(customer.address); setErrors({}) }} className="px-3 py-1.5 text-[10px] font-mono rounded" style={{ background: '#1a2030', color: '#c8d8e8' }}>Cancel</button>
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
function ApplicationsTab({ applications, onCreateApplication }: { applications: typeof LOAN_APPLICATIONS; onCreateApplication: () => void }) {
  return (
    <div>
      <div className="flex justify-between items-center mb-3">
        <span className="text-[9px] font-mono uppercase tracking-wider" style={{ color: '#3a5060' }}>Applications ({applications.length})</span>
        <button onClick={onCreateApplication} className="px-3 py-1.5 text-[10px] font-mono rounded font-bold" style={{ background: '#5ba3ff', color: '#000' }}>+ New Application</button>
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
function DocumentsTab({ customer }: { customer: Customer }) {
  return (
    <div>
      <span className="text-[9px] font-mono uppercase tracking-wider" style={{ color: '#3a5060' }}>Customer Documents ({customer.documents.length})</span>
      {customer.documents.length === 0 ? (
        <p className="text-[11px] font-mono py-8 text-center" style={{ color: '#3a5060' }}>No documents on file.</p>
      ) : (
        <table className="w-full text-[11px] mt-3">
          <thead><tr style={{ borderBottom: '1px solid #1a2030' }}>
            {['Document Type', 'Reference', 'Status', 'Uploaded', 'Verified', 'Verified By'].map((h) => (
              <th key={h} className="text-left px-3 py-2 text-[9px] font-mono uppercase" style={{ color: '#3a5060' }}>{h}</th>
            ))}
          </tr></thead>
          <tbody>
            {customer.documents.map((d) => (
              <tr key={d.id} style={{ borderBottom: '1px solid #0e1520' }}>
                <td className="px-3 py-2" style={{ color: '#c8d8e8' }}>{d.type}</td>
                <td className="px-3 py-2 font-mono text-[10px]" style={{ color: '#8c9bab' }}>{d.reference ?? '—'}</td>
                <td className="px-3 py-2"><Badge label={d.status} color={DOCUMENT_STATUS_COLOR[d.status]} /></td>
                <td className="px-3 py-2 font-mono text-[10px]" style={{ color: '#3a5060' }}>{d.uploadedDate ?? '—'}</td>
                <td className="px-3 py-2 font-mono text-[10px]" style={{ color: '#3a5060' }}>{d.verifiedDate ?? '—'}</td>
                <td className="px-3 py-2 font-mono text-[10px]" style={{ color: '#3a5060' }}>{d.verifiedBy ?? '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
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
              {EMPLOYMENT_TYPES.map((t) => <option key={t}>{t}</option>)}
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
            <label className="text-[9px] font-mono" style={{ color: '#698199' }}>Start Date</label>
            <input type="date" className={INPUT} value={form.startDate ?? ''} onChange={(e) => setForm((p) => ({ ...p, startDate: e.target.value }))} />
          </div>
        </div>
      ) : (
        <>
          <InfoRow label={isOrg ? 'Business Type' : 'Employment Type'} value={customer.employment.type} />
          <InfoRow label={isOrg ? 'Business Name' : 'Employer'} value={customer.employment.employerOrBusinessName} />
          <InfoRow label="Designation / Business Type" value={customer.employment.designationOrBusinessType ?? '—'} />
          <InfoRow label="Start Date" value={customer.employment.startDate ?? '—'} />
        </>
      )}
    </div>
  )
}

// ── Financial Tab ────────────────────────────────────────────────────────────
function FinancialTab({ customer, onUpdate, onActivity }: { customer: Customer; onUpdate: (p: Partial<Customer>) => void; onActivity: (d: string) => void }) {
  const [editing, setEditing] = useState(false)
  const [form, setForm] = useState({
    monthlyNetIncome: String(customer.financial.monthlyNetIncome),
    otherMonthlyIncome: String(customer.financial.otherMonthlyIncome),
    existingMonthlyObligations: String(customer.financial.existingMonthlyObligations),
  })
  const [error, setError] = useState('')

  function save() {
    const vals = [form.monthlyNetIncome, form.otherMonthlyIncome, form.existingMonthlyObligations]
    if (vals.some((v) => v.trim() !== '' && (isNaN(Number(v)) || Number(v) < 0))) {
      setError('Enter valid non-negative amounts')
      return
    }
    onUpdate({
      financial: {
        monthlyNetIncome: Number(form.monthlyNetIncome) || 0,
        otherMonthlyIncome: Number(form.otherMonthlyIncome) || 0,
        existingMonthlyObligations: Number(form.existingMonthlyObligations) || 0,
      },
    })
    onActivity('Financial profile updated')
    setEditing(false)
    setError('')
  }

  const INPUT = "w-full px-2.5 py-1.5 rounded text-[11px] font-mono outline-none bg-[#121620] border border-[#1a2030] text-[#c8d8e8]"
  const net = netAvailableIncome(customer.financial)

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
            <input type="number" className={INPUT} value={form.monthlyNetIncome} onChange={(e) => setForm((p) => ({ ...p, monthlyNetIncome: e.target.value }))} />
          </div>
          <div>
            <label className="text-[9px] font-mono" style={{ color: '#698199' }}>Other Monthly Income (₹)</label>
            <input type="number" className={INPUT} value={form.otherMonthlyIncome} onChange={(e) => setForm((p) => ({ ...p, otherMonthlyIncome: e.target.value }))} />
          </div>
          <div>
            <label className="text-[9px] font-mono" style={{ color: '#698199' }}>Existing Monthly Obligations (₹)</label>
            <input type="number" className={INPUT} value={form.existingMonthlyObligations} onChange={(e) => setForm((p) => ({ ...p, existingMonthlyObligations: e.target.value }))} />
          </div>
        </div>
      ) : (
        <>
          <InfoRow label="Monthly Net Income" value={formatCurrency(customer.financial.monthlyNetIncome)} mono />
          <InfoRow label="Other Monthly Income" value={formatCurrency(customer.financial.otherMonthlyIncome)} mono />
          <InfoRow label="Existing Monthly Obligations" value={formatCurrency(customer.financial.existingMonthlyObligations)} mono />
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
// don't already have a home in the other tabs: bank account details,
// nominee (Individual) / beneficial owners (Organisation), organisation
// registration details, occupation & income (Individual), and the
// signature/location verification captured during onboarding.
function AccountTab({ customer }: { customer: Customer }) {
  const isOrg = customer.type === 'Organisation'
  const acc = customer.accountDetails
  const loc = customer.locationVerification

  return (
    <div className="max-w-3xl space-y-4">
      <div className="rounded p-4" style={{ background: '#0d1017', border: '1px solid #1a2333' }}>
        <div className="text-[9px] font-mono uppercase tracking-wider mb-3" style={{ color: '#3a5060' }}>Bank Account Details</div>
        <InfoRow label="Branch Name" value={acc?.branchName ?? '—'} />
        <InfoRow label="Branch ID" value={acc?.branchId ?? '—'} mono />
        <InfoRow label="IFSC Code" value={acc?.ifscCode ?? '—'} mono />
        <InfoRow label="Account Type" value={acc?.accountType ?? '—'} />
        <InfoRow label="Holding Type" value={acc?.holdingType ?? '—'} />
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
          <InfoRow label="Operation Type" value={acc ? acc.holdingType : '—'} />
          <InfoRow label="Constitution" value={customer.organisation?.constitution ?? '—'} />
          <InfoRow label="MCA Registration No." value={customer.organisation?.mcaRegistrationNo ?? '—'} mono />
          <InfoRow label="Industry Type" value={customer.organisation?.industryType ?? '—'} />
          <InfoRow label="Annual Turnover" value={customer.organisation?.annualTurnover != null ? formatCurrency(customer.organisation.annualTurnover) : '—'} mono />
          <InfoRow label="GSTIN" value={customer.organisation?.gstin ?? '—'} mono />
          <div className="mt-3 pt-3" style={{ borderTop: '1px solid #1a2030' }}>
            <div className="text-[9px] font-mono uppercase tracking-wider mb-2" style={{ color: '#3a5060' }}>Beneficial Owner(s)</div>
            {customer.organisation?.beneficialOwners?.length ? (
              customer.organisation.beneficialOwners.map((b, i) => (
                <div key={i} className="flex justify-between text-[10px] py-1">
                  <span style={{ color: '#698199' }}>{b.name}{b.panOrId ? ` (${b.panOrId})` : ''}</span>
                  <span className="font-mono" style={{ color: '#c8d8e8' }}>{b.sharePercentage != null ? `${b.sharePercentage}%` : '—'}</span>
                </div>
              ))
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