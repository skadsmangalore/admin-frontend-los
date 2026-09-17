const MODULES_UAT = [
  { name: 'Foundation & Authentication', phase: 'P1', total: 24, passed: 24, failed: 0, skipped: 0, status: 'Signed Off' },
  { name: 'Customer Onboarding', phase: 'P2', total: 31, passed: 29, failed: 1, skipped: 1, status: 'In Progress' },
  { name: 'KYC & Document Management', phase: 'P2', total: 18, passed: 17, failed: 0, skipped: 1, status: 'In Progress' },
  { name: 'Loan Product Configuration', phase: 'P3', total: 14, passed: 14, failed: 0, skipped: 0, status: 'Signed Off' },
  { name: 'Eligibility & EMI Calculation', phase: 'P3', total: 12, passed: 12, failed: 0, skipped: 0, status: 'Signed Off' },
  { name: 'Loan Application Processing', phase: 'P4', total: 28, passed: 24, failed: 2, skipped: 2, status: 'In Progress' },
  { name: 'Credit Appraisal Workflow', phase: 'P4', total: 22, passed: 18, failed: 2, skipped: 2, status: 'Defect Open' },
  { name: 'Multi-Level Approval', phase: 'P4', total: 19, passed: 16, failed: 1, skipped: 2, status: 'In Progress' },
  { name: 'Sanction Letter Generation', phase: 'P5', total: 10, passed: 0, failed: 0, skipped: 10, status: 'Pending' },
  { name: 'Loan Disbursement', phase: 'P5', total: 16, passed: 0, failed: 0, skipped: 16, status: 'Pending' },
  { name: 'Dashboards & MIS Reports', phase: 'P6', total: 21, passed: 19, failed: 0, skipped: 2, status: 'In Progress' },
  { name: 'User & Role Management', phase: 'P6', total: 17, passed: 17, failed: 0, skipped: 0, status: 'Signed Off' },
  { name: 'Audit Trail', phase: 'P6', total: 9, passed: 9, failed: 0, skipped: 0, status: 'Signed Off' },
  { name: 'CBS API Integration', phase: 'P7', total: 22, passed: 18, failed: 2, skipped: 2, status: 'Defect Open' },
]

const STATUS_COLOR: Record<string, string> = {
  'Signed Off': '#22c55e',
  'In Progress': '#5ba3ff',
  'Defect Open': '#f0455f',
  Pending: '#6a8298',
}

const OPEN_DEFECTS = [
  { id: 'BUG-041', module: 'Credit Appraisal', severity: 'High', title: 'DSCR calculation incorrect when co-applicant income is included', status: 'Open', assignee: 'Pradeep Nair' },
  { id: 'BUG-038', module: 'Loan Application', severity: 'Medium', title: 'Application status not updated in real-time after L2 approval', status: 'In Fix', assignee: 'Ravi Shankar' },
  { id: 'BUG-035', module: 'CBS Integration', severity: 'High', title: 'Idempotency key not passed on disbursement retry — double posting risk', status: 'Open', assignee: 'Amit Desai' },
  { id: 'BUG-029', module: 'CBS Integration', severity: 'Medium', title: 'GL date mismatch when CBS timezone differs from LMS', status: 'In Fix', assignee: 'Meena Iyer' },
  { id: 'BUG-022', module: 'Customer Onboarding', severity: 'Low', title: 'PAN deduplication doesn\'t flag soft matches (similar names)', status: 'Open', assignee: 'Unassigned' },
]

const SEVERITY_COLOR: Record<string, string> = {
  High: '#f0455f',
  Medium: '#f5a623',
  Low: '#6a8298',
}

export default function UAT() {
  const totalTests = MODULES_UAT.reduce((s, m) => s + m.total, 0)
  const totalPassed = MODULES_UAT.reduce((s, m) => s + m.passed, 0)
  const totalFailed = MODULES_UAT.reduce((s, m) => s + m.failed, 0)
  const signedOff = MODULES_UAT.filter(m => m.status === 'Signed Off').length

  return (
    <div className="p-6 space-y-5">
      {/* KPIs */}
      <div className="grid grid-cols-5 gap-3">
        {[
          { label: 'Total Test Cases', value: String(totalTests), color: '#c8d8e8' },
          { label: 'Passed', value: String(totalPassed), color: '#22c55e' },
          { label: 'Failed', value: String(totalFailed), color: '#f0455f' },
          { label: 'Modules Signed Off', value: `${signedOff}/${MODULES_UAT.length}`, color: '#22c55e' },
          { label: 'Open Defects', value: String(OPEN_DEFECTS.filter(d => d.status === 'Open').length), color: '#f0455f' },
        ].map(k => (
          <div key={k.label} className="p-4 rounded-lg" style={{ background: '#0e1520', border: '1px solid #1a2030' }}>
            <div className="text-[9px] font-mono uppercase tracking-wider" style={{ color: '#3a5060' }}>{k.label}</div>
            <div className="text-2xl font-bold mt-1" style={{ color: k.color, fontFamily: 'var(--font-display)' }}>{k.value}</div>
          </div>
        ))}
      </div>

      {/* Overall progress */}
      <div className="rounded-lg p-4" style={{ background: '#0e1520', border: '1px solid #1a2030' }}>
        <div className="flex justify-between mb-2">
          <span className="text-[10px] font-mono" style={{ color: '#3a5060' }}>Overall UAT Progress</span>
          <span className="text-[10px] font-mono font-bold" style={{ color: '#22c55e' }}>
            {Math.round((totalPassed / totalTests) * 100)}% pass rate
          </span>
        </div>
        <div className="h-3 rounded-full overflow-hidden flex" style={{ background: '#1a2030' }}>
          <div className="h-full" style={{ width: `${(totalPassed / totalTests) * 100}%`, background: '#22c55e' }} />
          <div className="h-full" style={{ width: `${(totalFailed / totalTests) * 100}%`, background: '#f0455f' }} />
        </div>
        <div className="flex gap-4 mt-2">
          {[
            { label: 'Passed', pct: totalPassed, color: '#22c55e' },
            { label: 'Failed', pct: totalFailed, color: '#f0455f' },
            { label: 'Pending', pct: totalTests - totalPassed - totalFailed, color: '#6a8298' },
          ].map(s => (
            <span key={s.label} className="flex items-center gap-1 text-[9px] font-mono" style={{ color: '#6a8298' }}>
              <span className="w-2 h-2 rounded-full" style={{ background: s.color }} />
              {s.label}: {s.pct}
            </span>
          ))}
        </div>
      </div>

      {/* Module breakdown */}
      <div className="rounded-lg overflow-hidden" style={{ border: '1px solid #1a2030' }}>
        <div className="px-4 py-3" style={{ background: '#0a0f1a', borderBottom: '1px solid #1a2030' }}>
          <div className="text-[9px] font-mono uppercase tracking-wider" style={{ color: '#3a5060' }}>Module UAT Status</div>
        </div>
        <div style={{ background: '#0e1520' }}>
          <table className="w-full text-[11px]">
            <thead>
              <tr style={{ borderBottom: '1px solid #1a2030' }}>
                {['Module', 'Phase', 'Total', 'Passed', 'Failed', 'Skipped', 'Pass Rate', 'Status'].map(h => (
                  <th key={h} className="text-left px-4 py-2 text-[9px] font-mono uppercase tracking-wider" style={{ color: '#3a5060' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {MODULES_UAT.map((m, i) => {
                const passRate = Math.round((m.passed / m.total) * 100)
                return (
                  <tr key={m.name} style={{ borderBottom: i < MODULES_UAT.length - 1 ? '1px solid #0a0f1a' : 'none' }}>
                    <td className="px-4 py-2.5" style={{ color: '#c8d8e8' }}>{m.name}</td>
                    <td className="px-4 py-2.5 font-mono" style={{ color: '#5ba3ff' }}>{m.phase}</td>
                    <td className="px-4 py-2.5 font-mono" style={{ color: '#c8d8e8' }}>{m.total}</td>
                    <td className="px-4 py-2.5 font-mono" style={{ color: '#22c55e' }}>{m.passed}</td>
                    <td className="px-4 py-2.5 font-mono" style={{ color: m.failed > 0 ? '#f0455f' : '#3a5060' }}>{m.failed}</td>
                    <td className="px-4 py-2.5 font-mono" style={{ color: '#6a8298' }}>{m.skipped}</td>
                    <td className="px-4 py-2.5">
                      <div className="flex items-center gap-2">
                        <div className="w-12 h-1 rounded-full" style={{ background: '#1a2030' }}>
                          <div className="h-full rounded-full" style={{ width: `${passRate}%`, background: passRate === 100 ? '#22c55e' : passRate > 70 ? '#5ba3ff' : '#f0455f' }} />
                        </div>
                        <span className="text-[9px] font-mono" style={{ color: '#6a8298' }}>{m.passed > 0 ? passRate + '%' : '—'}</span>
                      </div>
                    </td>
                    <td className="px-4 py-2.5">
                      <span
                        className="text-[9px] font-mono px-1.5 py-0.5 rounded"
                        style={{ color: STATUS_COLOR[m.status], background: STATUS_COLOR[m.status] + '18', border: `1px solid ${STATUS_COLOR[m.status]}30` }}
                      >
                        {m.status}
                      </span>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Open Defects */}
      <div className="rounded-lg overflow-hidden" style={{ border: '1px solid #f0455f20' }}>
        <div className="px-4 py-3" style={{ background: '#0a0f1a', borderBottom: '1px solid #1a2030' }}>
          <div className="text-[9px] font-mono uppercase tracking-wider" style={{ color: '#f0455f' }}>Open Defects</div>
        </div>
        <div className="p-4 space-y-2" style={{ background: '#0e1520' }}>
          {OPEN_DEFECTS.map(d => (
            <div key={d.id} className="flex items-start justify-between p-3 rounded" style={{ background: '#0a0f1a', border: '1px solid #1a2030' }}>
              <div className="flex items-start gap-3">
                <span className="text-[10px] font-mono font-bold mt-0.5" style={{ color: '#5ba3ff' }}>{d.id}</span>
                <div>
                  <div className="text-[10px]" style={{ color: '#c8d8e8' }}>{d.title}</div>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-[9px] font-mono px-1 py-0.5 rounded" style={{ color: SEVERITY_COLOR[d.severity], background: SEVERITY_COLOR[d.severity] + '18' }}>{d.severity}</span>
                    <span className="text-[9px] font-mono" style={{ color: '#3a5060' }}>{d.module}</span>
                    <span className="text-[9px] font-mono" style={{ color: '#3a5060' }}>→ {d.assignee}</span>
                  </div>
                </div>
              </div>
              <span
                className="text-[9px] font-mono px-1.5 py-0.5 rounded shrink-0"
                style={{ color: d.status === 'Open' ? '#f0455f' : '#f5a623', background: d.status === 'Open' ? '#f0455f18' : '#f5a62318' }}
              >
                {d.status}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
