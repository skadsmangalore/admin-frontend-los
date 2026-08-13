import { LOAN_APPLICATIONS, formatINR } from '../data'

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul']
const DISBURSED = [12, 18, 24, 31, 28, 42, 58]
const APPLICATIONS = [22, 31, 38, 45, 41, 56, 71]

function SimpleBarChart({ data, color, label }: { data: number[]; color: string; label: string }) {
  const max = Math.max(...data)
  return (
    <div>
      <div className="text-[9px] font-mono uppercase tracking-wider mb-2" style={{ color: '#3a5060' }}>{label}</div>
      <div className="flex items-end gap-2 h-20">
        {data.map((v, i) => (
          <div key={i} className="flex flex-col items-center gap-1 flex-1">
            <div
              className="w-full rounded-t transition-all"
              style={{ height: `${(v / max) * 100}%`, background: color + (i === data.length - 1 ? '' : '66') }}
            />
            <span className="text-[8px] font-mono" style={{ color: '#3a5060' }}>{MONTHS[i]}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

export default function MISReports() {
  const byStatus = Object.entries(
    LOAN_APPLICATIONS.reduce<Record<string, number>>((acc, a) => {
      acc[a.status] = (acc[a.status] ?? 0) + 1
      return acc
    }, {})
  )

  const STATUS_COLOR: Record<string, string> = {
    Draft: '#6a8298', Submitted: '#5ba3ff', 'Under Review': '#f5a623',
    Appraised: '#8b5cf6', Recommended: '#00c9a7', Approved: '#22c55e',
    Rejected: '#f0455f', Sanctioned: '#2d8fff', Disbursed: '#22c55e',
  }

  return (
    <div className="p-6 space-y-5">
      {/* Export bar */}
      <div className="flex items-center justify-between">
        <div className="flex gap-2">
          {['Daily', 'Weekly', 'Monthly', 'YTD'].map((p) => (
            <button
              key={p}
              className="px-3 py-1.5 text-[10px] font-mono rounded"
              style={{ background: p === 'Monthly' ? '#5ba3ff22' : '#0e1520', color: p === 'Monthly' ? '#5ba3ff' : '#6a8298', border: `1px solid ${p === 'Monthly' ? '#5ba3ff44' : '#1a2030'}` }}
            >
              {p}
            </button>
          ))}
        </div>
        <div className="flex gap-2">
          <button className="px-3 py-1.5 text-[10px] font-mono rounded" style={{ background: '#0e1520', color: '#c8d8e8', border: '1px solid #1a2030' }}>
            Export CSV ↓
          </button>
          <button className="px-3 py-1.5 text-[10px] font-mono rounded" style={{ background: '#0e1520', color: '#c8d8e8', border: '1px solid #1a2030' }}>
            Export PDF ↓
          </button>
        </div>
      </div>

      {/* Summary KPIs */}
      <div className="grid grid-cols-4 gap-3">
        {[
          { label: 'Total Sanctioned', value: '₹14.85Cr', sub: 'Jul 2026 MTD', color: '#22c55e' },
          { label: 'Applications Received', value: '71', sub: 'Jul 2026 MTD', color: '#5ba3ff' },
          { label: 'Avg. TAT (Appraisal)', value: '4.2 days', sub: 'vs target 5d', color: '#00c9a7' },
          { label: 'Rejection Rate', value: '12.5%', sub: '9 rejections', color: '#f0455f' },
        ].map((k) => (
          <div key={k.label} className="p-4 rounded-lg" style={{ background: '#0e1520', border: '1px solid #1a2030' }}>
            <div className="text-[9px] font-mono uppercase tracking-wider" style={{ color: '#3a5060' }}>{k.label}</div>
            <div className="text-2xl font-bold mt-1" style={{ color: k.color, fontFamily: 'var(--font-display)' }}>{k.value}</div>
            <div className="text-[10px] font-mono mt-0.5" style={{ color: '#6a8298' }}>{k.sub}</div>
          </div>
        ))}
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-3 gap-4">
        <div className="rounded-lg p-4" style={{ background: '#0e1520', border: '1px solid #1a2030' }}>
          <SimpleBarChart data={DISBURSED} color="#22c55e" label="Disbursements (₹L) — Monthly" />
        </div>
        <div className="rounded-lg p-4" style={{ background: '#0e1520', border: '1px solid #1a2030' }}>
          <SimpleBarChart data={APPLICATIONS} color="#5ba3ff" label="Applications Received — Monthly" />
        </div>
        <div className="rounded-lg p-4" style={{ background: '#0e1520', border: '1px solid #1a2030' }}>
          <div className="text-[9px] font-mono uppercase tracking-wider mb-3" style={{ color: '#3a5060' }}>Portfolio by Status</div>
          {byStatus.map(([status, count]) => (
            <div key={status} className="flex items-center gap-2 mb-1.5">
              <div className="w-2 h-2 rounded-full shrink-0" style={{ background: STATUS_COLOR[status] ?? '#6a8298' }} />
              <span className="text-[10px] flex-1" style={{ color: '#c8d8e8' }}>{status}</span>
              <div className="w-16 h-1 rounded-full" style={{ background: '#1a2030' }}>
                <div className="h-full rounded-full" style={{ width: `${(count / LOAN_APPLICATIONS.length) * 100}%`, background: STATUS_COLOR[status] ?? '#6a8298' }} />
              </div>
              <span className="text-[9px] font-mono w-4 text-right" style={{ color: '#6a8298' }}>{count}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Branch Performance Table */}
      <div className="rounded-lg overflow-hidden" style={{ border: '1px solid #1a2030' }}>
        <div className="px-4 py-3" style={{ background: '#0a0f1a', borderBottom: '1px solid #1a2030' }}>
          <div className="text-[9px] font-mono uppercase tracking-wider" style={{ color: '#3a5060' }}>Branch Performance — July 2026</div>
        </div>
        <div style={{ background: '#0e1520' }}>
          <table className="w-full text-[11px]">
            <thead>
              <tr style={{ borderBottom: '1px solid #1a2030' }}>
                {['Branch', 'Applications', 'Sanctioned', 'Disbursed', 'Rejected', 'Avg TAT', 'Portfolio', 'SLA Compliance'].map(h => (
                  <th key={h} className="text-left px-4 py-2 text-[9px] font-mono uppercase tracking-wider" style={{ color: '#3a5060' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {[
                { branch: 'Mumbai Main', apps: 18, sanctioned: 14, disbursed: 12, rejected: 2, tat: '3.8d', portfolio: '₹42.5Cr', sla: 94 },
                { branch: 'Ahmedabad CG Road', apps: 12, sanctioned: 10, disbursed: 8, rejected: 1, tat: '4.2d', portfolio: '₹28.3Cr', sla: 91 },
                { branch: 'Chennai Anna Nagar', apps: 15, sanctioned: 11, disbursed: 9, rejected: 3, tat: '4.8d', portfolio: '₹38.7Cr', sla: 87 },
                { branch: 'Delhi Connaught Place', apps: 14, sanctioned: 9, disbursed: 7, rejected: 2, tat: '5.1d', portfolio: '₹22.1Cr', sla: 82 },
                { branch: 'Bangalore Koramangala', apps: 8, sanctioned: 6, disbursed: 5, rejected: 1, tat: '3.5d', portfolio: '₹18.4Cr', sla: 96 },
                { branch: 'Kochi Ernakulam', apps: 4, sanctioned: 2, disbursed: 2, rejected: 0, tat: '4.0d', portfolio: '₹8.2Cr', sla: 100 },
              ].map((r, i) => (
                <tr key={r.branch} style={{ borderBottom: i < 5 ? '1px solid #0a0f1a' : 'none' }}>
                  <td className="px-4 py-2.5" style={{ color: '#c8d8e8' }}>{r.branch}</td>
                  <td className="px-4 py-2.5 font-mono" style={{ color: '#5ba3ff' }}>{r.apps}</td>
                  <td className="px-4 py-2.5 font-mono" style={{ color: '#22c55e' }}>{r.sanctioned}</td>
                  <td className="px-4 py-2.5 font-mono" style={{ color: '#00c9a7' }}>{r.disbursed}</td>
                  <td className="px-4 py-2.5 font-mono" style={{ color: r.rejected > 2 ? '#f0455f' : '#6a8298' }}>{r.rejected}</td>
                  <td className="px-4 py-2.5 font-mono" style={{ color: parseFloat(r.tat) < 5 ? '#22c55e' : '#f0455f' }}>{r.tat}</td>
                  <td className="px-4 py-2.5 font-mono" style={{ color: '#c8d8e8' }}>{r.portfolio}</td>
                  <td className="px-4 py-2.5">
                    <div className="flex items-center gap-2">
                      <div className="w-16 h-1.5 rounded-full" style={{ background: '#1a2030' }}>
                        <div className="h-full rounded-full" style={{ width: `${r.sla}%`, background: r.sla >= 90 ? '#22c55e' : r.sla >= 80 ? '#f5a623' : '#f0455f' }} />
                      </div>
                      <span className="text-[9px] font-mono" style={{ color: r.sla >= 90 ? '#22c55e' : '#f5a623' }}>{r.sla}%</span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Rejection analysis */}
      <div className="grid grid-cols-2 gap-4">
        <div className="rounded-lg p-4" style={{ background: '#0e1520', border: '1px solid #1a2030' }}>
          <div className="text-[9px] font-mono uppercase tracking-wider mb-3" style={{ color: '#3a5060' }}>Rejection Reasons — Jul 2026</div>
          {[
            { reason: 'Low CIBIL score (< 650)', count: 4, pct: 44 },
            { reason: 'High FOIR (> 50%)', count: 2, pct: 22 },
            { reason: 'Incomplete KYC', count: 2, pct: 22 },
            { reason: 'Insufficient income', count: 1, pct: 11 },
          ].map((r) => (
            <div key={r.reason} className="mb-2">
              <div className="flex justify-between mb-0.5">
                <span className="text-[10px]" style={{ color: '#c8d8e8' }}>{r.reason}</span>
                <span className="text-[10px] font-mono" style={{ color: '#f0455f' }}>{r.count} ({r.pct}%)</span>
              </div>
              <div className="h-1 rounded-full" style={{ background: '#1a2030' }}>
                <div className="h-full rounded-full" style={{ width: `${r.pct}%`, background: '#f0455f' }} />
              </div>
            </div>
          ))}
        </div>

        <div className="rounded-lg p-4" style={{ background: '#0e1520', border: '1px solid #1a2030' }}>
          <div className="text-[9px] font-mono uppercase tracking-wider mb-3" style={{ color: '#3a5060' }}>Portfolio Ageing</div>
          {[
            { bucket: '0–30 days', amount: '₹18.2Cr', pct: 31, color: '#22c55e' },
            { bucket: '31–60 days', amount: '₹24.5Cr', pct: 41, color: '#5ba3ff' },
            { bucket: '61–90 days', amount: '₹12.1Cr', pct: 20, color: '#f5a623' },
            { bucket: '90+ days (NPA risk)', amount: '₹4.6Cr', pct: 8, color: '#f0455f' },
          ].map((b) => (
            <div key={b.bucket} className="mb-2">
              <div className="flex justify-between mb-0.5">
                <span className="text-[10px]" style={{ color: '#c8d8e8' }}>{b.bucket}</span>
                <span className="text-[10px] font-mono" style={{ color: b.color }}>{b.amount} ({b.pct}%)</span>
              </div>
              <div className="h-1 rounded-full" style={{ background: '#1a2030' }}>
                <div className="h-full rounded-full" style={{ width: `${b.pct}%`, background: b.color }} />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
