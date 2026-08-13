const CBS_APIS = [
  { name: 'Customer Sync', endpoint: 'POST /cbs/v2/customers/sync', status: 'Healthy', latency: '142ms', lastCall: '2 min ago', calls: 1247, errors: 0 },
  { name: 'Loan Account Creation', endpoint: 'POST /cbs/v2/loans/create', status: 'Healthy', latency: '318ms', lastCall: '45 min ago', calls: 89, errors: 0 },
  { name: 'Disbursement Posting', endpoint: 'POST /cbs/v2/disbursements', status: 'Degraded', latency: '1240ms', lastCall: '3 min ago', calls: 67, errors: 2 },
  { name: 'Repayment Fetch', endpoint: 'GET /cbs/v2/repayments/{loanId}', status: 'Healthy', latency: '89ms', lastCall: '10 min ago', calls: 3421, errors: 0 },
  { name: 'GL Postings', endpoint: 'POST /cbs/v2/gl/entries', status: 'Healthy', latency: '201ms', lastCall: '1 hr ago', calls: 445, errors: 1 },
  { name: 'Balance Enquiry', endpoint: 'GET /cbs/v2/accounts/{acno}/balance', status: 'Healthy', latency: '45ms', lastCall: '5 min ago', calls: 8934, errors: 0 },
]

const STATUS_COLOR: Record<string, string> = {
  Healthy: '#22c55e',
  Degraded: '#f5a623',
  Down: '#f0455f',
}

const REPOST_QUEUE = [
  { txnId: 'CBS-TXN-4521', type: 'Disbursement Posting', amount: '₹45,00,000', error: 'Connection timeout after 30s', retries: 2, lastAttempt: '2026-07-27 13:45' },
  { txnId: 'CBS-TXN-4498', type: 'GL Posting', amount: '₹22,500', error: 'Duplicate reference check failed', retries: 1, lastAttempt: '2026-07-27 10:20' },
]

export default function CBSIntegration() {
  return (
    <div className="p-6 space-y-5">
      {/* Status header */}
      <div className="grid grid-cols-4 gap-3">
        {[
          { label: 'CBS Connection', value: 'ONLINE', color: '#22c55e' },
          { label: 'Sandbox Status', value: 'READY', color: '#22c55e' },
          { label: 'Avg Latency', value: '342ms', color: '#f5a623' },
          { label: 'Queue Backlog', value: '2 items', color: '#f0455f' },
        ].map(k => (
          <div key={k.label} className="p-4 rounded-lg" style={{ background: '#0e1520', border: `1px solid ${k.color}30` }}>
            <div className="text-[9px] font-mono uppercase tracking-wider" style={{ color: '#3a5060' }}>{k.label}</div>
            <div className="text-xl font-bold mt-1" style={{ color: k.color, fontFamily: 'var(--font-display)' }}>{k.value}</div>
          </div>
        ))}
      </div>

      {/* API Health */}
      <div className="rounded-lg overflow-hidden" style={{ border: '1px solid #1a2030' }}>
        <div className="px-4 py-3" style={{ background: '#0a0f1a', borderBottom: '1px solid #1a2030' }}>
          <div className="text-[9px] font-mono uppercase tracking-wider" style={{ color: '#3a5060' }}>CBS API Health Monitor</div>
        </div>
        <div style={{ background: '#0e1520' }}>
          <table className="w-full text-[11px]">
            <thead>
              <tr style={{ borderBottom: '1px solid #1a2030' }}>
                {['API', 'Endpoint', 'Status', 'P50 Latency', 'Total Calls', 'Errors', 'Last Called'].map(h => (
                  <th key={h} className="text-left px-4 py-2 text-[9px] font-mono uppercase" style={{ color: '#3a5060' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {CBS_APIS.map((api, i) => {
                const color = STATUS_COLOR[api.status]
                return (
                  <tr key={api.name} style={{ borderBottom: i < CBS_APIS.length - 1 ? '1px solid #0a0f1a' : 'none' }}>
                    <td className="px-4 py-2.5 font-medium" style={{ color: '#c8d8e8' }}>{api.name}</td>
                    <td className="px-4 py-2.5 font-mono text-[9px]" style={{ color: '#3a5060' }}>{api.endpoint}</td>
                    <td className="px-4 py-2.5">
                      <span className="text-[9px] font-mono px-1.5 py-0.5 rounded flex items-center gap-1 w-fit" style={{ color, background: color + '18', border: `1px solid ${color}30` }}>
                        <span className="w-1.5 h-1.5 rounded-full" style={{ background: color }} />
                        {api.status}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 font-mono" style={{ color: parseFloat(api.latency) > 500 ? '#f5a623' : '#22c55e' }}>{api.latency}</td>
                    <td className="px-4 py-2.5 font-mono" style={{ color: '#c8d8e8' }}>{api.calls.toLocaleString('en-IN')}</td>
                    <td className="px-4 py-2.5 font-mono" style={{ color: api.errors > 0 ? '#f0455f' : '#22c55e' }}>{api.errors}</td>
                    <td className="px-4 py-2.5 font-mono text-[10px]" style={{ color: '#3a5060' }}>{api.lastCall}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Manual Re-post Queue */}
      <div className="rounded-lg overflow-hidden" style={{ border: '1px solid #f0455f30' }}>
        <div className="px-4 py-3 flex items-center justify-between" style={{ background: '#0a0f1a', borderBottom: '1px solid #1a2030' }}>
          <div className="text-[9px] font-mono uppercase tracking-wider" style={{ color: '#f0455f' }}>Manual Re-post Queue ({REPOST_QUEUE.length})</div>
          <button className="px-3 py-1 text-[9px] font-mono rounded" style={{ background: '#f0455f22', color: '#f0455f', border: '1px solid #f0455f44' }}>
            Retry All ↺
          </button>
        </div>
        <div className="p-4 space-y-3" style={{ background: '#0e1520' }}>
          {REPOST_QUEUE.map(q => (
            <div key={q.txnId} className="flex items-start justify-between p-3 rounded" style={{ background: '#0a0f1a', border: '1px solid #f0455f20' }}>
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-[10px] font-mono font-bold" style={{ color: '#f0455f' }}>{q.txnId}</span>
                  <span className="text-[9px] font-mono px-1.5 py-0.5 rounded" style={{ background: '#1a2030', color: '#6a8298' }}>{q.type}</span>
                </div>
                <div className="text-[10px]" style={{ color: '#c8d8e8' }}>Amount: {q.amount}</div>
                <div className="text-[10px] mt-0.5" style={{ color: '#f0455f' }}>Error: {q.error}</div>
                <div className="text-[9px] font-mono mt-0.5" style={{ color: '#3a5060' }}>
                  {q.retries} retries · Last attempt: {q.lastAttempt}
                </div>
              </div>
              <div className="flex gap-2">
                <button className="px-3 py-1.5 text-[9px] font-mono rounded" style={{ background: '#5ba3ff22', color: '#5ba3ff', border: '1px solid #5ba3ff44' }}>
                  Retry
                </button>
                <button className="px-3 py-1.5 text-[9px] font-mono rounded" style={{ background: '#1a2030', color: '#6a8298' }}>
                  Discard
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Reconciliation */}
      <div className="rounded-lg p-4" style={{ background: '#0e1520', border: '1px solid #1a2030' }}>
        <div className="text-[9px] font-mono uppercase tracking-wider mb-3" style={{ color: '#3a5060' }}>Reconciliation Status — Jul 27, 2026</div>
        <div className="grid grid-cols-4 gap-4">
          {[
            { label: 'LMS Records', value: '89 loans', color: '#5ba3ff' },
            { label: 'CBS Records', value: '87 loans', color: '#5ba3ff' },
            { label: 'Matched', value: '87 (97.8%)', color: '#22c55e' },
            { label: 'Unmatched', value: '2 (pending repost)', color: '#f0455f' },
          ].map(s => (
            <div key={s.label} className="p-3 rounded" style={{ background: '#0a0f1a', border: '1px solid #1a2030' }}>
              <div className="text-[8px] font-mono uppercase" style={{ color: '#3a5060' }}>{s.label}</div>
              <div className="text-sm font-bold mt-1" style={{ color: s.color, fontFamily: 'var(--font-display)' }}>{s.value}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
