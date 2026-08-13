import { useState } from 'react'
import { FileText, Download, CheckCircle, Clock, Eye, PenLine } from 'lucide-react'

const AGREEMENTS = [
  {
    id: 'AGR-2024-001', loanId: 'LA-2024-001', borrower: 'Rajesh Kumar', loanType: 'Home Loan', amount: 4500000,
    tenure: 240, rate: 8.75, emi: 39896, startDate: '2024-06-01', endDate: '2044-06-01',
    status: 'Signed', signedOn: '2024-05-28', branch: 'Mumbai Main', officer: 'Anil Sharma',
    witnessName: 'Kavita Joshi', coApplicant: 'Sunita Kumar', collateral: 'Flat No. 502, Sai Heights, Andheri (W)',
    processingFee: 22500, prepaymentCharge: '2% of outstanding', legalCharge: 5000,
  },
  {
    id: 'AGR-2024-002', loanId: 'LA-2024-003', borrower: 'Suresh Patel', loanType: 'Business Loan', amount: 12000000,
    tenure: 84, rate: 11.5, emi: 213442, startDate: '2024-06-15', endDate: '2031-06-15',
    status: 'Pending Signature', signedOn: '', branch: 'Ahmedabad Branch', officer: 'Meera Jain',
    witnessName: '', coApplicant: 'Patel Enterprises Ltd', collateral: 'Plant & Machinery',
    processingFee: 180000, prepaymentCharge: '3% of outstanding', legalCharge: 10000,
  },
  {
    id: 'AGR-2024-003', loanId: 'LA-2024-004', borrower: 'Meena Reddy', loanType: 'Auto Loan', amount: 800000,
    tenure: 60, rate: 10.5, emi: 17162, startDate: '2024-07-01', endDate: '2029-07-01',
    status: 'Draft', signedOn: '', branch: 'Hyderabad Branch', officer: 'Ravi Kumar',
    witnessName: '', coApplicant: '', collateral: 'Honda City VIN: MRHFM56J5JP001234',
    processingFee: 8000, prepaymentCharge: 'Nil after 12 months', legalCharge: 2500,
  },
]

const STATUS_COLOR: Record<string, string> = {
  Signed: '#22c55e',
  'Pending Signature': '#f5a623',
  Draft: '#6a8298',
}

type Agreement = typeof AGREEMENTS[0]

export default function LoanAgreement() {
  const [selected, setSelected] = useState<Agreement>(AGREEMENTS[0])
  const [showPreview, setShowPreview] = useState(false)

  return (
    <div className="flex h-full" style={{ minHeight: 0 }}>
      {/* List */}
      <div style={{ width: 300, borderRight: '1px solid #1a2030', overflowY: 'auto', background: '#0a0f1a' }}>
        <div className="px-4 py-3" style={{ borderBottom: '1px solid #1a2030' }}>
          <span className="text-[11px] font-semibold" style={{ color: '#c8d8e8' }}>Loan Agreements</span>
        </div>
        {AGREEMENTS.map(a => (
          <div
            key={a.id}
            className="px-4 py-3 cursor-pointer"
            style={{
              borderBottom: '1px solid #0e1520',
              background: selected.id === a.id ? '#1a2a3a' : 'transparent',
            }}
            onClick={() => { setSelected(a); setShowPreview(false) }}
          >
            <div className="flex items-start justify-between mb-1">
              <span className="text-[10px] font-mono font-bold" style={{ color: '#5ba3ff' }}>{a.id}</span>
              <span className="text-[8px] font-mono px-1.5 py-0.5 rounded" style={{ background: STATUS_COLOR[a.status] + '22', color: STATUS_COLOR[a.status] }}>
                {a.status}
              </span>
            </div>
            <div className="text-[10px]" style={{ color: '#c8d8e8' }}>{a.borrower}</div>
            <div className="text-[9px] font-mono" style={{ color: '#3a5060' }}>{a.loanType} · ₹{(a.amount / 100000).toFixed(0)}L</div>
          </div>
        ))}
      </div>

      {/* Detail */}
      <div className="flex-1 overflow-y-auto p-6 space-y-5">
        <div className="flex items-start justify-between">
          <div>
            <h2 className="text-base font-semibold" style={{ color: '#c8d8e8' }}>{selected.id}</h2>
            <p className="text-[10px] font-mono mt-0.5" style={{ color: '#3a5060' }}>Loan ID: {selected.loanId}</p>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => setShowPreview(!showPreview)}
              className="flex items-center gap-1.5 px-3 py-1.5 text-[10px] font-mono rounded"
              style={{ background: '#0e1520', border: '1px solid #1a2030', color: '#c8d8e8' }}
            >
              <Eye size={12} /> Preview
            </button>
            <button
              className="flex items-center gap-1.5 px-3 py-1.5 text-[10px] font-mono rounded"
              style={{ background: '#0e1520', border: '1px solid #1a2030', color: '#c8d8e8' }}
            >
              <Download size={12} /> Download PDF
            </button>
            {selected.status !== 'Signed' && (
              <button
                className="flex items-center gap-1.5 px-3 py-1.5 text-[10px] font-mono rounded font-bold"
                style={{ background: '#1c9be8', color: '#fff' }}
              >
                <PenLine size={12} /> {selected.status === 'Draft' ? 'Generate Agreement' : 'Send for Signature'}
              </button>
            )}
          </div>
        </div>

        {showPreview && (
          <div className="rounded-lg p-6" style={{ background: '#fff', color: '#111', fontFamily: 'serif' }}>
            <div className="text-center mb-6">
              <div className="text-lg font-bold">LOAN AGREEMENT</div>
              <div className="text-sm text-gray-600">{selected.id} | {selected.loanType}</div>
            </div>
            <p className="text-sm mb-4">
              This Loan Agreement ("Agreement") is entered into on this <strong>{selected.startDate || '___________'}</strong>, between <strong>{selected.borrower}</strong> ("Borrower") residing at the address registered in the records of the Bank, and <strong>LOS Finance Ltd.</strong>, {selected.branch} ("Lender").
            </p>
            <p className="text-sm mb-3"><strong>1. Loan Amount:</strong> ₹{selected.amount.toLocaleString('en-IN')} (Rupees {selected.amount.toLocaleString('en-IN')} only)</p>
            <p className="text-sm mb-3"><strong>2. Purpose:</strong> {selected.loanType.replace(' Loan', '')} purposes as declared in the application.</p>
            <p className="text-sm mb-3"><strong>3. Interest Rate:</strong> {selected.rate}% per annum ({selected.rate < 12 ? 'Floating' : 'Fixed'} rate basis)</p>
            <p className="text-sm mb-3"><strong>4. Repayment:</strong> {selected.tenure} equal monthly installments (EMI) of ₹{selected.emi.toLocaleString('en-IN')} each, commencing {selected.startDate}.</p>
            <p className="text-sm mb-3"><strong>5. Collateral:</strong> {selected.collateral}</p>
            <p className="text-sm mb-3"><strong>6. Processing Fee:</strong> ₹{selected.processingFee.toLocaleString('en-IN')}</p>
            <p className="text-sm mb-3"><strong>7. Prepayment Charges:</strong> {selected.prepaymentCharge}</p>
            <div className="mt-8 grid grid-cols-2 gap-8 text-sm">
              <div><div className="border-t border-gray-400 pt-2">Borrower Signature: {selected.borrower}</div></div>
              <div><div className="border-t border-gray-400 pt-2">Authorized Officer: {selected.officer}</div></div>
            </div>
          </div>
        )}

        <div className="grid grid-cols-2 gap-4">
          <Section title="Borrower Details">
            {[
              { label: 'Borrower Name', value: selected.borrower },
              { label: 'Co-Applicant / Guarantor', value: selected.coApplicant || '—' },
              { label: 'Witness', value: selected.witnessName || '—' },
              { label: 'Loan Officer', value: selected.officer },
              { label: 'Branch', value: selected.branch },
            ]}
          </Section>
          <Section title="Loan Terms">
            {[
              { label: 'Loan Type', value: selected.loanType },
              { label: 'Sanctioned Amount', value: '₹' + selected.amount.toLocaleString('en-IN') },
              { label: 'Interest Rate', value: selected.rate + '% p.a.' },
              { label: 'Monthly EMI', value: '₹' + selected.emi.toLocaleString('en-IN') },
              { label: 'Tenure', value: selected.tenure + ' months' },
            ]}
          </Section>
          <Section title="Dates & Status">
            {[
              { label: 'Agreement Status', value: selected.status },
              { label: 'Loan Start Date', value: selected.startDate },
              { label: 'Loan End Date', value: selected.endDate },
              { label: 'Signed On', value: selected.signedOn || 'Not yet signed' },
            ]}
          </Section>
          <Section title="Charges & Collateral">
            {[
              { label: 'Processing Fee', value: '₹' + selected.processingFee.toLocaleString('en-IN') },
              { label: 'Legal Charges', value: '₹' + selected.legalCharge.toLocaleString('en-IN') },
              { label: 'Prepayment Charges', value: selected.prepaymentCharge },
              { label: 'Collateral', value: selected.collateral },
            ]}
          </Section>
        </div>

        {selected.status === 'Signed' && (
          <div className="flex items-center gap-2 px-4 py-3 rounded" style={{ background: '#22c55e18', border: '1px solid #22c55e44' }}>
            <CheckCircle size={14} style={{ color: '#22c55e' }} />
            <span className="text-[10px] font-mono" style={{ color: '#22c55e' }}>Agreement digitally signed and executed on {selected.signedOn}. Legally binding.</span>
          </div>
        )}
        {selected.status === 'Pending Signature' && (
          <div className="flex items-center gap-2 px-4 py-3 rounded" style={{ background: '#f5a62318', border: '1px solid #f5a62344' }}>
            <Clock size={14} style={{ color: '#f5a623' }} />
            <span className="text-[10px] font-mono" style={{ color: '#f5a623' }}>Awaiting borrower signature. OTP-based e-signature link sent to registered mobile.</span>
          </div>
        )}
      </div>
    </div>
  )
}

function Section({ title, children }: { title: string; children: { label: string; value: string }[] }) {
  return (
    <div className="rounded-lg p-4 space-y-3" style={{ background: '#0e1520', border: '1px solid #1a2030' }}>
      <div className="text-[9px] font-mono uppercase font-bold" style={{ color: '#3a5060' }}>{title}</div>
      {children.map(f => (
        <div key={f.label}>
          <div className="text-[9px] font-mono" style={{ color: '#3a5060' }}>{f.label}</div>
          <div className="text-[10px] mt-0.5" style={{ color: '#c8d8e8' }}>{f.value}</div>
        </div>
      ))}
    </div>
  )
}
