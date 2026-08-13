import { useState } from 'react'
import { CUSTOMERS } from '../data'

const DOCS = ['PAN Card', 'Aadhaar Card', 'Income Proof', 'Bank Statements', 'Address Proof', 'Photo']

const DOC_STATUS = [
  ['Verified', 'Verified', 'Verified', 'Verified', 'Verified', 'Verified'],
  ['Verified', 'Verified', 'Pending', 'Missing', 'Pending', 'Verified'],
  ['Verified', 'Verified', 'Verified', 'Verified', 'Pending', 'Verified'],
  ['Pending', 'Missing', 'Missing', 'Missing', 'Missing', 'Missing'],
  ['Verified', 'Verified', 'Verified', 'Verified', 'Verified', 'Verified'],
  ['Verified', 'Missing', 'Missing', 'Missing', 'Missing', 'Missing'],
  ['Verified', 'Verified', 'Verified', 'Verified', 'Verified', 'Verified'],
  ['Verified', 'Verified', 'Pending', 'Pending', 'Pending', 'Verified'],
]

const DOC_COLOR: Record<string, string> = {
  Verified: '#22c55e',
  Pending: '#f5a623',
  Missing: '#f0455f',
}

function WorkflowStep({ label, active, done }: { label: string; active?: boolean; done?: boolean }) {
  return (
    <div className="flex items-center gap-2">
      <div
        className="w-5 h-5 rounded-full flex items-center justify-center text-[9px] font-mono font-bold shrink-0"
        style={{
          background: done ? '#22c55e22' : active ? '#5ba3ff22' : '#1a2030',
          color: done ? '#22c55e' : active ? '#5ba3ff' : '#3a5060',
          border: `1px solid ${done ? '#22c55e44' : active ? '#5ba3ff44' : '#1a2030'}`,
        }}
      >
        {done ? '✓' : '·'}
      </div>
      <span className="text-[10px] font-mono" style={{ color: done ? '#22c55e' : active ? '#c8d8e8' : '#3a5060' }}>
        {label}
      </span>
    </div>
  )
}

export default function KYCScreen() {
  const [selected, setSelected] = useState<string | null>('C002')

  const detail = CUSTOMERS.find(c => c.id === selected)
  const idx = CUSTOMERS.findIndex(c => c.id === selected)
  const docStatuses = idx >= 0 ? DOC_STATUS[idx] : []

  const pending = CUSTOMERS.filter(c => c.kycStatus !== 'Verified')

  return (
    <div className="flex h-full" style={{ minHeight: 0 }}>
      {/* Pending queue */}
      <div style={{ width: 260, borderRight: '1px solid #1a2030', background: '#0a0f1a', overflowY: 'auto' }}>
        <div className="px-4 py-3" style={{ borderBottom: '1px solid #1a2030' }}>
          <div className="text-[9px] font-mono uppercase tracking-wider" style={{ color: '#3a5060' }}>KYC Queue</div>
          <div className="text-[11px] font-medium mt-0.5" style={{ color: '#c8d8e8' }}>{pending.length} pending review</div>
        </div>
        <div className="py-2">
          {CUSTOMERS.map((c) => (
            <button
              key={c.id}
              onClick={() => setSelected(c.id)}
              className="w-full px-4 py-2.5 text-left transition-all"
              style={{ background: selected === c.id ? '#1a2a3a' : 'transparent', borderLeft: selected === c.id ? '2px solid #5ba3ff' : '2px solid transparent' }}
            >
              <div className="flex items-start justify-between">
                <div>
                  <div className="text-[10px] font-medium" style={{ color: '#c8d8e8' }}>{c.name}</div>
                  <div className="text-[9px] font-mono mt-0.5" style={{ color: '#3a5060' }}>{c.id} · {c.type}</div>
                </div>
                <span
                  className="text-[8px] font-mono px-1 py-0.5 rounded mt-0.5"
                  style={{
                    color: DOC_COLOR[c.kycStatus] ?? '#6a8298',
                    background: (DOC_COLOR[c.kycStatus] ?? '#6a8298') + '18',
                    border: `1px solid ${(DOC_COLOR[c.kycStatus] ?? '#6a8298')}30`,
                  }}
                >
                  {c.kycStatus}
                </span>
              </div>
              <div className="flex gap-1 mt-1.5">
                {DOC_STATUS[CUSTOMERS.findIndex(x => x.id === c.id)].map((s, i) => (
                  <div key={i} className="w-3 h-1 rounded-full" style={{ background: DOC_COLOR[s] + '88' }} />
                ))}
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Main review area */}
      {detail ? (
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {/* Header */}
          <div className="flex items-start justify-between">
            <div>
              <h2 className="text-sm font-semibold" style={{ color: '#c8d8e8', fontFamily: 'var(--font-display)' }}>
                {detail.name}
              </h2>
              <div className="text-[10px] font-mono mt-0.5" style={{ color: '#3a5060' }}>
                {detail.id} · {detail.pan} · {detail.mobile}
              </div>
            </div>
            <div className="flex gap-2">
              <button
                className="px-3 py-1.5 text-[10px] font-mono font-medium rounded"
                style={{ background: '#f0455f22', color: '#f0455f', border: '1px solid #f0455f44' }}
              >
                Reject KYC
              </button>
              <button
                className="px-3 py-1.5 text-[10px] font-mono font-medium rounded"
                style={{ background: '#22c55e', color: '#000', fontWeight: 600 }}
              >
                Approve KYC ✓
              </button>
            </div>
          </div>

          {/* Workflow progress */}
          <div className="rounded-lg p-4" style={{ background: '#0e1520', border: '1px solid #1a2030' }}>
            <div className="text-[9px] font-mono uppercase tracking-wider mb-3" style={{ color: '#3a5060' }}>Verification Workflow</div>
            <div className="flex items-center gap-4">
              <WorkflowStep label="Documents Uploaded" done />
              <div className="flex-1 h-px" style={{ background: '#1a2030' }} />
              <WorkflowStep label="Initial Screening" done />
              <div className="flex-1 h-px" style={{ background: '#1a2030' }} />
              <WorkflowStep label="Maker Review" active={detail.kycStatus === 'In Review'} done={detail.kycStatus === 'Verified'} />
              <div className="flex-1 h-px" style={{ background: '#1a2030' }} />
              <WorkflowStep label="Checker Approval" done={detail.kycStatus === 'Verified'} />
              <div className="flex-1 h-px" style={{ background: '#1a2030' }} />
              <WorkflowStep label="Verified" done={detail.kycStatus === 'Verified'} />
            </div>
          </div>

          {/* Document grid */}
          <div className="rounded-lg overflow-hidden" style={{ border: '1px solid #1a2030' }}>
            <div className="px-4 py-3" style={{ background: '#0a0f1a', borderBottom: '1px solid #1a2030' }}>
              <div className="text-[9px] font-mono uppercase tracking-wider" style={{ color: '#3a5060' }}>Document Checklist</div>
            </div>
            <div className="p-4 grid grid-cols-3 gap-3">
              {DOCS.map((doc, i) => {
                const status = docStatuses[i] ?? 'Missing'
                const color = DOC_COLOR[status]
                return (
                  <div
                    key={doc}
                    className="p-3 rounded"
                    style={{ background: '#0a0f1a', border: `1px solid ${color}30` }}
                  >
                    <div className="flex items-start justify-between mb-2">
                      <span className="text-[10px] font-medium" style={{ color: '#c8d8e8' }}>{doc}</span>
                      <span
                        className="text-[8px] font-mono px-1 py-0.5 rounded"
                        style={{ color, background: color + '18', border: `1px solid ${color}44` }}
                      >
                        {status}
                      </span>
                    </div>
                    {status === 'Verified' ? (
                      <div>
                        <div className="text-[9px] font-mono" style={{ color: '#3a5060' }}>Verified: 2026-07-20</div>
                        <div className="text-[9px] font-mono" style={{ color: '#3a5060' }}>Expires: 2031-07-20</div>
                      </div>
                    ) : status === 'Pending' ? (
                      <button
                        className="w-full py-1 text-[9px] font-mono rounded mt-1"
                        style={{ background: '#f5a62322', color: '#f5a623', border: '1px solid #f5a62344' }}
                      >
                        Review Document
                      </button>
                    ) : (
                      <button
                        className="w-full py-1 text-[9px] font-mono rounded mt-1"
                        style={{ background: '#f0455f22', color: '#f0455f', border: '1px solid #f0455f44' }}
                      >
                        Request Upload
                      </button>
                    )}
                  </div>
                )
              })}
            </div>
          </div>

          {/* Notes */}
          <div className="rounded-lg p-4" style={{ background: '#0e1520', border: '1px solid #1a2030' }}>
            <div className="text-[9px] font-mono uppercase tracking-wider mb-2" style={{ color: '#3a5060' }}>Reviewer Notes</div>
            <textarea
              className="w-full h-20 text-[11px] p-2 rounded resize-none outline-none font-mono"
              style={{ background: '#0a0f1a', border: '1px solid #1a2030', color: '#c8d8e8' }}
              placeholder="Add verification notes..."
              defaultValue={detail.kycStatus === 'In Review' ? 'Income proof document quality is clear. PAN verified against NSDL. Awaiting bank statement review.' : ''}
            />
          </div>
        </div>
      ) : (
        <div className="flex-1 flex items-center justify-center">
          <span className="text-[11px] font-mono" style={{ color: '#3a5060' }}>Select a customer to review KYC</span>
        </div>
      )}
    </div>
  )
}
