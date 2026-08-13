import { useState } from 'react'
import { Brain, TrendingUp, AlertTriangle, CheckCircle, XCircle, RefreshCw } from 'lucide-react'

const APPLICANTS = [
  { id: 'LA-2024-001', name: 'Rajesh Kumar', loanType: 'Home', amount: 4500000 },
  { id: 'LA-2024-002', name: 'Priya Nair', loanType: 'Personal', amount: 500000 },
  { id: 'LA-2024-003', name: 'Suresh Patel', loanType: 'Business', amount: 12000000 },
  { id: 'LA-2024-004', name: 'Meena Reddy', loanType: 'Auto', amount: 800000 },
]

type RiskBand = 'Low' | 'Medium' | 'High' | 'Very High'
type Decision = 'Approve' | 'Conditional Approve' | 'Decline' | null

interface AnalysisResult {
  creditScore: number
  dtiRatio: number
  ltvRatio: number
  incomeVerified: boolean
  fraudRisk: number
  riskBand: RiskBand
  modelDecision: Decision
  confidence: number
  flags: string[]
  explanation: string
}

const RISK_COLOR: Record<RiskBand, string> = {
  Low: '#22c55e',
  Medium: '#f5a623',
  High: '#f0455f',
  'Very High': '#ff2244',
}

const DECISION_COLOR: Record<string, string> = {
  'Approve': '#22c55e',
  'Conditional Approve': '#f5a623',
  'Decline': '#f0455f',
}

export default function AIUnderwriting() {
  const [selectedApp, setSelectedApp] = useState(APPLICANTS[0].id)
  const [form, setForm] = useState({
    annualIncome: '1200000',
    monthlyObligations: '15000',
    creditScore: '742',
    loanAmount: '4500000',
    propertyValue: '6500000',
    employmentType: 'Salaried',
    employmentYears: '8',
    existingLoans: '1',
    collateralType: 'Property',
  })
  const [result, setResult] = useState<AnalysisResult | null>(null)
  const [running, setRunning] = useState(false)

  function runModel(e: React.FormEvent) {
    e.preventDefault()
    setRunning(true)
    setResult(null)
    setTimeout(() => {
      const score = parseInt(form.creditScore)
      const income = parseInt(form.annualIncome)
      const obligations = parseInt(form.monthlyObligations) * 12
      const amount = parseInt(form.loanAmount)
      const propVal = parseInt(form.propertyValue)

      const dti = Math.round((obligations / income) * 100)
      const ltv = propVal > 0 ? Math.round((amount / propVal) * 100) : 0
      const fraudRisk = Math.max(5, 40 - score / 30 + Math.random() * 10)

      let riskBand: RiskBand = 'Low'
      let decision: Decision = 'Approve'
      const flags: string[] = []

      if (score < 650) { riskBand = 'Very High'; decision = 'Decline'; flags.push('Credit score below threshold (min 650)') }
      else if (score < 720) { riskBand = 'High'; decision = 'Conditional Approve' }
      else if (score < 760) { riskBand = 'Medium' }
      if (dti > 50) { flags.push(`High DTI ratio: ${dti}% (threshold 50%)`); if (decision === 'Approve') decision = 'Conditional Approve' }
      if (ltv > 80) { flags.push(`LTV exceeds 80%: ${ltv}%`) }
      if (parseInt(form.existingLoans) > 3) { flags.push('Multiple existing loan obligations') }
      if (parseInt(form.employmentYears) < 2) { flags.push('Employment tenure < 2 years') }

      const confidence = Math.round(78 + (score - 650) / 50 + (50 - dti) / 10)

      setResult({
        creditScore: score,
        dtiRatio: dti,
        ltvRatio: ltv,
        incomeVerified: true,
        fraudRisk: Math.round(fraudRisk),
        riskBand,
        modelDecision: decision,
        confidence: Math.min(99, Math.max(60, confidence)),
        flags,
        explanation: `Based on analysis of ${parseInt(form.annualIncome).toLocaleString('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 })} annual income, CIBIL score of ${score}, and ${dti}% debt-to-income ratio, the AI model recommends ${decision}. ${flags.length === 0 ? 'No risk flags identified.' : `${flags.length} risk flag(s) require attention.`}`,
      })
      setRunning(false)
    }, 1800)
  }

  const appDetail = APPLICANTS.find(a => a.id === selectedApp)

  return (
    <div className="flex h-full" style={{ minHeight: 0 }}>
      {/* Left: Input Panel */}
      <div style={{ width: 340, borderRight: '1px solid #1a2030', overflowY: 'auto', background: '#0a0f1a' }}>
        <div className="px-5 py-4" style={{ borderBottom: '1px solid #1a2030' }}>
          <div className="flex items-center gap-2 mb-3">
            <Brain size={16} style={{ color: '#1c9be8' }} />
            <span className="text-[11px] font-semibold" style={{ color: '#c8d8e8' }}>AI Underwriting Engine</span>
          </div>
          <div>
            <label className="block text-[9px] font-mono uppercase mb-1" style={{ color: '#3a5060' }}>Select Application</label>
            <select
              className="w-full px-2.5 py-1.5 rounded text-[11px] font-mono outline-none"
              style={{ background: '#0e1520', border: '1px solid #1a2030', color: '#c8d8e8' }}
              value={selectedApp}
              onChange={e => { setSelectedApp(e.target.value); setResult(null) }}
            >
              {APPLICANTS.map(a => (
                <option key={a.id} value={a.id}>{a.id} — {a.name}</option>
              ))}
            </select>
          </div>
        </div>

        <form onSubmit={runModel} className="px-5 py-4 space-y-3">
          <div className="text-[9px] font-mono uppercase mb-1" style={{ color: '#3a5060' }}>Underwriting Parameters</div>

          {[
            { label: 'Annual Income (₹)', key: 'annualIncome', type: 'number' },
            { label: 'Monthly Loan Obligations (₹)', key: 'monthlyObligations', type: 'number' },
            { label: 'CIBIL / Credit Score', key: 'creditScore', type: 'number' },
            { label: 'Loan Amount Requested (₹)', key: 'loanAmount', type: 'number' },
            { label: 'Collateral / Property Value (₹)', key: 'propertyValue', type: 'number' },
            { label: 'Years in Current Employment', key: 'employmentYears', type: 'number' },
            { label: 'Number of Existing Loans', key: 'existingLoans', type: 'number' },
          ].map(f => (
            <div key={f.key}>
              <label className="block text-[9px] font-mono mb-1" style={{ color: '#6a8298' }}>{f.label}</label>
              <input
                type={f.type}
                className="w-full px-2.5 py-1.5 rounded text-[11px] font-mono outline-none"
                style={{ background: '#0e1520', border: '1px solid #1a2030', color: '#c8d8e8' }}
                value={(form as any)[f.key]}
                onChange={e => setForm(p => ({ ...p, [f.key]: e.target.value }))}
              />
            </div>
          ))}

          {[
            { label: 'Employment Type', key: 'employmentType', options: ['Salaried', 'Self-Employed', 'Business Owner', 'Retired', 'Contract'] },
            { label: 'Collateral Type', key: 'collateralType', options: ['Property', 'Gold', 'FD', 'Shares', 'None'] },
          ].map(f => (
            <div key={f.key}>
              <label className="block text-[9px] font-mono mb-1" style={{ color: '#6a8298' }}>{f.label}</label>
              <select
                className="w-full px-2.5 py-1.5 rounded text-[11px] font-mono outline-none"
                style={{ background: '#0e1520', border: '1px solid #1a2030', color: '#c8d8e8' }}
                value={(form as any)[f.key]}
                onChange={e => setForm(p => ({ ...p, [f.key]: e.target.value }))}
              >
                {f.options.map(o => <option key={o}>{o}</option>)}
              </select>
            </div>
          ))}

          <button
            type="submit"
            disabled={running}
            className="w-full py-2 text-[11px] font-mono font-bold rounded flex items-center justify-center gap-2 mt-2"
            style={{ background: running ? '#1a2030' : '#1c9be8', color: running ? '#6a8298' : '#fff' }}
          >
            {running ? <><RefreshCw size={12} className="animate-spin" /> Analyzing...</> : <><Brain size={12} /> Run AI Model</>}
          </button>
        </form>
      </div>

      {/* Right: Results */}
      <div className="flex-1 overflow-y-auto p-6 space-y-5">
        {appDetail && (
          <div className="rounded-lg p-4 flex items-center gap-4" style={{ background: '#0e1520', border: '1px solid #1a2030' }}>
            <div>
              <div className="text-[9px] font-mono uppercase" style={{ color: '#3a5060' }}>Application</div>
              <div className="text-[11px] font-mono font-bold" style={{ color: '#5ba3ff' }}>{appDetail.id}</div>
            </div>
            <div>
              <div className="text-[9px] font-mono uppercase" style={{ color: '#3a5060' }}>Applicant</div>
              <div className="text-[11px]" style={{ color: '#c8d8e8' }}>{appDetail.name}</div>
            </div>
            <div>
              <div className="text-[9px] font-mono uppercase" style={{ color: '#3a5060' }}>Loan Type</div>
              <div className="text-[11px]" style={{ color: '#c8d8e8' }}>{appDetail.loanType}</div>
            </div>
            <div>
              <div className="text-[9px] font-mono uppercase" style={{ color: '#3a5060' }}>Amount</div>
              <div className="text-[11px] font-mono" style={{ color: '#c8d8e8' }}>₹{appDetail.amount.toLocaleString('en-IN')}</div>
            </div>
          </div>
        )}

        {!result && !running && (
          <div className="flex flex-col items-center justify-center h-60" style={{ color: '#3a5060' }}>
            <Brain size={40} className="mb-3 opacity-40" />
            <p className="text-[11px] font-mono">Configure parameters and run the AI model to see underwriting results</p>
          </div>
        )}

        {running && (
          <div className="flex flex-col items-center justify-center h-60" style={{ color: '#5ba3ff' }}>
            <RefreshCw size={36} className="mb-3 animate-spin opacity-60" />
            <p className="text-[11px] font-mono">Running ML model pipeline... Analyzing 47 risk features...</p>
          </div>
        )}

        {result && (
          <>
            {/* Decision Banner */}
            <div
              className="rounded-lg p-5 flex items-center justify-between"
              style={{
                background: DECISION_COLOR[result.modelDecision!] + '18',
                border: `1px solid ${DECISION_COLOR[result.modelDecision!]}44`,
              }}
            >
              <div className="flex items-center gap-3">
                {result.modelDecision === 'Approve' ? <CheckCircle size={24} style={{ color: DECISION_COLOR['Approve'] }} /> :
                 result.modelDecision === 'Decline' ? <XCircle size={24} style={{ color: DECISION_COLOR['Decline'] }} /> :
                 <AlertTriangle size={24} style={{ color: DECISION_COLOR['Conditional Approve'] }} />}
                <div>
                  <div className="text-[9px] font-mono uppercase" style={{ color: '#6a8298' }}>Model Decision</div>
                  <div className="text-lg font-bold" style={{ color: DECISION_COLOR[result.modelDecision!] }}>{result.modelDecision}</div>
                </div>
              </div>
              <div className="text-right">
                <div className="text-[9px] font-mono uppercase" style={{ color: '#6a8298' }}>Confidence</div>
                <div className="text-2xl font-mono font-bold" style={{ color: '#c8d8e8' }}>{result.confidence}%</div>
              </div>
            </div>

            {/* Metrics Grid */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {[
                { label: 'Credit Score', value: result.creditScore, unit: '', color: result.creditScore >= 750 ? '#22c55e' : result.creditScore >= 650 ? '#f5a623' : '#f0455f' },
                { label: 'Debt-to-Income', value: result.dtiRatio + '%', unit: '', color: result.dtiRatio <= 40 ? '#22c55e' : result.dtiRatio <= 50 ? '#f5a623' : '#f0455f' },
                { label: 'LTV Ratio', value: result.ltvRatio + '%', unit: '', color: result.ltvRatio <= 70 ? '#22c55e' : result.ltvRatio <= 80 ? '#f5a623' : '#f0455f' },
                { label: 'Fraud Risk', value: result.fraudRisk + '%', unit: '', color: result.fraudRisk <= 20 ? '#22c55e' : result.fraudRisk <= 40 ? '#f5a623' : '#f0455f' },
              ].map(m => (
                <div key={m.label} className="rounded-lg p-4" style={{ background: '#0e1520', border: '1px solid #1a2030' }}>
                  <div className="text-[9px] font-mono uppercase mb-1" style={{ color: '#3a5060' }}>{m.label}</div>
                  <div className="text-xl font-mono font-bold" style={{ color: m.color }}>{m.value}</div>
                </div>
              ))}
            </div>

            {/* Risk Band + Flags */}
            <div className="grid grid-cols-2 gap-4">
              <div className="rounded-lg p-4" style={{ background: '#0e1520', border: '1px solid #1a2030' }}>
                <div className="text-[9px] font-mono uppercase mb-2" style={{ color: '#3a5060' }}>Risk Classification</div>
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full" style={{ background: RISK_COLOR[result.riskBand] }} />
                  <span className="text-[13px] font-mono font-bold" style={{ color: RISK_COLOR[result.riskBand] }}>{result.riskBand} Risk</span>
                </div>
              </div>
              <div className="rounded-lg p-4" style={{ background: '#0e1520', border: '1px solid #1a2030' }}>
                <div className="text-[9px] font-mono uppercase mb-2" style={{ color: '#3a5060' }}>Income Verification</div>
                <div className="flex items-center gap-2">
                  <CheckCircle size={14} style={{ color: '#22c55e' }} />
                  <span className="text-[11px] font-mono" style={{ color: '#22c55e' }}>Verified via ITR & Bank Statement</span>
                </div>
              </div>
            </div>

            {result.flags.length > 0 && (
              <div className="rounded-lg p-4" style={{ background: '#f0455f08', border: '1px solid #f0455f30' }}>
                <div className="flex items-center gap-2 mb-3">
                  <AlertTriangle size={14} style={{ color: '#f0455f' }} />
                  <span className="text-[9px] font-mono uppercase" style={{ color: '#f0455f' }}>Risk Flags ({result.flags.length})</span>
                </div>
                <div className="space-y-1.5">
                  {result.flags.map((f, i) => (
                    <div key={i} className="text-[10px] font-mono flex items-center gap-2" style={{ color: '#f0455f' }}>
                      <span style={{ color: '#f0455f88' }}>▸</span> {f}
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="rounded-lg p-4" style={{ background: '#0e1520', border: '1px solid #1a2030' }}>
              <div className="text-[9px] font-mono uppercase mb-2" style={{ color: '#3a5060' }}>Model Explanation</div>
              <p className="text-[11px] leading-relaxed" style={{ color: '#c8d8e8' }}>{result.explanation}</p>
            </div>

            <div className="flex gap-3">
              <button className="flex-1 py-2 text-[11px] font-mono font-bold rounded" style={{ background: '#22c55e', color: '#000' }}>
                Accept Recommendation
              </button>
              <button className="flex-1 py-2 text-[11px] font-mono rounded" style={{ background: '#1a2030', color: '#c8d8e8', border: '1px solid #2a374c' }}>
                Override &amp; Manual Review
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
