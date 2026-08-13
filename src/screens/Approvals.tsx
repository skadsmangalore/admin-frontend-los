import { useState } from 'react'
import { LOAN_APPLICATIONS, formatINR } from '../data'

const pendingApprovals = LOAN_APPLICATIONS.filter(a => ['Recommended', 'Approved'].includes(a.status))

const APPROVAL_LEVELS = [
  { level: 'L1', title: 'Loan Officer / Branch', limit: 'Up to ₹25L', done: true, approver: 'Ravi Shankar', time: '2026-07-22 11:30' },
  { level: 'L2', title: 'Senior Credit Manager', limit: '₹25L – ₹5Cr', done: true, approver: 'Amit Desai', time: '2026-07-24 14:15' },
  { level: 'L3', title: 'Branch Manager / RM', limit: '₹5Cr – ₹25Cr', done: false, approver: 'Sunita Rao', time: null },
  { level: 'L4', title: 'Credit Committee', limit: 'Above ₹25Cr', done: false, approver: 'Pending Quorum', time: null },
]

function ApprovalTimeline({ amount }: { amount: number }) {
  const relevantLevels = amount <= 2500000 ? APPROVAL_LEVELS.slice(0, 2) :
    amount <= 50000000 ? APPROVAL_LEVELS.slice(0, 3) : APPROVAL_LEVELS
  return (
    <div className="relative">
      <div
        className="absolute left-5 top-5 bottom-5 w-px"
        style={{ background: '#1a2030' }}
      />
      {relevantLevels.map((lvl, i) => (
        <div key={lvl.level} className="flex gap-4 mb-4 relative">
          <div
            className="w-10 h-10 rounded-full flex items-center justify-center text-[10px] font-mono font-bold shrink-0 relative z-10"
            style={{
              background: lvl.done ? '#22c55e22' : i === relevantLevels.findIndex(l => !l.done) ? '#5ba3ff22' : '#1a2030',
              border: `1px solid ${lvl.done ? '#22c55e44' : i === relevantLevels.findIndex(l => !l.done) ? '#5ba3ff44' : '#1a2030'}`,
              color: lvl.done ? '#22c55e' : i === relevantLevels.findIndex(l => !l.done) ? '#5ba3ff' : '#3a5060',
            }}
          >
            {lvl.done ? '✓' : lvl.level}
          </div>
          <div className="flex-1 pt-1">
            <div className="flex items-start justify-between">
              <div>
                <div className="text-[11px] font-medium" style={{ color: lvl.done ? '#22c55e' : '#c8d8e8' }}>{lvl.title}</div>
                <div className="text-[9px] font-mono mt-0.5" style={{ color: '#3a5060' }}>{lvl.limit}</div>
              </div>
              {lvl.done ? (
                <div className="text-right">
                  <div className="text-[10px] font-medium" style={{ color: '#22c55e' }}>Approved</div>
                  <div className="text-[9px] font-mono" style={{ color: '#3a5060' }}>{lvl.approver}</div>
                  <div className="text-[9px] font-mono" style={{ color: '#3a5060' }}>{lvl.time}</div>
                </div>
              ) : i === relevantLevels.findIndex(l => !l.done) ? (
                <div className="flex gap-2">
                  <button
                    className="px-3 py-1 text-[10px] font-mono rounded"
                    style={{ background: '#f0455f22', color: '#f0455f', border: '1px solid #f0455f44' }}
                  >
                    Reject
                  </button>
                  <button
                    className="px-3 py-1 text-[10px] font-mono rounded font-bold"
                    style={{ background: '#22c55e', color: '#000' }}
                  >
                    Approve ✓
                  </button>
                </div>
              ) : (
                <span className="text-[9px] font-mono" style={{ color: '#3a5060' }}>Pending {lvl.level - 1 >= 0 ? 'L' + (i) : ''} approval</span>
              )}
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}

export default function Approvals() {
  const [selected, setSelected] = useState(pendingApprovals[0])
  const [delegateOpen, setDelegateOpen] = useState(false)

  return (
    <div className="flex h-full" style={{ minHeight: 0 }}>
      {/* Queue */}
      <div style={{ width: 280, borderRight: '1px solid #1a2030', background: '#0a0f1a', overflowY: 'auto' }}>
        <div className="px-4 py-3" style={{ borderBottom: '1px solid #1a2030' }}>
          <div className="text-[9px] font-mono uppercase tracking-wider" style={{ color: '#3a5060' }}>My Approval Queue</div>
          <div className="text-[11px] font-medium mt-0.5" style={{ color: '#c8d8e8' }}>{pendingApprovals.length} applications</div>
        </div>

        {/* SLA indicator */}
        <div className="px-4 py-2" style={{ borderBottom: '1px solid #1a2030', background: '#f0455f0a' }}>
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full" style={{ background: '#f0455f' }} />
            <span className="text-[9px] font-mono" style={{ color: '#f0455f' }}>1 file breaching 24h SLA</span>
          </div>
        </div>

        {pendingApprovals.map((a) => {
          const isOverSla = a.id === 'A002'
          return (
            <button
              key={a.id}
              onClick={() => setSelected(a)}
              className="w-full text-left px-4 py-3 transition-all"
              style={{
                background: selected?.id === a.id ? '#1a2a3a' : 'transparent',
                borderBottom: '1px solid #0e1520',
                borderLeft: selected?.id === a.id ? '2px solid #5ba3ff' : isOverSla ? '2px solid #f0455f' : '2px solid transparent',
              }}
            >
              <div className="flex items-start justify-between">
                <div>
                  <div className="text-[10px] font-mono" style={{ color: '#5ba3ff' }}>{a.applicationNo.slice(-5)}</div>
                  <div className="text-[11px] font-medium mt-0.5" style={{ color: '#c8d8e8' }}>{a.customerName}</div>
                </div>
                {isOverSla && (
                  <span className="text-[8px] font-mono px-1 py-0.5 rounded" style={{ background: '#f0455f22', color: '#f0455f' }}>SLA!</span>
                )}
              </div>
              <div className="flex items-center justify-between mt-1.5">
                <span className="text-[11px] font-mono font-bold" style={{ color: '#c8d8e8' }}>{formatINR(a.amount)}</span>
                <span className="text-[9px] font-mono" style={{ color: '#3a5060' }}>{a.productName.split(' ')[0]}</span>
              </div>
              <div className="mt-1 h-1 rounded-full" style={{ background: '#1a2030' }}>
                <div className="h-full rounded-full" style={{ width: isOverSla ? '110%' : '60%', background: isOverSla ? '#f0455f' : '#5ba3ff', maxWidth: '100%' }} />
              </div>
              <div className="text-[8px] font-mono mt-0.5" style={{ color: '#3a5060' }}>
                {isOverSla ? 'SLA BREACHED — 28h elapsed' : '14h elapsed of 24h SLA'}
              </div>
            </button>
          )
        })}

        <div className="px-4 py-3">
          <div className="text-[9px] font-mono uppercase tracking-wider mb-2" style={{ color: '#3a5060' }}>Approval Authority</div>
          {[
            { label: 'Home Loans', value: 'Up to ₹5Cr', color: '#5ba3ff' },
            { label: 'Business Loans', value: 'Up to ₹2Cr', color: '#8b5cf6' },
            { label: 'Personal Loans', value: 'Up to ₹50L', color: '#f5a623' },
          ].map((a) => (
            <div key={a.label} className="flex items-center justify-between py-1">
              <span className="text-[10px]" style={{ color: '#6a8298' }}>{a.label}</span>
              <span className="text-[10px] font-mono" style={{ color: a.color }}>{a.value}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Detail */}
      {selected && (
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          <div className="flex items-start justify-between">
            <div>
              <div className="text-[11px] font-mono" style={{ color: '#5ba3ff' }}>{selected.applicationNo}</div>
              <h2 className="text-sm font-semibold mt-0.5" style={{ color: '#c8d8e8', fontFamily: 'var(--font-display)' }}>
                {selected.customerName} — {formatINR(selected.amount)}
              </h2>
              <div className="text-[10px] font-mono mt-0.5" style={{ color: '#3a5060' }}>
                {selected.productName} · {selected.tenure}m · CIBIL {selected.creditScore}
              </div>
            </div>
            <button
              onClick={() => setDelegateOpen(!delegateOpen)}
              className="px-3 py-1.5 text-[10px] font-mono rounded"
              style={{ background: '#1a2030', color: '#c8d8e8', border: '1px solid #1a2030' }}
            >
              Delegate ↗
            </button>
          </div>

          {/* Approval Hierarchy */}
          <div className="rounded-lg p-4" style={{ background: '#0e1520', border: '1px solid #1a2030' }}>
            <div className="text-[9px] font-mono uppercase tracking-wider mb-4" style={{ color: '#3a5060' }}>Approval Hierarchy</div>
            <ApprovalTimeline amount={selected.amount} />
          </div>

          {/* Summary */}
          <div className="grid grid-cols-2 gap-4">
            <div className="rounded-lg p-4" style={{ background: '#0e1520', border: '1px solid #1a2030' }}>
              <div className="text-[9px] font-mono uppercase tracking-wider mb-3" style={{ color: '#3a5060' }}>Appraisal Summary</div>
              {[
                { label: 'Risk Grade', value: 'BB+', color: '#f5a623' },
                { label: 'CIBIL Score', value: String(selected.creditScore), color: '#22c55e' },
                { label: 'FOIR', value: '38.5%', color: '#22c55e' },
                { label: 'DSCR', value: '1.42', color: '#22c55e' },
                { label: 'Collateral Coverage', value: '138%', color: '#22c55e' },
                { label: 'Appraiser', value: 'Pradeep Nair', color: '#c8d8e8' },
              ].map((f) => (
                <div key={f.label} className="flex items-center justify-between py-1.5" style={{ borderBottom: '1px solid #0a0f1a' }}>
                  <span className="text-[10px]" style={{ color: '#3a5060' }}>{f.label}</span>
                  <span className="text-[10px] font-mono" style={{ color: f.color }}>{f.value}</span>
                </div>
              ))}
            </div>

            <div className="rounded-lg p-4" style={{ background: '#0e1520', border: '1px solid #1a2030' }}>
              <div className="text-[9px] font-mono uppercase tracking-wider mb-3" style={{ color: '#3a5060' }}>Approval Conditions</div>
              {[
                'Equitable mortgage of property to be created before disbursement',
                'Life insurance policy assignment in favour of bank',
                'Post-dated cheques for 36 EMIs to be collected',
                'Annual property tax receipt to be submitted',
              ].map((c, i) => (
                <div key={i} className="flex items-start gap-2 py-1.5" style={{ borderBottom: '1px solid #0a0f1a' }}>
                  <span className="text-[9px] font-mono mt-0.5" style={{ color: '#5ba3ff' }}>{i + 1}.</span>
                  <span className="text-[10px]" style={{ color: '#c8d8e8' }}>{c}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Delegate panel */}
          {delegateOpen && (
            <div className="rounded-lg p-4" style={{ background: '#0e1520', border: '1px solid #f5a62344' }}>
              <div className="text-[9px] font-mono uppercase tracking-wider mb-3" style={{ color: '#f5a623' }}>Delegate Approval</div>
              <div className="flex gap-3">
                <select
                  className="flex-1 px-3 py-2 rounded text-[11px] font-mono outline-none"
                  style={{ background: '#0a0f1a', border: '1px solid #1a2030', color: '#c8d8e8' }}
                >
                  <option>Sunita Rao — Branch Manager</option>
                  <option>Kavya Reddy — Loan Officer</option>
                </select>
                <input
                  className="flex-1 px-3 py-2 rounded text-[11px] font-mono outline-none"
                  style={{ background: '#0a0f1a', border: '1px solid #1a2030', color: '#c8d8e8' }}
                  placeholder="Delegation reason..."
                />
                <button
                  className="px-4 py-2 text-[10px] font-mono rounded"
                  style={{ background: '#f5a623', color: '#000', fontWeight: 600 }}
                >
                  Delegate
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
