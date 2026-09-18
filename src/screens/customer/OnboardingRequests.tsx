import { useState, useMemo, useEffect } from 'react'
import { Search, Inbox, AlertTriangle } from 'lucide-react'
import { CUSTOMERS } from '../../data'
import type { KYCStatus, CustomerActiveStatus, Customer } from './customer.types'
import { KYC_STATUS_COLOR, SOURCE_COLOR, ACTIVE_STATUS_COLOR, ONBOARDING_PENDING_STATUSES, applyDormancyAutoInactivation } from './customerConstants'
import { Badge, Pagination, DataToolbar, StatusToggleBadge, StatusChangeModal } from './customerUI'
import { customersToCSV, downloadCSV } from './customerIO'
import { advanceOnboardingStatus, fetchCustomers, importCustomersFile, ApiUnavailableError } from './api/customerApi'
import { useAppSelector, useAppDispatch } from '../../store/hooks'
import { customersSet, customersAdded, customerUpdated, customerActivityAdded } from '../../store/customersSlice'

const PAGE_SIZE = 10

interface OnboardingRequestsProps {
  onViewCustomer?: (id: string) => void
  onNavigateToKyc?: (customerId: string) => void
}

export default function OnboardingRequests({ onViewCustomer, onNavigateToKyc }: OnboardingRequestsProps) {
  const dispatch = useAppDispatch()
  // The Redux store is populated only by the Customer API; no demo customers
  // are seeded in this module.
  const customers = useAppSelector((s) => s.customers.items)
  const [search, setSearch] = useState('')
  const [sourceFilter, setSourceFilter] = useState('All')
  const [page, setPage] = useState(1)
  const [refreshing, setRefreshing] = useState(false)
  const [actionError, setActionError] = useState('')
  // Row whose Active/Inactive status badge was clicked, if any.
  const [statusModalCustomerId, setStatusModalCustomerId] = useState<string | null>(null)

  // Sweep once on mount too, so a customer who crosses the 12-month
  // dormancy threshold while the app is open (not just at first load)
  // still gets caught the next time this screen is visited. Also load the
  // authoritative list from the server as soon as this screen opens, instead
  // of waiting for the user to click Refresh.
  useEffect(() => {
    const { items: swept, changedIds } = applyDormancyAutoInactivation(CUSTOMERS)
    if (changedIds.length > 0) {
      swept.forEach((c, i) => { CUSTOMERS[i] = c })
      dispatch(customersSet([...swept]))
    }
    void handleRefresh()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  async function handleRefresh() {
    setRefreshing(true)
    setActionError('')
    try {
      const response = await fetchCustomers({
        page: 1,
        pageSize: 1000,
        search: search || undefined,
        source: sourceFilter as 'All' | 'Branch' | 'Consumer App',
      })
      dispatch(customersSet(response.items))
      setPage(1)
      return
    } catch (err) {
      if (!(err instanceof ApiUnavailableError)) {
        setActionError(err instanceof Error ? err.message : 'Could not refresh onboarding requests.')
        return
      }

    // No backend configured: retain the local dormancy sweep and data source.
    // Re-sweep for newly-dormant (12+ months inactive) customers on every
    // refresh too, not just at app startup, and keep data.ts's CUSTOMERS in
    // sync since KYC.tsx and other modules read that array directly.
    const { items: swept, changedIds } = applyDormancyAutoInactivation(CUSTOMERS)
    if (changedIds.length > 0) {
      swept.forEach((c, i) => { CUSTOMERS[i] = c })
    }
    dispatch(customersSet([...swept]))
    setPage(1)
    } finally {
      setRefreshing(false)
    }
  }

  function handleExport() {
    const rows = pending
    const csv = customersToCSV(rows)
    downloadCSV(`onboarding-requests-${new Date().toISOString().slice(0, 10)}.csv`, csv)
  }

  async function handleImportFile(file: File) {
    const response = await importCustomersFile(file)
    if (response.importedCount > 0) dispatch(customersAdded(response.imported))
    return { importedCount: response.importedCount, skipped: response.skipped }
  }
  const pending = useMemo(() => {
  const q = search.trim().toLowerCase()

  return customers.filter((c: Customer) => {
    if (!ONBOARDING_PENDING_STATUSES.includes(c.kycStatus)) {
      return false
    }

    if (sourceFilter !== 'All' && c.source !== sourceFilter) {
      return false
    }

    if (q) {
      const searchableValues = [
        c.name,
        c.aadhaar,
        c.pan,
        c.membershipNumber,
        c.memberId,
        c.id,
        c.mobile,
        c.email,
      ]

      const matches = searchableValues.some(
        (value) => value?.toString().toLowerCase().includes(q)
      )

      if (!matches) {
        return false
      }
    }

    return true
  })
}, [customers, search, sourceFilter])
  const totalPages = Math.max(1, Math.ceil(pending.length / PAGE_SIZE))
  const pageSafe = Math.min(page, totalPages)
  const pageItems = pending.slice((pageSafe - 1) * PAGE_SIZE, pageSafe * PAGE_SIZE)

  async function advanceStatus(id: string) {
    setActionError('')
    try {
      const updated = await advanceOnboardingStatus(id)
      dispatch(customerUpdated({ id, patch: updated }))
    } catch (err) {
      if (!(err instanceof ApiUnavailableError)) {
        setActionError(err instanceof Error ? err.message : 'Could not update KYC status.')
        return
      }
      // No backend yet — advance locally exactly as before.
      const current = customers.find((c: Customer) => c.id === id)
      if (!current) return
      const next: KYCStatus = current.kycStatus === 'Pending' ? 'In Review' : 'Verified'
      const patch = {
        kycStatus: next,
        kycDetails: { ...current.kycDetails, verificationDate: next === 'Verified' ? new Date().toISOString().slice(0, 10) : current.kycDetails.verificationDate },
        activity: [...current.activity, { id: `AC-${id}-${current.activity.length + 1}`, date: new Date().toISOString().slice(0, 10), description: `KYC status moved to ${next}`, actor: 'CURRENT_USER' }],
      }
      dispatch(customerUpdated({ id, patch }))
      // keep the shared data.ts array in sync since other screens (Customer Details, KYC) read from it directly
      const idx = CUSTOMERS.findIndex((c) => c.id === id)
      if (idx !== -1) CUSTOMERS[idx] = { ...CUSTOMERS[idx], ...patch }
    }
  }

  /**
   * Changes a customer's Active/Inactive status directly from the list
   * (used by the clickable Status badge). Mirrors the update pattern used
   * elsewhere in Customer Management: optimistic Redux update + keep the
   * shared data.ts CUSTOMERS array in sync for modules that read it directly.
   */
  function changeCustomerStatus(id: string, newStatus: CustomerActiveStatus, reason: string) {
    const patch = {
      status: newStatus,
      statusReason: reason,
      statusChangedDate: new Date().toISOString().slice(0, 10),
      statusChangedBy: 'CURRENT_USER',
    }
    dispatch(customerUpdated({ id, patch }))
    const entry = {
      id: `AC-${id}-${Date.now()}`,
      date: new Date().toISOString().slice(0, 10),
      description: `Customer status changed to ${newStatus}${reason ? ` — ${reason}` : ''}`,
      actor: 'CURRENT_USER',
    }
    dispatch(customerActivityAdded({ id, entry }))
    const idx = CUSTOMERS.findIndex((c) => c.id === id)
    if (idx !== -1) CUSTOMERS[idx] = { ...CUSTOMERS[idx], ...patch, activity: [...CUSTOMERS[idx].activity, entry] }
  }

  const sources = ['All', 'Branch', 'Consumer App']

  return (
    <div className="flex flex-col h-full">
      <div className="px-6 py-4" style={{ borderBottom: '1px solid #1a2030' }}>
        <h2 className="text-sm font-semibold" style={{ color: '#c8d8e8' }}>Onboarding Requests</h2>
        <p className="text-[10px] font-mono mt-0.5" style={{ color: '#698199' }}>
          Customers awaiting KYC completion before full activation — {pending.length} pending
        </p>
      </div>

      {actionError && (
        <div className="mx-6 mt-3 px-3 py-2 rounded text-[10px] font-mono flex items-center gap-2" style={{ background: '#f0455f18', color: '#f0455f', border: '1px solid #f0455f44' }}>
          <AlertTriangle size={12} /> {actionError}
        </div>
      )}

      <div className="px-6 py-3 flex items-center gap-3 flex-wrap" style={{ borderBottom: '1px solid #1a2030' }}>
       <div
  className="flex items-center gap-2 px-3 py-1.5 rounded flex-1 min-w-[240px]"
  style={{
    background: '#0e1520',
    border: '1px solid #1a2030',
  }}
>
  <Search size={13} color="#3a5060" />

  <input
    type="text"
    placeholder="Search by Customer ID, Name, Member ID, PAN, Aadhaar, Mobile, Email..."
    value={search}
    onChange={(e) => {
      setSearch(e.target.value)
      setPage(1)
    }}
    className="bg-transparent outline-none text-[11px] font-mono flex-1"
    style={{ color: '#c8d8e8' }}
  />

  {search && (
    <button
      type="button"
      onClick={() => {
        setSearch('')
        setPage(1)
      }}
      className="text-[10px] font-mono hover:opacity-80"
      style={{ color: '#5f7185' }}
      title="Clear search"
    >
      ✕
    </button>
  )}
</div>
       
        <select
          value={sourceFilter}
          onChange={(e) => { setSourceFilter(e.target.value); setPage(1) }}
          className="px-3 py-1.5 text-[10px] font-mono rounded"
          style={{ background: '#0e1520', color: '#8c9bab', border: '1px solid #1a2030' }}
        >
          {sources.map((s) => <option key={s}>{s}</option>)}
        </select>
        <DataToolbar onRefresh={handleRefresh} onExport={handleExport} onImportFile={handleImportFile} refreshing={refreshing} />
      </div>

      <div className="flex-1 overflow-y-auto">
        {pending.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full py-16">
            <Inbox size={32} color="#3a5060" className="mb-3" />
            <p className="text-[11px] font-mono" style={{ color: '#3a5060' }}>
              {search || sourceFilter !== 'All' ? 'No requests match your filters.' : 'No onboarding requests pending — all caught up.'}
            </p>
          </div>
        ) : (
          <table className="w-full text-[11px]">
            <thead className="sticky top-0" style={{ background: '#0a0f1a' }}>
              <tr style={{ borderBottom: '1px solid #1a2030' }}>
                {['Customer ID', 'Name', 'Member ID', 'Membership No.', 'Branch', 'Aadhaar', 'Source', 'Mobile', 'Email', 'Registered', 'KYC Status', 'Status', ''].map((h) => (
                  <th key={h} className="text-left px-4 py-2 text-[9px] font-mono uppercase tracking-wider whitespace-nowrap" style={{ color: '#3a5060' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {pageItems.map((c: Customer) => (
                <tr key={c.id} className="transition-colors duration-150 hover:bg-[#0f141f]" style={{ borderBottom: '1px solid #0e1520' }}>
                  <td className="px-4 py-2.5 font-mono" style={{ color: '#5ba3ff' }}>{c.id}</td>
                  <td className="px-4 py-2.5 font-medium" style={{ color: '#c8d8e8' }}>{c.name}</td>
                  <td className="px-4 py-2.5 font-mono" style={{ color: '#6a8298' }}>{c.memberId ?? '—'}</td>
                  <td className="px-4 py-2.5 font-mono" style={{ color: '#6a8298' }}>{c.membershipNumber ?? '—'}</td>
                  <td className="px-4 py-2.5" style={{ color: '#6a8298' }}>{c.registeredBranch ?? '—'}</td>
                  <td className="px-4 py-2.5 font-mono" style={{ color: '#6a8298' }}>{c.aadhaar || '—'}</td>
                  <td className="px-4 py-2.5"><Badge label={c.source} color={SOURCE_COLOR[c.source as import('../../types').CustomerSource]} /></td>
                  <td className="px-4 py-2.5 font-mono" style={{ color: '#6a8298' }}>{c.mobile}</td>
                  <td className="px-4 py-2.5 font-mono text-[10px]" style={{ color: '#6a8298' }}>{c.email}</td>
                  <td className="px-4 py-2.5 font-mono text-[10px]" style={{ color: '#3a5060' }}>{c.createdAt}</td>
                  <td className="px-4 py-2.5"><Badge label={c.kycStatus} color={KYC_STATUS_COLOR[c.kycStatus as KYCStatus]} /></td>
                  <td className="px-4 py-2.5">
                    <StatusToggleBadge
                      label={c.status}
                      color={ACTIVE_STATUS_COLOR[c.status as CustomerActiveStatus]}
                      title="Click to change Active / Inactive status"
                      onClick={() => setStatusModalCustomerId(c.id)}
                    />
                  </td>
                  <td className="px-4 py-2.5">
                    <div className="flex gap-1.5 items-center">
                      <button
                        onClick={() => onViewCustomer?.(c.id)}
                        className="px-2 py-1 text-[9px] font-mono rounded transition-all duration-150 hover:opacity-80"
                        style={{ background: '#1a2030', color: '#c8d8e8' }}
                        title="View this customer's full profile"
                      >
                        View Profile
                      </button>

                      {/* Mark In Review — only when Pending */}
                      {c.kycStatus === 'Pending' && (
                        <button
                          onClick={() => advanceStatus(c.id)}
                          className="px-2 py-1 text-[9px] font-mono rounded transition-all duration-150 hover:opacity-80"
                          style={{ background: '#f5a62318', color: '#f5a623', border: '1px solid #f5a62344' }}
                        >
                          Mark In Review
                        </button>
                      )}

                      {/* Verify — shown for In Review (disabled) and Rejected (enabled → go to KYC module) */}
                      {(c.kycStatus === 'In Review' || c.kycStatus === 'Rejected') && (
                        <button
                          onClick={() => c.kycStatus === 'Rejected' ? onNavigateToKyc?.(c.id) : undefined}
                          disabled={c.kycStatus === 'In Review'}
                          className="px-2 py-1 text-[9px] font-mono rounded transition-all duration-150"
                          style={{
                            background: c.kycStatus === 'Rejected' ? '#22c55e18' : '#1a2030',
                            color: c.kycStatus === 'Rejected' ? '#22c55e' : '#3a5060',
                            border: c.kycStatus === 'Rejected' ? '1px solid #22c55e44' : '1px solid #1a2030',
                            cursor: c.kycStatus === 'Rejected' ? 'pointer' : 'not-allowed',
                          }}
                          title={
                            c.kycStatus === 'In Review'
                              ? 'KYC is in review — verification is enabled only after rejection for re-submission'
                              : 'Verify this customer in the KYC & eKYC module'
                          }
                        >
                          Verify
                        </button>
                      )}

                      {/* Already verified — no action */}
                      {c.kycStatus === 'Verified' && (
                        <span className="px-2 py-1 text-[9px] font-mono rounded" style={{ background: '#22c55e18', color: '#22c55e', border: '1px solid #22c55e44' }}>
                          ✓ Verified
                        </span>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {pending.length > PAGE_SIZE && (
        <Pagination page={pageSafe} pageSize={PAGE_SIZE} total={pending.length} onPageChange={setPage} />
      )}

      {statusModalCustomerId && (() => {
        const target = customers.find((c: Customer) => c.id === statusModalCustomerId)
        if (!target) return null
        return (
          <StatusChangeModal
            customer={target}
            onClose={() => setStatusModalCustomerId(null)}
            onConfirm={(newStatus, reason) => {
              changeCustomerStatus(target.id, newStatus, reason)
              setStatusModalCustomerId(null)
            }}
          />
        )
      })()}
    </div>
  )
}