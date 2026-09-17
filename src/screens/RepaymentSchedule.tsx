import { useState } from 'react'
import { Download, TrendingDown, Calendar } from 'lucide-react'

const LOANS = [
  { id: 'LA-2024-001', borrower: 'Rajesh Kumar', type: 'Home Loan', principal: 4500000, rate: 8.75, tenure: 240, disbursedOn: '2024-06-01' },
  { id: 'LA-2024-003', borrower: 'Suresh Patel', type: 'Business Loan', principal: 12000000, rate: 11.5, tenure: 84, disbursedOn: '2024-06-15' },
  { id: 'LA-2024-004', borrower: 'Meena Reddy', type: 'Auto Loan', principal: 800000, rate: 10.5, tenure: 60, disbursedOn: '2024-07-01' },
]

interface EMIRow {
  no: number
  date: string
  emi: number
  principal: number
  interest: number
  balance: number
  status: 'Paid' | 'Due' | 'Upcoming'
}

function generateSchedule(principal: number, rate: number, tenure: number, startDate: string): EMIRow[] {
  const r = rate / 12 / 100
  const emi = r === 0 ? principal / tenure : Math.round(principal * r * Math.pow(1 + r, tenure) / (Math.pow(1 + r, tenure) - 1))
  let balance = principal
  const rows: EMIRow[] = []
  const start = new Date(startDate)

  for (let i = 1; i <= Math.min(tenure, 240); i++) {
    const interest = Math.round(balance * r)
    const principalPart = Math.min(emi - interest, balance)
    balance = Math.max(0, balance - principalPart)

    const date = new Date(start)
    date.setMonth(date.getMonth() + i)
    const dateStr = date.toISOString().slice(0, 10)
    const now = new Date()

    let status: EMIRow['status'] = 'Upcoming'
    if (date < now) status = 'Paid'
    else if (date.getMonth() === now.getMonth() && date.getFullYear() === now.getFullYear()) status = 'Due'

    rows.push({ no: i, date: dateStr, emi, principal: principalPart, interest, balance, status })
  }
  return rows
}

const STATUS_COLOR: Record<string, string> = { Paid: '#22c55e', Due: '#f5a623', Upcoming: '#6a8298' }

export default function RepaymentSchedule() {
  const [selectedId, setSelectedId] = useState(LOANS[0].id)
  const [showAll, setShowAll] = useState(false)

  const loan = LOANS.find(l => l.id === selectedId)!
  const schedule = generateSchedule(loan.principal, loan.rate, loan.tenure, loan.disbursedOn)

  const totalInterest = schedule.reduce((s, r) => s + r.interest, 0)
  const totalPayable = schedule.reduce((s, r) => s + r.emi, 0)
  const paidRows = schedule.filter(r => r.status === 'Paid')
  const totalPaid = paidRows.reduce((s, r) => s + r.emi, 0)

  const visible = showAll ? schedule : schedule.slice(0, 24)
  const fmt = (n: number) => '₹' + Math.round(n).toLocaleString('en-IN')

  return (
    <div className="flex h-full" style={{ minHeight: 0 }}>
      {/* Loan selector */}
      <div style={{ width: 260, borderRight: '1px solid #1a2030', background: '#0a0f1a', overflowY: 'auto' }}>
        <div className="px-4 py-3" style={{ borderBottom: '1px solid #1a2030' }}>
          <span className="text-[11px] font-semibold" style={{ color: '#c8d8e8' }}>Active Loans</span>
        </div>
        {LOANS.map(l => (
          <div
            key={l.id}
            className="px-4 py-3 cursor-pointer"
            style={{ borderBottom: '1px solid #0e1520', background: selectedId === l.id ? '#1a2a3a' : 'transparent' }}
            onClick={() => { setSelectedId(l.id); setShowAll(false) }}
          >
            <div className="text-[10px] font-mono font-bold mb-0.5" style={{ color: '#5ba3ff' }}>{l.id}</div>
            <div className="text-[10px]" style={{ color: '#c8d8e8' }}>{l.borrower}</div>
            <div className="text-[9px] font-mono" style={{ color: '#3a5060' }}>{l.type} · {l.tenure}M · {l.rate}%</div>
          </div>
        ))}
      </div>

      {/* Schedule */}
      <div className="flex-1 flex flex-col" style={{ minHeight: 0 }}>
        {/* Summary cards */}
        <div className="px-6 py-4 flex gap-4 flex-wrap" style={{ borderBottom: '1px solid #1a2030' }}>
          {[
            { label: 'Principal', value: fmt(loan.principal), icon: '🏦' },
            { label: 'Total Interest', value: fmt(totalInterest), icon: '💰' },
            { label: 'Total Payable', value: fmt(totalPayable), icon: '📊' },
            { label: 'Amount Paid', value: fmt(totalPaid), icon: '✅' },
            { label: 'EMIs Paid', value: `${paidRows.length} / ${loan.tenure}`, icon: '📅' },
            { label: 'Outstanding', value: fmt(schedule.find(r => r.status !== 'Paid')?.balance ?? 0), icon: '⏳' },
          ].map(m => (
            <div key={m.label} className="rounded-lg px-4 py-2.5 min-w-[120px]" style={{ background: '#0e1520', border: '1px solid #1a2030' }}>
              <div className="text-[9px] font-mono uppercase" style={{ color: '#3a5060' }}>{m.label}</div>
              <div className="text-[12px] font-mono font-bold mt-0.5" style={{ color: '#c8d8e8' }}>{m.value}</div>
            </div>
          ))}
          <button className="ml-auto flex items-center gap-1.5 px-3 py-1.5 text-[10px] font-mono rounded self-center" style={{ background: '#0e1520', border: '1px solid #1a2030', color: '#c8d8e8' }}>
            <Download size={11} /> Export Schedule
          </button>
        </div>

        {/* Principal vs Interest bar */}
        <div className="px-6 py-3 flex items-center gap-3" style={{ borderBottom: '1px solid #1a2030' }}>
          <span className="text-[9px] font-mono" style={{ color: '#3a5060' }}>Principal vs Interest</span>
          <div className="flex-1 h-2 rounded-full overflow-hidden" style={{ background: '#1a2030' }}>
            <div className="h-full flex">
              <div style={{ width: `${Math.round(loan.principal / totalPayable * 100)}%`, background: '#1c9be8' }} />
              <div style={{ flex: 1, background: '#f0455f' }} />
            </div>
          </div>
          <span className="text-[9px] font-mono" style={{ color: '#1c9be8' }}>Principal {Math.round(loan.principal / totalPayable * 100)}%</span>
          <span className="text-[9px] font-mono" style={{ color: '#f0455f' }}>Interest {Math.round(totalInterest / totalPayable * 100)}%</span>
        </div>

        {/* Table */}
        <div className="flex-1 overflow-y-auto">
          <table className="w-full text-[11px]">
            <thead className="sticky top-0" style={{ background: '#0a0f1a' }}>
              <tr style={{ borderBottom: '1px solid #1a2030' }}>
                {['#', 'Due Date', 'EMI', 'Principal', 'Interest', 'Balance', 'Status'].map(h => (
                  <th key={h} className="text-left px-4 py-2 text-[9px] font-mono uppercase tracking-wider" style={{ color: '#3a5060' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {visible.map(row => (
                <tr key={row.no} style={{ borderBottom: '1px solid #0e1520', background: row.status === 'Due' ? '#f5a62308' : 'transparent' }}>
                  <td className="px-4 py-2.5 font-mono" style={{ color: '#3a5060' }}>{row.no}</td>
                  <td className="px-4 py-2.5 font-mono" style={{ color: '#6a8298' }}>
                    <div className="flex items-center gap-1">
                      <Calendar size={10} />
                      {row.date}
                    </div>
                  </td>
                  <td className="px-4 py-2.5 font-mono font-bold" style={{ color: '#c8d8e8' }}>{fmt(row.emi)}</td>
                  <td className="px-4 py-2.5 font-mono" style={{ color: '#1c9be8' }}>{fmt(row.principal)}</td>
                  <td className="px-4 py-2.5 font-mono" style={{ color: '#f0455f' }}>{fmt(row.interest)}</td>
                  <td className="px-4 py-2.5 font-mono" style={{ color: '#6a8298' }}>{fmt(row.balance)}</td>
                  <td className="px-4 py-2.5">
                    <span className="text-[9px] font-mono px-1.5 py-0.5 rounded" style={{ color: STATUS_COLOR[row.status], background: STATUS_COLOR[row.status] + '18' }}>
                      {row.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {!showAll && schedule.length > 24 && (
            <div className="flex justify-center py-4">
              <button onClick={() => setShowAll(true)} className="px-4 py-1.5 text-[10px] font-mono rounded" style={{ background: '#0e1520', border: '1px solid #1a2030', color: '#5ba3ff' }}>
                Show all {schedule.length} installments
              </button>
            </div>
          )}
        </div>

        <div className="px-6 py-2 flex items-center gap-2" style={{ borderTop: '1px solid #1a2030' }}>
          <TrendingDown size={12} style={{ color: '#22c55e' }} />
          <span className="text-[10px] font-mono" style={{ color: '#3a5060' }}>
            Showing {visible.length} of {schedule.length} installments · Loan matures on {schedule[schedule.length - 1]?.date}
          </span>
        </div>
      </div>
    </div>
  )
}
