import { useState, useMemo, useEffect } from 'react'
import { Search, Inbox, AlertTriangle } from 'lucide-react'
import type { CustomerActiveStatus, Customer } from '../../types'
import { KYC_STATUS_COLOR, SOURCE_COLOR, ACTIVE_STATUS_COLOR, ONBOARDING_PENDING_STATUSES } from './customerConstants'
import { Badge, Pagination, DataToolbar, StatusToggleBadge, StatusChangeModal } from './customerUI'
import { customersToCSV, downloadCSV } from './customerIO'
import { advanceOnboardingStatus, fetchCustomers, importCustomersFile, updateCustomer } from './api/customerApi'
import { useAppSelector, useAppDispatch } from '../../store/hooks'
import { customersSet, customersAdded, customerUpdated } from '../../store/customersSlice'

const PAGE_SIZE = 10

interface OnboardingRequestsProps {
  onViewCustomer?: (id: string) => void
}

export default function OnboardingRequests({ onViewCustomer }: OnboardingRequestsProps) {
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

  async function handleRefresh() {
    setRefreshing(true)
    setActionError('')
    try {
      const response = await fetchCustomers({ page: 1, pageSize: 1000 })
      dispatch(customersSet(response.items))
      setPage(1)
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not load onboarding requests.')
    } finally {
      setRefreshing(false)
    }
  }

  useEffect(() => { void handleRefresh() }, [])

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
    return customers.filter((c) => {
      if (!ONBOARDING_PENDING_STATUSES.includes(c.kycStatus)) return false
      if (sourceFilter !== 'All' && c.source !== sourceFilter) return false
      if (search) {
        const q = search.toLowerCase()
        const matches = c.id.toLowerCase().includes(q) || c.name.toLowerCase().includes(q) ||
          c.pan.toLowerCase().includes(q) || c.mobile.includes(q) || c.email.toLowerCase().includes(q)
        if (!matches) return false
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
      setActionError(err instanceof Error ? err.message : 'Could not update KYC status.')
    }
  }

  async function changeCustomerStatus(id: string, newStatus: CustomerActiveStatus, reason: string) {
    try {
      const updated = await updateCustomer(id, { status: newStatus, statusReason: reason })
      dispatch(customerUpdated({ id, patch: updated }))
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not update customer status.')
    }
  }
  const sources = ['All', 'Consumer App', 'Web Portal', 'Branch', 'Agent/DSA', 'Employee']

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
        <div className="flex items-center gap-2 px-3 py-1.5 rounded flex-1 min-w-[240px]" style={{ background: '#0e1520', border: '1px solid #1a2030' }}>
          <Search size={13} color="#3a5060" />
          <input
            placeholder="Search by Customer ID, Name, PAN, Mobile or Email"
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1) }}
            className="bg-transparent outline-none text-[11px] font-mono flex-1"
            style={{ color: '#c8d8e8' }}
          />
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
                {['Customer ID', 'Name', 'Source', 'Mobile', 'Email', 'Registered', 'KYC Status', 'Status', ''].map((h) => (
                  <th key={h} className="text-left px-4 py-2 text-[9px] font-mono uppercase tracking-wider whitespace-nowrap" style={{ color: '#3a5060' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {pageItems.map((c) => (
                <tr key={c.id} className="transition-colors duration-150 hover:bg-[#0f141f]" style={{ borderBottom: '1px solid #0e1520' }}>
                  <td className="px-4 py-2.5 font-mono" style={{ color: '#5ba3ff' }}>{c.id}</td>
                  <td className="px-4 py-2.5 font-medium" style={{ color: '#c8d8e8' }}>{c.name}</td>
                  <td className="px-4 py-2.5"><Badge label={c.source} color={SOURCE_COLOR[c.source]} /></td>
                  <td className="px-4 py-2.5 font-mono" style={{ color: '#6a8298' }}>{c.mobile}</td>
                  <td className="px-4 py-2.5 font-mono text-[10px]" style={{ color: '#6a8298' }}>{c.email}</td>
                  <td className="px-4 py-2.5 font-mono text-[10px]" style={{ color: '#3a5060' }}>{c.createdAt}</td>
                  <td className="px-4 py-2.5"><Badge label={c.kycStatus} color={KYC_STATUS_COLOR[c.kycStatus]} /></td>
                  <td className="px-4 py-2.5">
                    <StatusToggleBadge
                      label={c.status}
                      color={ACTIVE_STATUS_COLOR[c.status]}
                      title="Click to change Active / Inactive status"
                      onClick={() => setStatusModalCustomerId(c.id)}
                    />
                  </td>
                  <td className="px-4 py-2.5">
                    <div className="flex gap-1.5">
                      <button
                        onClick={() => onViewCustomer?.(c.id)}
                        className="px-2 py-1 text-[9px] font-mono rounded transition-all duration-150 hover:opacity-80"
                        style={{ background: '#1a2030', color: '#c8d8e8' }}
                        title="View this customer's full profile"
                      >
                        View Profile
                      </button>
                      <button
                        onClick={() => advanceStatus(c.id)}
                        className="px-2 py-1 text-[9px] font-mono rounded transition-all duration-150 hover:opacity-80"
                        style={{ background: '#22c55e18', color: '#22c55e', border: '1px solid #22c55e44' }}
                      >
                        {c.kycStatus === 'Pending' ? 'Mark In Review' : 'Verify'}
                      </button>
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
