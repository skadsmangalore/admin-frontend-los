import { useState } from 'react'
import { LOAN_APPLICATIONS, formatINR } from '../data'

const appraisalApps = LOAN_APPLICATIONS.filter(a =>
  ['Under Review', 'Appraised', 'Recommended'].includes(a.status)
)

function ScoreBar({ label, value, max, color }: { label: string; value: number; max: number; color: string }) {
  return (
    <div className="mb-3">
      <div className="flex justify-between mb-1">
        <span className="text-[10px]" style={{ color: '#6a8298' }}>{label}</span>
        <span className="text-[10px] font-mono font-bold" style={{ color }}>{value}/{max}</span>
      </div>
      <div className="h-1.5 rounded-full" style={{ background: '#1a2030' }}>
        <div className="h-full rounded-full transition-all" style={{ width: `${(value / max) * 100}%`, background: color }} />
      </div>
    </div>
  )
}

function RiskMeter({ grade }: { grade: string }) {
  const grades = ['D', 'C', 'B-', 'B', 'BB-', 'BB', 'BB+', 'BBB', 'A-', 'A']
  const idx = grades.indexOf(grade)
  return (
    <div>
      <div className="text-[9px] font-mono uppercase tracking-wider mb-2" style={{ color: '#3a5060' }}>Risk Grade</div>
      <div className="flex gap-0.5 mb-2">
        {grades.map((g, i) => (
          <div
            key={g}
            className="flex-1 h-3 rounded-sm"
            style={{
              background: i === idx ? (i < 4 ? '#f0455f' : i < 7 ? '#f5a623' : '#22c55e') :
                i < 4 ? '#f0455f22' : i < 7 ? '#f5a62322' : '#22c55e22',
            }}
          />
        ))}
      </div>
      <div className="flex justify-between text-[8px] font-mono" style={{ color: '#3a5060' }}>
        <span>High Risk</span>
        <span className="font-bold" style={{ color: idx < 4 ? '#f0455f' : idx < 7 ? '#f5a623' : '#22c55e' }}>
          {grade}
        </span>
        <span>Low Risk</span>
      </div>
    </div>
  )
}

export default function CreditAppraisal() {
  const [selected, setSelected] = useState(appraisalApps[0])
  const [checklist, setChecklist] = useState<Record<string, boolean>>({})

  const items = [
    'Financial statements reviewed (last 3 years)',
    'Income verification against Form 16/ITR',
    'Banking statements analysed (12 months)',
    'Existing loan obligations confirmed',
    'DSCR calculated and within acceptable range',
    'FOIR computed and within 50%',
    'Property valuation report obtained',
    'Legal opinion on title deed',
    'Credit bureau report (all bureaus)',
    'Collateral adequacy confirmed',
  ]

  const allDone = items.every((_, i) => checklist[String(i)])

  return (
    <div className="flex h-full" style={{ minHeight: 0 }}>
      {/* Queue */}
      <div style={{ width: 260, borderRight: '1px solid #1a2030', background: '#0a0f1a', overflowY: 'auto' }}>
        <div className="px-4 py-3" style={{ borderBottom: '1px solid #1a2030' }}>
          <div className="text-[9px] font-mono uppercase tracking-wider" style={{ color: '#3a5060' }}>Appraisal Queue</div>
          <div className="text-[11px] font-medium mt-0.5" style={{ color: '#c8d8e8' }}>{appraisalApps.length} files pending</div>
        </div>
        {appraisalApps.map((a) => (
          <button
            key={a.id}
            onClick={() => setSelected(a)}
            className="w-full text-left px-4 py-3 transition-all"
            style={{
              background: selected?.id === a.id ? '#1a2a3a' : 'transparent',
              borderBottom: '1px solid #0e1520',
              borderLeft: selected?.id === a.id ? '2px solid #8b5cf6' : '2px solid transparent',
            }}
          >
            <div className="text-[10px] font-mono" style={{ color: '#5ba3ff' }}>{a.applicationNo.slice(-5)}</div>
            <div className="text-[11px] font-medium mt-0.5" style={{ color: '#c8d8e8' }}>{a.customerName}</div>
            <div className="flex items-center justify-between mt-1">
              <span className="text-[9px] font-mono" style={{ color: '#3a5060' }}>{formatINR(a.amount)}</span>
              <span
                className="text-[8px] font-mono px-1 py-0.5 rounded"
                style={{ color: a.status === 'Recommended' ? '#00c9a7' : '#f5a623', background: a.status === 'Recommended' ? '#00c9a722' : '#f5a62322' }}
              >
                {a.status}
              </span>
            </div>
          </button>
        ))}
      </div>

      {/* Appraisal workspace */}
      {selected && (
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          <div className="flex items-start justify-between">
            <div>
              <div className="text-[11px] font-mono" style={{ color: '#5ba3ff' }}>{selected.applicationNo}</div>
              <h2 className="text-sm font-semibold mt-0.5" style={{ color: '#c8d8e8', fontFamily: 'var(--font-display)' }}>
                Credit Appraisal — {selected.customerName}
              </h2>
            </div>
            <div className="flex gap-2">
              <button
                className="px-3 py-1.5 text-[10px] font-mono rounded"
                style={{ background: allDone ? '#8b5cf6' : '#1a2030', color: allDone ? '#fff' : '#6a8298', border: `1px solid ${allDone ? '#8b5cf6' : '#1a2030'}` }}
              >
                {allDone ? 'Submit Appraisal →' : 'Complete Checklist'}
              </button>
            </div>
          </div>

          <div className="grid gap-4" style={{ gridTemplateColumns: '1fr 1fr' }}>
            {/* Financial Analysis */}
            <div className="rounded-lg p-4" style={{ background: '#0e1520', border: '1px solid #1a2030' }}>
              <div className="text-[9px] font-mono uppercase tracking-wider mb-3" style={{ color: '#3a5060' }}>Financial Analysis</div>
              <ScoreBar label="Monthly Income" value={selected.creditScore > 700 ? 125000 : 78000} max={250000} color="#5ba3ff" />
              <ScoreBar label="Existing Obligations" value={selected.creditScore > 700 ? 18000 : 22000} max={100000} color="#f5a623" />
              <ScoreBar label="Proposed EMI" value={selected.emi} max={100000} color="#8b5cf6" />

              <div className="mt-4 grid grid-cols-2 gap-3">
                {[
                  { label: 'FOIR', value: `${selected.creditScore > 700 ? '38.5' : '42.3'}%`, ok: true },
                  { label: 'DSCR', value: selected.creditScore > 700 ? '1.42' : '1.18', ok: selected.creditScore > 700 },
                  { label: 'Loan-to-Income', value: `${(selected.amount / (selected.creditScore > 700 ? 125000 * 12 : 78000 * 12) * 100).toFixed(1)}x`, ok: true },
                  { label: 'Net Take-home', value: `₹${selected.creditScore > 700 ? '94,250' : '48,600'}`, ok: true },
                ].map((m) => (
                  <div key={m.label} className="p-2 rounded" style={{ background: '#0a0f1a', border: `1px solid ${m.ok ? '#22c55e30' : '#f0455f30'}` }}>
                    <div className="text-[8px] font-mono uppercase" style={{ color: '#3a5060' }}>{m.label}</div>
                    <div className="text-sm font-bold mt-0.5" style={{ color: m.ok ? '#22c55e' : '#f0455f', fontFamily: 'var(--font-display)' }}>{m.value}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Risk Assessment */}
            <div className="rounded-lg p-4" style={{ background: '#0e1520', border: '1px solid #1a2030' }}>
              <div className="text-[9px] font-mono uppercase tracking-wider mb-3" style={{ color: '#3a5060' }}>Risk Assessment</div>
              <RiskMeter grade={selected.creditScore >= 750 ? 'BB+' : 'BB'} />
              <div className="mt-4 space-y-2">
                {[
                  { label: 'Credit Score', value: String(selected.creditScore), color: selected.creditScore >= 700 ? '#22c55e' : '#f5a623' },
                  { label: 'Bureau Report', value: 'CIBIL + Experian cleared', color: '#22c55e' },
                  { label: 'Collateral Coverage', value: '138%', color: '#22c55e' },
                  { label: 'Sector Risk', value: 'Low', color: '#22c55e' },
                  { label: 'Override Required', value: 'No', color: '#22c55e' },
                ].map((r) => (
                  <div key={r.label} className="flex items-center justify-between py-1" style={{ borderBottom: '1px solid #0a0f1a' }}>
                    <span className="text-[10px]" style={{ color: '#6a8298' }}>{r.label}</span>
                    <span className="text-[10px] font-mono" style={{ color: r.color }}>{r.value}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Appraisal Checklist */}
          <div className="rounded-lg p-4" style={{ background: '#0e1520', border: '1px solid #1a2030' }}>
            <div className="flex items-center justify-between mb-3">
              <div className="text-[9px] font-mono uppercase tracking-wider" style={{ color: '#3a5060' }}>Appraisal Checklist</div>
              <span className="text-[10px] font-mono" style={{ color: '#6a8298' }}>
                {Object.values(checklist).filter(Boolean).length}/{items.length} complete
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {items.map((item, i) => (
                <button
                  key={i}
                  onClick={() => setChecklist(c => ({ ...c, [String(i)]: !c[String(i)] }))}
                  className="flex items-start gap-2 text-left p-2 rounded transition-all"
                  style={{ background: checklist[String(i)] ? '#22c55e0a' : '#0a0f1a', border: `1px solid ${checklist[String(i)] ? '#22c55e30' : '#1a2030'}` }}
                >
                  <div
                    className="w-4 h-4 rounded shrink-0 mt-0.5 flex items-center justify-center text-[8px] font-mono"
                    style={{ background: checklist[String(i)] ? '#22c55e22' : '#1a2030', color: '#22c55e', border: `1px solid ${checklist[String(i)] ? '#22c55e44' : '#1a2030'}` }}
                  >
                    {checklist[String(i)] ? '✓' : ''}
                  </div>
                  <span className="text-[10px]" style={{ color: checklist[String(i)] ? '#22c55e' : '#c8d8e8' }}>{item}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Appraiser remarks */}
          <div className="rounded-lg p-4" style={{ background: '#0e1520', border: '1px solid #1a2030' }}>
            <div className="text-[9px] font-mono uppercase tracking-wider mb-2" style={{ color: '#3a5060' }}>Appraiser Remarks</div>
            <textarea
              className="w-full h-24 text-[11px] p-2 rounded resize-none outline-none font-mono"
              style={{ background: '#0a0f1a', border: '1px solid #1a2030', color: '#c8d8e8' }}
              placeholder="Enter appraisal remarks, risk observations, and recommendations..."
              defaultValue={selected.status === 'Appraised' || selected.status === 'Recommended' ?
                `Credit profile is satisfactory. CIBIL score of ${selected.creditScore} is within acceptable band. Income verification complete — FOIR at 38.5% is well within the 50% ceiling. Collateral coverage at 138% is adequate. Recommend approval at requested quantum with standard conditions.` : ''}
            />
          </div>
        </div>
      )}
    </div>
  )
}
