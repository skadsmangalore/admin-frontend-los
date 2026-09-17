import { useState } from 'react'
import { LOAN_APPLICATIONS, formatINR } from '../data'

const disbApps = LOAN_APPLICATIONS.filter(a => ['Sanctioned', 'Disbursed'].includes(a.status))

function AmortTable({ principal, rate, tenure }: { principal: number; rate: number; tenure: number }) {
  const r = rate / 100 / 12
  const emi = Math.round((principal * r * Math.pow(1 + r, tenure)) / (Math.pow(1 + r, tenure) - 1))
  let balance = principal
  const rows = []
  for (let i = 1; i <= Math.min(6, tenure); i++) {
    const interest = Math.round(balance * r)
    const principalPart = emi - interest
    balance -= principalPart
    rows.push({ month: i, emi, interest, principal: principalPart, balance: Math.max(0, balance) })
  }
  return (
    <table className="w-full text-[10px]">
      <thead>
        <tr style={{ borderBottom: '1px solid #1a2030' }}>
          {['Month', 'EMI', 'Principal', 'Interest', 'Balance'].map(h => (
            <th key={h} className="text-right px-3 py-2 first:text-left text-[9px] font-mono uppercase tracking-wider" style={{ color: '#3a5060' }}>{h}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r.month} style={{ borderBottom: '1px solid #0a0f1a' }}>
            <td className="px-3 py-2 font-mono" style={{ color: '#6a8298' }}>Month {r.month}</td>
            <td className="px-3 py-2 text-right font-mono" style={{ color: '#c8d8e8' }}>₹{r.emi.toLocaleString('en-IN')}</td>
            <td className="px-3 py-2 text-right font-mono" style={{ color: '#5ba3ff' }}>₹{r.principal.toLocaleString('en-IN')}</td>
            <td className="px-3 py-2 text-right font-mono" style={{ color: '#f5a623' }}>₹{r.interest.toLocaleString('en-IN')}</td>
            <td className="px-3 py-2 text-right font-mono" style={{ color: '#6a8298' }}>₹{r.balance.toLocaleString('en-IN')}</td>
          </tr>
        ))}
        <tr>
          <td colSpan={5} className="px-3 py-2 text-[9px] font-mono text-center" style={{ color: '#3a5060' }}>
            ... {tenure - 6} more rows in full schedule
          </td>
        </tr>
      </tbody>
    </table>
  )
}

export default function Disbursement() {
  const [selected, setSelected] = useState(disbApps[0])
  const [disbType, setDisbType] = useState<'full' | 'tranche'>('full')
  const [disbAmount, setDisbAmount] = useState(selected?.amount ?? 0)

  return (
    <div className="flex h-full" style={{ minHeight: 0 }}>
      {/* Queue */}
      <div style={{ width: 260, borderRight: '1px solid #1a2030', background: '#0a0f1a', overflowY: 'auto' }}>
        <div className="px-4 py-3" style={{ borderBottom: '1px solid #1a2030' }}>
          <div className="text-[9px] font-mono uppercase tracking-wider" style={{ color: '#3a5060' }}>Disbursement Queue</div>
          <div className="text-[11px] font-medium mt-0.5" style={{ color: '#c8d8e8' }}>{disbApps.length} applications</div>
        </div>
        {disbApps.map((a) => (
          <button
            key={a.id}
            onClick={() => { setSelected(a); setDisbAmount(a.amount) }}
            className="w-full text-left px-4 py-3 transition-all"
            style={{
              background: selected?.id === a.id ? '#1a2a3a' : 'transparent',
              borderBottom: '1px solid #0e1520',
              borderLeft: selected?.id === a.id ? '2px solid #00c9a7' : '2px solid transparent',
            }}
          >
            <div className="text-[10px] font-mono" style={{ color: '#5ba3ff' }}>{a.applicationNo.slice(-5)}</div>
            <div className="text-[11px] font-medium mt-0.5" style={{ color: '#c8d8e8' }}>{a.customerName}</div>
            <div className="flex items-center justify-between mt-1">
              <span className="font-mono text-[11px] font-bold" style={{ color: '#00c9a7' }}>{formatINR(a.amount)}</span>
              <span className="text-[8px] font-mono px-1 py-0.5 rounded" style={{
                color: a.status === 'Disbursed' ? '#22c55e' : '#f5a623',
                background: a.status === 'Disbursed' ? '#22c55e18' : '#f5a62318',
              }}>
                {a.status}
              </span>
            </div>
          </button>
        ))}
      </div>

      {/* Detail */}
      {selected && (
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          <div className="flex items-start justify-between">
            <div>
              <div className="text-[11px] font-mono" style={{ color: '#5ba3ff' }}>{selected.applicationNo}</div>
              <h2 className="text-sm font-semibold mt-0.5" style={{ color: '#c8d8e8', fontFamily: 'var(--font-display)' }}>
                Disbursement — {selected.customerName}
              </h2>
            </div>
            {selected.status === 'Sanctioned' && (
              <button
                className="px-4 py-2 text-[10px] font-mono font-bold rounded"
                style={{ background: '#00c9a7', color: '#000' }}
              >
                Disburse Loan ▶
              </button>
            )}
          </div>

          {/* Pre-disbursement checklist */}
          <div className="rounded-lg p-4" style={{ background: '#0e1520', border: '1px solid #1a2030' }}>
            <div className="text-[9px] font-mono uppercase tracking-wider mb-3" style={{ color: '#3a5060' }}>Pre-disbursement Checklist</div>
            <div className="grid grid-cols-2 gap-2">
              {[
                { item: 'Sanction letter acknowledged by borrower', done: true },
                { item: 'Equitable mortgage created & registered', done: selected.status === 'Disbursed' },
                { item: 'Insurance policy assigned to bank', done: selected.status === 'Disbursed' },
                { item: 'Processing fee realised', done: true },
                { item: 'Post-dated cheques collected', done: selected.status === 'Disbursed' },
                { item: 'Loan agreement signed', done: true },
                { item: 'Disbursement approval from credit head', done: true },
                { item: 'CBS loan account created', done: selected.status === 'Disbursed' },
              ].map((c, i) => (
                <div key={i} className="flex items-center gap-2">
                  <div
                    className="w-4 h-4 rounded flex items-center justify-center text-[8px] font-mono shrink-0"
                    style={{ background: c.done ? '#22c55e22' : '#1a2030', color: '#22c55e', border: `1px solid ${c.done ? '#22c55e44' : '#1a2030'}` }}
                  >
                    {c.done ? '✓' : ''}
                  </div>
                  <span className="text-[10px]" style={{ color: c.done ? '#c8d8e8' : '#3a5060' }}>{c.item}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Disbursement mode */}
          {selected.status === 'Sanctioned' && (
            <div className="rounded-lg p-4" style={{ background: '#0e1520', border: '1px solid #1a2030' }}>
              <div className="text-[9px] font-mono uppercase tracking-wider mb-3" style={{ color: '#3a5060' }}>Disbursement Configuration</div>
              <div className="flex gap-2 mb-4">
                {(['full', 'tranche'] as const).map((t) => (
                  <button
                    key={t}
                    onClick={() => setDisbType(t)}
                    className="px-3 py-1.5 text-[10px] font-mono rounded capitalize"
                    style={{
                      background: disbType === t ? '#00c9a722' : '#0a0f1a',
                      color: disbType === t ? '#00c9a7' : '#6a8298',
                      border: `1px solid ${disbType === t ? '#00c9a744' : '#1a2030'}`,
                    }}
                  >
                    {t === 'full' ? 'Full Disbursement' : 'Tranche-wise'}
                  </button>
                ))}
              </div>

              {disbType === 'full' ? (
                <div className="grid grid-cols-2 gap-3">
                  {[
                    { label: 'Disbursement Amount', value: formatINR(selected.amount), color: '#00c9a7' },
                    { label: 'Mode', value: 'NEFT Transfer', color: '#c8d8e8' },
                    { label: 'Beneficiary Name', value: selected.customerName, color: '#c8d8e8' },
                    { label: 'Beneficiary Account', value: 'XXXXXX4521', color: '#c8d8e8' },
                    { label: 'IFSC Code', value: 'HDFC0001234', color: '#c8d8e8' },
                    { label: 'Value Date', value: '2026-07-28', color: '#c8d8e8' },
                  ].map((f) => (
                    <div key={f.label}>
                      <div className="text-[8px] font-mono uppercase" style={{ color: '#3a5060' }}>{f.label}</div>
                      <div className="text-[11px] font-mono font-bold mt-0.5" style={{ color: f.color }}>{f.value}</div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="space-y-2">
                  {[
                    { tranche: 1, amount: Math.round(selected.amount * 0.4), date: '2026-07-28', status: 'Pending' },
                    { tranche: 2, amount: Math.round(selected.amount * 0.35), date: '2026-09-15', status: 'Pending' },
                    { tranche: 3, amount: Math.round(selected.amount * 0.25), date: '2026-11-01', status: 'Pending' },
                  ].map((t) => (
                    <div key={t.tranche} className="flex items-center gap-3 p-3 rounded" style={{ background: '#0a0f1a', border: '1px solid #1a2030' }}>
                      <span className="text-[10px] font-mono font-bold" style={{ color: '#00c9a7' }}>T{t.tranche}</span>
                      <div className="flex-1">
                        <div className="text-[11px] font-mono" style={{ color: '#c8d8e8' }}>{formatINR(t.amount)}</div>
                        <div className="text-[9px] font-mono" style={{ color: '#3a5060' }}>Value date: {t.date}</div>
                      </div>
                      <span className="text-[9px] font-mono px-1.5 py-0.5 rounded" style={{ background: '#f5a62318', color: '#f5a623' }}>{t.status}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Amortisation schedule */}
          <div className="rounded-lg overflow-hidden" style={{ border: '1px solid #1a2030' }}>
            <div className="px-4 py-3" style={{ background: '#0a0f1a', borderBottom: '1px solid #1a2030' }}>
              <div className="text-[9px] font-mono uppercase tracking-wider" style={{ color: '#3a5060' }}>
                Amortisation Schedule (first 6 of {selected.tenure} months)
              </div>
            </div>
            <div style={{ background: '#0e1520' }}>
              <AmortTable principal={selected.amount} rate={8.65} tenure={selected.tenure} />
            </div>
          </div>

          {/* CBS posting */}
          {selected.status === 'Disbursed' && (
            <div className="rounded-lg p-4" style={{ background: '#0e1520', border: '1px solid #22c55e30' }}>
              <div className="text-[9px] font-mono uppercase tracking-wider mb-3" style={{ color: '#22c55e' }}>CBS Accounting Entries</div>
              {[
                { dr: 'Loan Account (A/c: LA9823451)', cr: '', amount: formatINR(selected.amount), note: 'Loan Disbursement DR' },
                { dr: '', cr: 'Customer Savings A/c (XXXXXX4521)', amount: formatINR(selected.amount), note: 'Loan Disbursement CR' },
                { dr: 'Customer A/c (Processing Fee)', cr: '', amount: '₹22,500', note: 'Processing Fee DR' },
                { dr: '', cr: 'Fee Income A/c', amount: '₹22,500', note: 'Processing Fee Income CR' },
              ].map((e, i) => (
                <div key={i} className="flex items-center gap-3 py-1.5 text-[10px] font-mono" style={{ borderBottom: '1px solid #0a0f1a' }}>
                  <span style={{ color: '#3a5060', width: 32 }}>{i % 2 === 0 ? 'DR' : 'CR'}</span>
                  <span className="flex-1" style={{ color: '#c8d8e8' }}>{e.dr || e.cr}</span>
                  <span style={{ color: '#22c55e' }}>{e.amount}</span>
                  <span style={{ color: '#3a5060' }}>{e.note}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
