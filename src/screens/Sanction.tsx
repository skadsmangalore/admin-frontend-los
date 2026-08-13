import { useState } from 'react'
import { LOAN_APPLICATIONS, formatINR } from '../data'

const sanctionApps = LOAN_APPLICATIONS.filter(a => ['Approved', 'Sanctioned'].includes(a.status))

function SanctionLetterPreview({ app }: { app: typeof LOAN_APPLICATIONS[0] }) {
  return (
    <div
      className="p-6 rounded-lg font-mono text-[11px] leading-relaxed"
      style={{ background: '#fff', color: '#111', minHeight: 500 }}
    >
      <div className="text-center mb-6">
        <div className="text-[14px] font-bold tracking-wide">LOANSPHERE BANK LIMITED</div>
        <div className="text-[10px] text-gray-600 mt-0.5">Registered Office: 123, Financial District, Mumbai - 400001</div>
        <div className="text-[10px] text-gray-600">CIN: L65191MH2010PLC206680 · License: RBI/MUM/2010/B-0234</div>
        <div className="h-px bg-gray-300 my-3" />
        <div className="text-[12px] font-bold tracking-widest">LOAN SANCTION LETTER</div>
        <div className="text-[10px] text-gray-600 mt-1">Ref: {app.applicationNo} · Date: {app.appliedDate}</div>
      </div>

      <div className="mb-4">
        <div className="font-semibold">To,</div>
        <div>{app.customerName}</div>
        <div className="text-gray-600">Address on file</div>
      </div>

      <div className="mb-4 font-semibold">Dear {app.customerName.split(' ')[0]},</div>

      <p className="mb-3 text-gray-800">
        We are pleased to inform you that the competent authority of LoanSphere Bank Limited has sanctioned
        the following loan facility, subject to the terms and conditions mentioned herein:
      </p>

      <div className="border border-gray-300 rounded mb-4">
        <table className="w-full text-[10px]">
          <tbody>
            {[
              ['Loan Account Number', app.applicationNo],
              ['Sanctioned Amount', formatINR(app.amount)],
              ['Loan Product', app.productName],
              ['Purpose', app.purpose],
              ['Rate of Interest', '8.65% p.a. (floating, RLLR + 3.15%)'],
              ['Loan Tenure', `${app.tenure} months (${(app.tenure / 12).toFixed(0)} years)`],
              ['EMI Amount', `₹${app.emi.toLocaleString('en-IN')} per month`],
              ['Processing Fee', '₹22,500 (0.5% of sanctioned amount)'],
              ['Prepayment Charge', 'Nil (floating rate loan)'],
            ].map(([k, v], i) => (
              <tr key={k} style={{ borderBottom: i < 8 ? '1px solid #e5e7eb' : 'none' }}>
                <td className="px-3 py-1.5 font-medium text-gray-700 w-48">{k}</td>
                <td className="px-3 py-1.5 text-gray-900">{v}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="mb-2 text-gray-700 font-semibold">Special Conditions:</p>
      <ol className="list-decimal list-inside space-y-1 text-gray-700 mb-4">
        <li>Equitable mortgage of property in favour of LoanSphere Bank Limited to be created.</li>
        <li>Life insurance policy with bank as nominee to be assigned before disbursement.</li>
        <li>Undated cheques for all EMIs to be submitted at the time of disbursement.</li>
        <li>Annual income and property tax certificate to be submitted every year.</li>
      </ol>

      <p className="text-gray-600 text-[10px]">
        This sanction is valid for 90 days from the date of this letter. Disbursement is subject to satisfactory
        compliance of all pre-disbursement conditions. This letter does not constitute a commitment to disburse.
      </p>

      <div className="mt-6 flex justify-between">
        <div>
          <div className="h-8" />
          <div className="text-[10px] font-semibold border-t border-gray-400 pt-1 w-32">Authorised Signatory</div>
          <div className="text-[10px] text-gray-600">Senior Credit Manager</div>
        </div>
        <div className="text-right">
          <div className="text-[9px] text-gray-500">Document ID: SL-{app.applicationNo.slice(-5)}-v2</div>
          <div className="text-[9px] text-gray-500">Digitally signed · {app.appliedDate}</div>
        </div>
      </div>
    </div>
  )
}

export default function Sanction() {
  const [selected, setSelected] = useState(sanctionApps[0])
  const [showPreview, setShowPreview] = useState(false)

  const conditions = [
    { id: 1, text: 'Equitable mortgage creation', done: selected?.status === 'Sanctioned' },
    { id: 2, text: 'Life insurance policy assignment', done: selected?.status === 'Sanctioned' },
    { id: 3, text: 'Post-dated cheques collected', done: false },
    { id: 4, text: 'Property tax receipt obtained', done: false },
    { id: 5, text: 'Processing fee realised', done: true },
  ]

  return (
    <div className="flex h-full" style={{ minHeight: 0 }}>
      {/* Queue */}
      <div style={{ width: 260, borderRight: '1px solid #1a2030', background: '#0a0f1a', overflowY: 'auto' }}>
        <div className="px-4 py-3" style={{ borderBottom: '1px solid #1a2030' }}>
          <div className="text-[9px] font-mono uppercase tracking-wider" style={{ color: '#3a5060' }}>Sanction Queue</div>
          <div className="text-[11px] font-medium mt-0.5" style={{ color: '#c8d8e8' }}>{sanctionApps.length} applications</div>
        </div>
        {sanctionApps.map((a) => (
          <button
            key={a.id}
            onClick={() => { setSelected(a); setShowPreview(false) }}
            className="w-full text-left px-4 py-3 transition-all"
            style={{
              background: selected?.id === a.id ? '#1a2a3a' : 'transparent',
              borderBottom: '1px solid #0e1520',
              borderLeft: selected?.id === a.id ? '2px solid #22c55e' : '2px solid transparent',
            }}
          >
            <div className="text-[10px] font-mono" style={{ color: '#5ba3ff' }}>{a.applicationNo.slice(-5)}</div>
            <div className="text-[11px] font-medium mt-0.5" style={{ color: '#c8d8e8' }}>{a.customerName}</div>
            <div className="flex items-center justify-between mt-1">
              <span className="text-[11px] font-mono font-bold" style={{ color: '#22c55e' }}>{formatINR(a.amount)}</span>
              <span className="text-[8px] font-mono px-1 py-0.5 rounded" style={{ color: '#22c55e', background: '#22c55e18' }}>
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
                Sanction — {selected.customerName}
              </h2>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => setShowPreview(!showPreview)}
                className="px-3 py-1.5 text-[10px] font-mono rounded"
                style={{ background: showPreview ? '#5ba3ff22' : '#1a2030', color: showPreview ? '#5ba3ff' : '#c8d8e8', border: `1px solid ${showPreview ? '#5ba3ff44' : '#1a2030'}` }}
              >
                {showPreview ? 'Hide Letter' : 'Preview Letter'}
              </button>
              <button
                className="px-3 py-1.5 text-[10px] font-mono rounded font-bold"
                style={{ background: '#22c55e', color: '#000' }}
              >
                Generate & Sign PDF ↓
              </button>
            </div>
          </div>

          {showPreview ? (
            <SanctionLetterPreview app={selected} />
          ) : (
            <>
              {/* Sanction summary */}
              <div className="grid grid-cols-2 gap-4">
                <div className="rounded-lg p-4" style={{ background: '#0e1520', border: '1px solid #1a2030' }}>
                  <div className="text-[9px] font-mono uppercase tracking-wider mb-3" style={{ color: '#3a5060' }}>Sanction Terms</div>
                  {[
                    { label: 'Sanctioned Amount', value: formatINR(selected.amount), color: '#22c55e' },
                    { label: 'Rate of Interest', value: '8.65% p.a. (Floating)', color: '#c8d8e8' },
                    { label: 'Tenure', value: `${selected.tenure} months`, color: '#c8d8e8' },
                    { label: 'Monthly EMI', value: `₹${selected.emi.toLocaleString('en-IN')}`, color: '#5ba3ff' },
                    { label: 'Sanction Date', value: selected.appliedDate, color: '#6a8298' },
                    { label: 'Valid Until', value: '2026-10-27', color: '#f5a623' },
                  ].map((f) => (
                    <div key={f.label} className="flex items-center justify-between py-1.5" style={{ borderBottom: '1px solid #0a0f1a' }}>
                      <span className="text-[10px]" style={{ color: '#3a5060' }}>{f.label}</span>
                      <span className="text-[10px] font-mono" style={{ color: f.color }}>{f.value}</span>
                    </div>
                  ))}
                </div>

                <div className="rounded-lg p-4" style={{ background: '#0e1520', border: '1px solid #1a2030' }}>
                  <div className="text-[9px] font-mono uppercase tracking-wider mb-3" style={{ color: '#3a5060' }}>Conditions Tracker</div>
                  {conditions.map((c) => (
                    <div key={c.id} className="flex items-center gap-2 py-1.5" style={{ borderBottom: '1px solid #0a0f1a' }}>
                      <div
                        className="w-4 h-4 rounded flex items-center justify-center text-[8px] font-mono shrink-0"
                        style={{ background: c.done ? '#22c55e22' : '#1a2030', color: '#22c55e', border: `1px solid ${c.done ? '#22c55e44' : '#1a2030'}` }}
                      >
                        {c.done ? '✓' : ''}
                      </div>
                      <span className="text-[10px]" style={{ color: c.done ? '#22c55e' : '#c8d8e8' }}>{c.text}</span>
                    </div>
                  ))}
                  <div className="mt-3 flex justify-between text-[9px] font-mono" style={{ color: '#3a5060' }}>
                    <span>Conditions met</span>
                    <span style={{ color: '#22c55e' }}>{conditions.filter(c => c.done).length}/{conditions.length}</span>
                  </div>
                </div>
              </div>

              {/* Letter version history */}
              <div className="rounded-lg p-4" style={{ background: '#0e1520', border: '1px solid #1a2030' }}>
                <div className="text-[9px] font-mono uppercase tracking-wider mb-3" style={{ color: '#3a5060' }}>Letter Version History</div>
                {[
                  { ver: 'v2', date: '2026-07-27 14:32', by: 'Amit Desai', note: 'Corrected property address. Digital signature applied.' },
                  { ver: 'v1', date: '2026-07-25 11:15', by: 'Amit Desai', note: 'Initial sanction letter generated. Pending review.' },
                ].map((v) => (
                  <div key={v.ver} className="flex items-start gap-3 py-2" style={{ borderBottom: '1px solid #0a0f1a' }}>
                    <span className="text-[9px] font-mono px-1.5 py-0.5 rounded" style={{ background: '#5ba3ff22', color: '#5ba3ff', border: '1px solid #5ba3ff30' }}>{v.ver}</span>
                    <div className="flex-1">
                      <div className="text-[10px]" style={{ color: '#c8d8e8' }}>{v.note}</div>
                      <div className="text-[9px] font-mono mt-0.5" style={{ color: '#3a5060' }}>{v.by} · {v.date}</div>
                    </div>
                    <button className="text-[9px] font-mono px-2 py-1 rounded" style={{ background: '#1a2030', color: '#6a8298' }}>Download</button>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  )
}
