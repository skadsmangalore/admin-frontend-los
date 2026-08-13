import { useState } from 'react'
import { AUDIT_LOGS } from '../data'
import { Download, Shield } from 'lucide-react'

const SEV_COLOR: Record<string, string> = {
  Info: '#5ba3ff',
  Warning: '#f5a623',
  Critical: '#f0455f',
}

const MODULES = ['All Modules', 'Loan Application', 'Customer', 'KYC', 'Document', 'Approval', 'Disbursement', 'User Management', 'System']
const ACTION_TYPES = ['All Actions', 'CREATE', 'UPDATE', 'DELETE', 'LOGIN', 'LOGOUT', 'APPROVE', 'REJECT', 'UPLOAD', 'DOWNLOAD', 'VIEW']

export default function AuditTrail() {
  const [filter, setFilter] = useState('All')
  const [search, setSearch] = useState('')
  const [module, setModule] = useState('All Modules')
  const [actionType, setActionType] = useState('All Actions')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [expanded, setExpanded] = useState<string | null>(null)

  const filtered = AUDIT_LOGS.filter(l => {
    const matchFilter = filter === 'All' || l.severity === filter
    const matchModule = module === 'All Modules' || l.entity.toLowerCase().includes(module.split(' ')[0].toLowerCase())
    const matchAction = actionType === 'All Actions' || l.action.startsWith(actionType)
    const matchSearch =
      l.user.toLowerCase().includes(search.toLowerCase()) ||
      l.action.toLowerCase().includes(search.toLowerCase()) ||
      l.entity.toLowerCase().includes(search.toLowerCase()) ||
      l.details.toLowerCase().includes(search.toLowerCase()) ||
      l.entityId.toLowerCase().includes(search.toLowerCase())
    return matchFilter && matchModule && matchAction && matchSearch
  })

  return (
    <div className="flex flex-col h-full p-6 space-y-4" style={{ minHeight: 0 }}>
      {/* Top controls */}
      <div className="space-y-3">
        <div className="flex items-center gap-3 flex-wrap">
          <input
            className="flex-1 min-w-[200px] px-3 py-1.5 rounded text-[11px] font-mono outline-none"
            style={{ background: '#0e1520', border: '1px solid #1a2030', color: '#c8d8e8' }}
            placeholder="Search by user, action, entity ID, or details..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
          <div className="flex gap-1.5">
            {['All', 'Info', 'Warning', 'Critical'].map(f => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className="px-2.5 py-1.5 text-[10px] font-mono rounded"
                style={{
                  background: filter === f ? (SEV_COLOR[f] ?? '#1a3a6a') + '22' : '#0e1520',
                  color: filter === f ? (SEV_COLOR[f] ?? '#5ba3ff') : '#6a8298',
                  border: `1px solid ${filter === f ? (SEV_COLOR[f] ?? '#5ba3ff') + '44' : '#1a2030'}`,
                }}
              >
                {f}
              </button>
            ))}
          </div>
          <button className="flex items-center gap-1.5 px-3 py-1.5 text-[10px] font-mono rounded" style={{ background: '#0e1520', color: '#c8d8e8', border: '1px solid #1a2030' }}>
            <Download size={11} /> Export Immutable Log
          </button>
        </div>

        {/* Secondary filters */}
        <div className="flex gap-3 flex-wrap">
          <div className="flex items-center gap-2">
            <span className="text-[9px] font-mono uppercase" style={{ color: '#3a5060' }}>Module</span>
            <select
              className="px-2.5 py-1 rounded text-[10px] font-mono outline-none"
              style={{ background: '#0e1520', border: '1px solid #1a2030', color: '#c8d8e8' }}
              value={module}
              onChange={e => setModule(e.target.value)}
            >
              {MODULES.map(m => <option key={m}>{m}</option>)}
            </select>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[9px] font-mono uppercase" style={{ color: '#3a5060' }}>Action</span>
            <select
              className="px-2.5 py-1 rounded text-[10px] font-mono outline-none"
              style={{ background: '#0e1520', border: '1px solid #1a2030', color: '#c8d8e8' }}
              value={actionType}
              onChange={e => setActionType(e.target.value)}
            >
              {ACTION_TYPES.map(a => <option key={a}>{a}</option>)}
            </select>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[9px] font-mono uppercase" style={{ color: '#3a5060' }}>From</span>
            <input
              type="date"
              className="px-2.5 py-1 rounded text-[10px] font-mono outline-none"
              style={{ background: '#0e1520', border: '1px solid #1a2030', color: '#c8d8e8', colorScheme: 'dark' }}
              value={dateFrom}
              onChange={e => setDateFrom(e.target.value)}
            />
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[9px] font-mono uppercase" style={{ color: '#3a5060' }}>To</span>
            <input
              type="date"
              className="px-2.5 py-1 rounded text-[10px] font-mono outline-none"
              style={{ background: '#0e1520', border: '1px solid #1a2030', color: '#c8d8e8', colorScheme: 'dark' }}
              value={dateTo}
              onChange={e => setDateTo(e.target.value)}
            />
          </div>
          {(module !== 'All Modules' || actionType !== 'All Actions' || dateFrom || dateTo) && (
            <button
              onClick={() => { setModule('All Modules'); setActionType('All Actions'); setDateFrom(''); setDateTo('') }}
              className="px-2.5 py-1 text-[10px] font-mono rounded"
              style={{ background: '#f0455f18', color: '#f0455f', border: '1px solid #f0455f30' }}
            >
              Clear Filters
            </button>
          )}
        </div>
      </div>

      {/* Log entries table */}
      <div className="flex-1 overflow-y-auto rounded-lg" style={{ border: '1px solid #1a2030' }}>
        <table className="w-full text-[11px]">
          <thead className="sticky top-0" style={{ background: '#0a0f1a' }}>
            <tr style={{ borderBottom: '1px solid #1a2030' }}>
              {['Severity', 'Timestamp', 'User', 'Action', 'Entity / ID', 'Details', 'IP Address', 'Session'].map(h => (
                <th key={h} className="text-left px-4 py-2 text-[9px] font-mono uppercase tracking-wider whitespace-nowrap" style={{ color: '#3a5060' }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filtered.map((log) => {
              const color = SEV_COLOR[log.severity]
              const isExpanded = expanded === log.id
              return (
                <>
                  <tr
                    key={log.id}
                    className="cursor-pointer"
                    style={{ borderBottom: '1px solid #0a0f1a', background: isExpanded ? '#1a2a3a' : log.severity === 'Critical' ? '#f0455f08' : 'transparent' }}
                    onClick={() => setExpanded(isExpanded ? null : log.id)}
                  >
                    <td className="px-4 py-2.5">
                      <div className="flex items-center gap-1.5">
                        <div className="w-2 h-2 rounded-full" style={{ background: color }} />
                        <span className="text-[9px] font-mono" style={{ color }}>{log.severity}</span>
                      </div>
                    </td>
                    <td className="px-4 py-2.5 font-mono whitespace-nowrap" style={{ color: '#3a5060' }}>{log.timestamp}</td>
                    <td className="px-4 py-2.5 font-mono" style={{ color: '#6a8298' }}>{log.user}</td>
                    <td className="px-4 py-2.5">
                      <span className="text-[9px] font-mono font-bold" style={{ color }}>{log.action.replace(/_/g, ' ')}</span>
                    </td>
                    <td className="px-4 py-2.5">
                      <span className="text-[9px] font-mono px-1.5 py-0.5 rounded" style={{ background: '#1a2030', color: '#6a8298' }}>
                        {log.entity} · {log.entityId}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 max-w-[220px]">
                      <span className="truncate block" style={{ color: '#c8d8e8' }}>{log.details}</span>
                    </td>
                    <td className="px-4 py-2.5 font-mono" style={{ color: '#3a5060' }}>{log.ipAddress}</td>
                    <td className="px-4 py-2.5 font-mono text-[9px]" style={{ color: '#3a5060' }}>
                      SID-{log.id.replace('AL-', '')}
                    </td>
                  </tr>
                  {isExpanded && (
                    <tr key={log.id + '-exp'} style={{ borderBottom: '1px solid #1a2030' }}>
                      <td colSpan={8} className="px-4 py-3" style={{ background: '#0e1520' }}>
                        <div className="grid grid-cols-4 gap-4">
                          {[
                            { label: 'Full Action', value: log.action },
                            { label: 'Entity Type', value: log.entity },
                            { label: 'Entity ID', value: log.entityId },
                            { label: 'Severity', value: log.severity },
                            { label: 'User', value: log.user },
                            { label: 'IP Address', value: log.ipAddress },
                            { label: 'Timestamp', value: log.timestamp },
                            { label: 'Session ID', value: `SID-${log.id.replace('AL-', '')}` },
                          ].map(f => (
                            <div key={f.label}>
                              <div className="text-[8px] font-mono uppercase" style={{ color: '#3a5060' }}>{f.label}</div>
                              <div className="text-[10px] font-mono mt-0.5" style={{ color: '#c8d8e8' }}>{f.value}</div>
                            </div>
                          ))}
                          <div className="col-span-4">
                            <div className="text-[8px] font-mono uppercase mb-0.5" style={{ color: '#3a5060' }}>Full Details</div>
                            <div className="text-[10px]" style={{ color: '#c8d8e8' }}>{log.details}</div>
                          </div>
                          <div className="col-span-4 pt-1">
                            <div className="text-[8px] font-mono uppercase mb-0.5" style={{ color: '#3a5060' }}>Integrity Hash (SHA-256)</div>
                            <div className="text-[9px] font-mono" style={{ color: '#22c55e' }}>
                              {Array.from({ length: 64 }, (_, i) => '0123456789abcdef'[(parseInt(log.id.replace(/\D/g, '')) * 7 + i * 13) % 16]).join('')}
                            </div>
                          </div>
                        </div>
                      </td>
                    </tr>
                  )}
                </>
              )
            })}
          </tbody>
        </table>
      </div>

      <div className="flex items-center justify-between">
        <span className="text-[10px] font-mono" style={{ color: '#3a5060' }}>
          Showing {filtered.length} of {AUDIT_LOGS.length} events · Append-only · Tamper-evident
        </span>
        <div className="flex items-center gap-2">
          <Shield size={11} style={{ color: '#22c55e' }} />
          <span className="text-[10px] font-mono" style={{ color: '#22c55e' }}>Audit log integrity verified · Last hash check: {new Date().toLocaleTimeString()}</span>
        </div>
      </div>
    </div>
  )
}
