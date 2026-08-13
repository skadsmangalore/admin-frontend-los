import { useState } from 'react'
import { Calculator, CheckCircle, XCircle, Info } from 'lucide-react'

type LoanType = 'Home' | 'Auto' | 'Personal' | 'Business'

interface CalcResult {
  eligible: boolean
  maxLoanAmount: number
  emi: number
  totalInterest: number
  totalPayable: number
  foir: number
  ltv: number
  reason?: string
}

const PRODUCT_RATES: Record<LoanType, { min: number; max: number; maxTenure: number; processingFee: number }> = {
  Home: { min: 8.5, max: 10.5, maxTenure: 360, processingFee: 0.5 },
  Auto: { min: 10.0, max: 13.0, maxTenure: 84, processingFee: 1.0 },
  Personal: { min: 12.0, max: 18.0, maxTenure: 60, processingFee: 2.0 },
  Business: { min: 11.0, max: 15.0, maxTenure: 120, processingFee: 1.5 },
}

function calcEMI(principal: number, rate: number, months: number): number {
  const r = rate / 12 / 100
  if (r === 0) return principal / months
  return Math.round(principal * r * Math.pow(1 + r, months) / (Math.pow(1 + r, months) - 1))
}

export default function EligibilityCalculator() {
  const [form, setForm] = useState({
    loanType: 'Home' as LoanType,
    grossMonthlyIncome: '100000',
    netMonthlyIncome: '80000',
    monthlyObligations: '15000',
    requestedAmount: '4000000',
    tenure: '240',
    interestRate: '9.0',
    collateralValue: '6000000',
    creditScore: '750',
    employmentType: 'Salaried',
    age: '35',
    retirementAge: '60',
  })

  const [result, setResult] = useState<CalcResult | null>(null)

  function calculate(e: React.FormEvent) {
    e.preventDefault()

    const net = parseFloat(form.netMonthlyIncome)
    const obligations = parseFloat(form.monthlyObligations)
    const requested = parseFloat(form.requestedAmount)
    const tenure = parseInt(form.tenure)
    const rate = parseFloat(form.interestRate)
    const collateral = parseFloat(form.collateralValue)
    const creditScore = parseInt(form.creditScore)
    const age = parseInt(form.age)
    const retAge = parseInt(form.retirementAge)

    const maxFOIR = form.employmentType === 'Salaried' ? 0.55 : 0.65
    const availableEMI = net * maxFOIR - obligations

    if (availableEMI <= 0) {
      setResult({ eligible: false, maxLoanAmount: 0, emi: 0, totalInterest: 0, totalPayable: 0, foir: 100, ltv: 0, reason: 'Existing obligations exceed FOIR limit. Cannot service additional EMI.' })
      return
    }

    if (creditScore < 650) {
      setResult({ eligible: false, maxLoanAmount: 0, emi: 0, totalInterest: 0, totalPayable: 0, foir: 0, ltv: 0, reason: `Credit score ${creditScore} is below minimum threshold of 650.` })
      return
    }

    const maxTenureByAge = Math.min(tenure, (retAge - age) * 12)
    const effectiveTenure = Math.max(12, maxTenureByAge)

    const r = rate / 12 / 100
    const maxByFOIR = r === 0 ? availableEMI * effectiveTenure : Math.round(availableEMI * (Math.pow(1 + r, effectiveTenure) - 1) / (r * Math.pow(1 + r, effectiveTenure)))
    const maxByLTV = form.loanType === 'Home' ? Math.round(collateral * 0.80) : Math.round(collateral * 0.70)

    const maxLoanAmount = Math.min(maxByFOIR, maxByLTV, requested)
    const emi = calcEMI(maxLoanAmount, rate, effectiveTenure)
    const totalPayable = emi * effectiveTenure
    const totalInterest = totalPayable - maxLoanAmount
    const foir = Math.round(((emi + obligations) / net) * 100)
    const ltv = collateral > 0 ? Math.round((maxLoanAmount / collateral) * 100) : 0

    setResult({
      eligible: maxLoanAmount > 0,
      maxLoanAmount,
      emi,
      totalInterest,
      totalPayable,
      foir,
      ltv,
    })
  }

  const fmt = (n: number) => '₹' + n.toLocaleString('en-IN')

  return (
    <div className="flex h-full" style={{ minHeight: 0 }}>
      {/* Form */}
      <div style={{ width: 360, borderRight: '1px solid #1a2030', overflowY: 'auto', background: '#0a0f1a' }}>
        <div className="px-5 py-4" style={{ borderBottom: '1px solid #1a2030' }}>
          <div className="flex items-center gap-2">
            <Calculator size={15} style={{ color: '#1c9be8' }} />
            <span className="text-[11px] font-semibold" style={{ color: '#c8d8e8' }}>Loan Eligibility Calculator</span>
          </div>
        </div>

        <form onSubmit={calculate} className="px-5 py-4 space-y-3">
          <div>
            <label className="block text-[9px] font-mono uppercase mb-1" style={{ color: '#3a5060' }}>Loan Type</label>
            <select
              className="w-full px-2.5 py-1.5 rounded text-[11px] font-mono outline-none"
              style={{ background: '#0e1520', border: '1px solid #1a2030', color: '#c8d8e8' }}
              value={form.loanType}
              onChange={e => setForm(p => ({ ...p, loanType: e.target.value as LoanType, interestRate: String(PRODUCT_RATES[e.target.value as LoanType].min) }))}
            >
              {(['Home', 'Auto', 'Personal', 'Business'] as LoanType[]).map(t => <option key={t}>{t}</option>)}
            </select>
          </div>

          {[
            { label: 'Gross Monthly Income (₹)', key: 'grossMonthlyIncome' },
            { label: 'Net Monthly Income (₹)', key: 'netMonthlyIncome' },
            { label: 'Existing Monthly Obligations (₹)', key: 'monthlyObligations' },
            { label: 'Loan Amount Requested (₹)', key: 'requestedAmount' },
            { label: 'Tenure (Months)', key: 'tenure' },
            { label: 'Interest Rate (% p.a.)', key: 'interestRate' },
            { label: 'Collateral / Property Value (₹)', key: 'collateralValue' },
            { label: 'CIBIL Score', key: 'creditScore' },
            { label: 'Applicant Age (Years)', key: 'age' },
            { label: 'Retirement Age (Years)', key: 'retirementAge' },
          ].map(f => (
            <div key={f.key}>
              <label className="block text-[9px] font-mono mb-1" style={{ color: '#6a8298' }}>{f.label}</label>
              <input
                type="number"
                className="w-full px-2.5 py-1.5 rounded text-[11px] font-mono outline-none"
                style={{ background: '#0e1520', border: '1px solid #1a2030', color: '#c8d8e8' }}
                value={(form as any)[f.key]}
                onChange={e => setForm(p => ({ ...p, [f.key]: e.target.value }))}
              />
            </div>
          ))}

          <div>
            <label className="block text-[9px] font-mono mb-1" style={{ color: '#6a8298' }}>Employment Type</label>
            <select
              className="w-full px-2.5 py-1.5 rounded text-[11px] font-mono outline-none"
              style={{ background: '#0e1520', border: '1px solid #1a2030', color: '#c8d8e8' }}
              value={form.employmentType}
              onChange={e => setForm(p => ({ ...p, employmentType: e.target.value }))}
            >
              {['Salaried', 'Self-Employed', 'Business Owner', 'Retired', 'Contract'].map(o => <option key={o}>{o}</option>)}
            </select>
          </div>

          <button type="submit" className="w-full py-2 text-[11px] font-mono font-bold rounded mt-2 flex items-center justify-center gap-2" style={{ background: '#1c9be8', color: '#fff' }}>
            <Calculator size={12} /> Calculate Eligibility
          </button>
        </form>
      </div>

      {/* Results */}
      <div className="flex-1 overflow-y-auto p-6">
        {!result && (
          <div className="flex flex-col items-center justify-center h-full" style={{ color: '#3a5060' }}>
            <Calculator size={48} className="mb-3 opacity-30" />
            <p className="text-[11px] font-mono">Fill in the applicant details and click Calculate to view eligibility</p>
          </div>
        )}

        {result && (
          <div className="space-y-5 max-w-2xl">
            {/* Eligibility verdict */}
            <div
              className="rounded-lg p-5 flex items-center gap-4"
              style={{
                background: result.eligible ? '#22c55e18' : '#f0455f18',
                border: `1px solid ${result.eligible ? '#22c55e44' : '#f0455f44'}`,
              }}
            >
              {result.eligible
                ? <CheckCircle size={28} style={{ color: '#22c55e' }} />
                : <XCircle size={28} style={{ color: '#f0455f' }} />}
              <div>
                <div className="text-[9px] font-mono uppercase" style={{ color: '#6a8298' }}>Eligibility Status</div>
                <div className="text-lg font-bold" style={{ color: result.eligible ? '#22c55e' : '#f0455f' }}>
                  {result.eligible ? 'Eligible for Loan' : 'Not Eligible'}
                </div>
                {result.reason && <p className="text-[10px] font-mono mt-1" style={{ color: '#f0455f' }}>{result.reason}</p>}
              </div>
            </div>

            {result.eligible && (
              <>
                <div className="grid grid-cols-2 gap-3">
                  {[
                    { label: 'Max Loan Amount', value: fmt(result.maxLoanAmount), highlight: true },
                    { label: 'Monthly EMI', value: fmt(result.emi), highlight: false },
                    { label: 'Total Interest Payable', value: fmt(result.totalInterest), highlight: false },
                    { label: 'Total Amount Payable', value: fmt(result.totalPayable), highlight: false },
                  ].map(m => (
                    <div key={m.label} className="rounded-lg p-4" style={{ background: '#0e1520', border: `1px solid ${m.highlight ? '#1c9be844' : '#1a2030'}` }}>
                      <div className="text-[9px] font-mono uppercase mb-1" style={{ color: '#3a5060' }}>{m.label}</div>
                      <div className="text-base font-mono font-bold" style={{ color: m.highlight ? '#1c9be8' : '#c8d8e8' }}>{m.value}</div>
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-2 gap-3">
                  {[
                    { label: 'FOIR (Fixed Obligation Ratio)', value: result.foir + '%', ok: result.foir <= 55 },
                    { label: 'LTV (Loan-to-Value)', value: result.ltv + '%', ok: result.ltv <= 80 },
                  ].map(m => (
                    <div key={m.label} className="rounded-lg p-4" style={{ background: '#0e1520', border: '1px solid #1a2030' }}>
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-[9px] font-mono uppercase" style={{ color: '#3a5060' }}>{m.label}</span>
                        <span className="text-[8px] font-mono" style={{ color: m.ok ? '#22c55e' : '#f5a623' }}>{m.ok ? '✓ Within Limit' : '⚠ Check Policy'}</span>
                      </div>
                      <div className="text-base font-mono font-bold" style={{ color: m.ok ? '#22c55e' : '#f5a623' }}>{m.value}</div>
                      <div className="mt-2 h-1.5 rounded-full" style={{ background: '#1a2030' }}>
                        <div className="h-1.5 rounded-full" style={{ width: `${Math.min(100, parseInt(m.value))}%`, background: m.ok ? '#22c55e' : '#f5a623' }} />
                      </div>
                    </div>
                  ))}
                </div>

                <div className="rounded-lg p-4 flex items-start gap-3" style={{ background: '#1c9be808', border: '1px solid #1c9be830' }}>
                  <Info size={14} style={{ color: '#1c9be8', marginTop: 2 }} />
                  <p className="text-[10px] font-mono leading-relaxed" style={{ color: '#8c9bab' }}>
                    Indicative rates for {form.loanType} loan: {PRODUCT_RATES[form.loanType].min}% – {PRODUCT_RATES[form.loanType].max}% p.a. Processing fee: {PRODUCT_RATES[form.loanType].processingFee}% of loan amount. Final offer subject to credit assessment and document verification.
                  </p>
                </div>

                <div className="flex gap-3">
                  <button className="flex-1 py-2 text-[11px] font-mono font-bold rounded" style={{ background: '#1c9be8', color: '#fff' }}>
                    Proceed to Application
                  </button>
                  <button className="flex-1 py-2 text-[11px] font-mono rounded" style={{ background: '#0e1520', color: '#c8d8e8', border: '1px solid #1a2030' }}>
                    Download Eligibility Report
                  </button>
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
