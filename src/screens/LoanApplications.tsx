import { useState, useEffect } from 'react'
import { Plus, Search, Filter, X } from 'lucide-react'
import type { LoanApplication } from '../types'

const initialApps: LoanApplication[] = [
  { id: 'APP-001', applicationNo: 'APP-2023-8901', customerId: 'CUST-001', customerName: 'Ravi Kumar', productName: 'Premium Home Loan', amount: 4500000, tenure: 240, purpose: 'House Purchase', status: 'Submitted', appliedDate: '2023-10-12', branch: 'Mumbai Central', emi: 39052, creditScore: 780, assignedTo: 'Officer 1' }
]

interface PrefillCustomer { id: string; name: string; pan: string; mobile: string; email: string }

interface LoanApplicationsProps {
  initialCustomer?: PrefillCustomer | null
  onConsumeInitialCustomer?: () => void
}

export default function LoanApplications({ initialCustomer, onConsumeInitialCustomer }: LoanApplicationsProps) {
  const [apps, setApps] = useState<LoanApplication[]>(initialApps)
  const [showNewForm, setShowNewForm] = useState(false)
  const [loanType, setLoanType] = useState('Home')

  // Arrived here via "New Loan App" from Customer Management — open the
  // form pre-filled with that customer and clear the pending state once
  // consumed so navigating away and back doesn't reopen it.
  useEffect(() => {
    if (initialCustomer) {
      setShowNewForm(true)
    }
  }, [initialCustomer])

  return (
    <div className="p-6 max-w-[1600px] mx-auto w-full flex flex-col gap-6 h-full font-sans text-white relative">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">Loan Applications</h1>
        <button 
          onClick={() => setShowNewForm(true)}
          className="flex items-center gap-2 bg-[#1c9be8] text-white px-4 py-2 rounded text-sm font-medium hover:bg-[#1580c4]"
        >
          <Plus size={16} /> New Application
        </button>
      </div>

      <div className="bg-[#0d1017] border border-[#1a2333] rounded-lg p-4 flex gap-4">
        <div className="flex-1 relative">
          <Search size={16} className="absolute left-3 top-2.5 text-[#698199]" />
          <input 
            type="text" 
            placeholder="Search applications..." 
            className="w-full bg-[#121620] border border-[#1a2333] rounded pl-9 pr-4 py-2 text-sm focus:border-[#1c9be8] outline-none"
          />
        </div>
        <button className="flex items-center gap-2 bg-[#121620] border border-[#1a2333] px-4 py-2 rounded text-sm hover:bg-[#1a2333]">
          <Filter size={16} /> Filter
        </button>
      </div>

      <div className="flex-1 bg-[#0d1017] border border-[#1a2333] rounded-lg overflow-hidden flex flex-col">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-[#121620] border-b border-[#1a2333]">
              <th className="px-4 py-3 text-xs font-medium text-[#8c9bab]">App No</th>
              <th className="px-4 py-3 text-xs font-medium text-[#8c9bab]">Applicant</th>
              <th className="px-4 py-3 text-xs font-medium text-[#8c9bab]">Product</th>
              <th className="px-4 py-3 text-xs font-medium text-[#8c9bab]">Amount</th>
              <th className="px-4 py-3 text-xs font-medium text-[#8c9bab]">Status</th>
              <th className="px-4 py-3 text-xs font-medium text-[#8c9bab]">Date</th>
            </tr>
          </thead>
          <tbody>
            {apps.map(app => (
              <tr key={app.id} className="border-b border-[#1a2333] hover:bg-[#121620]/50 cursor-pointer">
                <td className="px-4 py-3 text-sm text-[#1c9be8] font-medium">{app.applicationNo}</td>
                <td className="px-4 py-3 text-sm">{app.customerName}</td>
                <td className="px-4 py-3 text-sm text-[#8c9bab]">{app.productName}</td>
                <td className="px-4 py-3 text-sm font-medium">₹{app.amount.toLocaleString()}</td>
                <td className="px-4 py-3 text-sm">
                  <span className="px-2.5 py-1 rounded-full text-xs font-medium bg-blue-500/10 text-blue-500">
                    {app.status}
                  </span>
                </td>
                <td className="px-4 py-3 text-sm text-[#8c9bab]">{app.appliedDate}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showNewForm && (
        <div className="absolute inset-0 bg-black/60 flex items-center justify-center p-6 z-50">
          <div className="bg-[#0d1017] border border-[#1a2333] rounded-xl w-full max-w-2xl max-h-[90vh] flex flex-col shadow-2xl">
            <div className="p-6 border-b border-[#1a2333] flex justify-between items-center">
              <h2 className="text-xl font-semibold">New Loan Application</h2>
              <button onClick={() => { setShowNewForm(false); onConsumeInitialCustomer?.() }} className="text-[#8c9bab] hover:text-white">
                <X size={20} />
              </button>
            </div>
            
            <div className="p-6 overflow-y-auto flex-1">
              <form className="space-y-6" onSubmit={(e) => {
                e.preventDefault()
                const fd = new FormData(e.currentTarget)
                const newApp = {
                  id: "APP-" + Math.floor(Math.random()*1000),
                  applicationNo: "APP-2023-" + Math.floor(Math.random()*10000),
                  customerId: initialCustomer?.id ?? "CUST-NEW",
                  customerName: (fd.get("name") || initialCustomer?.name || "New Applicant") as string,
                  productName: loanType + " Loan",
                  amount: Number(fd.get("amount")) || 100000,
                  tenure: Number(fd.get("tenure")) || 12,
                  purpose: "General",
                  status: "Submitted" as any,
                  appliedDate: new Date().toISOString().split("T")[0],
                  branch: "Main Branch",
                  emi: 0,
                  creditScore: 700,
                  assignedTo: "Unassigned",
                }
                setApps([newApp, ...apps])
                setShowNewForm(false)
                onConsumeInitialCustomer?.()
              }}>
                <div>
                  <label className="block text-sm font-medium text-[#8c9bab] mb-2">Select Loan Type</label>
                  <div className="flex gap-4">
                    {['Home', 'Auto', 'Personal', 'Business'].map(type => (
                      <button 
                        key={type}
                        type="button"
                        onClick={() => setLoanType(type)}
                        className={`flex-1 py-2 rounded border text-sm font-medium transition-colors ${loanType === type ? 'bg-[#1c9be8]/10 border-[#1c9be8] text-[#1c9be8]' : 'bg-[#121620] border-[#1a2333] text-[#8c9bab] hover:border-[#3a5060]'}`}
                      >
                        {type} Loan
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-6 pt-4 border-t border-[#1a2333]">
                  <div className="col-span-2">
                    <h3 className="text-sm font-semibold mb-4 text-white">Applicant Information</h3>
                  </div>
                  <div>
                    <label className="block text-sm text-[#8c9bab] mb-1.5">Full Name</label>
                    <input name="name" type="text" required defaultValue={initialCustomer?.name} className="w-full bg-[#121620] border border-[#1a2333] rounded p-2.5 text-sm outline-none focus:border-[#1c9be8]" />
                  </div>
                  <div>
                    <label className="block text-sm text-[#8c9bab] mb-1.5">PAN / ID Number</label>
                    <input name="pan" type="text" required defaultValue={initialCustomer?.pan} readOnly={!!initialCustomer} className="w-full bg-[#121620] border border-[#1a2333] rounded p-2.5 text-sm outline-none focus:border-[#1c9be8]" style={initialCustomer ? { color: '#8c9bab', cursor: 'not-allowed' } : undefined} />
                  </div>
                  <div>
                    <label className="block text-sm text-[#8c9bab] mb-1.5">Phone Number</label>
                    <input name="phone" type="tel" required defaultValue={initialCustomer?.mobile} className="w-full bg-[#121620] border border-[#1a2333] rounded p-2.5 text-sm outline-none focus:border-[#1c9be8]" />
                  </div>
                  <div>
                    <label className="block text-sm text-[#8c9bab] mb-1.5">Email</label>
                    <input name="email" type="email" required defaultValue={initialCustomer?.email} className="w-full bg-[#121620] border border-[#1a2333] rounded p-2.5 text-sm outline-none focus:border-[#1c9be8]" />
                  </div>
                  {initialCustomer && (
                    <div className="col-span-2 -mt-2">
                      <span className="text-xs text-[#1c9be8]">Pre-filled from existing customer record ({initialCustomer.id}) — Full Name, Phone, and Email remain editable.</span>
                    </div>
                  )}

                  <div className="col-span-2 mt-2">
                    <h3 className="text-sm font-semibold mb-4 text-white">Loan Requirements</h3>
                  </div>
                  <div>
                    <label className="block text-sm text-[#8c9bab] mb-1.5">Requested Amount (₹)</label>
                    <input name="amount" type="number" required className="w-full bg-[#121620] border border-[#1a2333] rounded p-2.5 text-sm outline-none focus:border-[#1c9be8]" />
                  </div>
                  <div>
                    <label className="block text-sm text-[#8c9bab] mb-1.5">Tenure (Months)</label>
                    <input name="tenure" type="number" required className="w-full bg-[#121620] border border-[#1a2333] rounded p-2.5 text-sm outline-none focus:border-[#1c9be8]" />
                  </div>

                  {loanType === 'Home' && (
                    <div className="col-span-2">
                      <label className="block text-sm text-[#8c9bab] mb-1.5">Property Location</label>
                      <input type="text" className="w-full bg-[#121620] border border-[#1a2333] rounded p-2.5 text-sm outline-none focus:border-[#1c9be8]" />
                    </div>
                  )}
                  {loanType === 'Auto' && (
                    <div className="col-span-2">
                      <label className="block text-sm text-[#8c9bab] mb-1.5">Vehicle Details (Make/Model)</label>
                      <input type="text" className="w-full bg-[#121620] border border-[#1a2333] rounded p-2.5 text-sm outline-none focus:border-[#1c9be8]" />
                    </div>
                  )}
                  {loanType === 'Business' && (
                    <div className="col-span-2">
                      <label className="block text-sm text-[#8c9bab] mb-1.5">Business Registration Number (GSTIN)</label>
                      <input type="text" className="w-full bg-[#121620] border border-[#1a2333] rounded p-2.5 text-sm outline-none focus:border-[#1c9be8]" />
                    </div>
                  )}
                </div>

                <div className="flex justify-end gap-3 pt-6 mt-6 border-t border-[#1a2333]">
                  <button type="button" onClick={() => { setShowNewForm(false); onConsumeInitialCustomer?.() }} className="px-4 py-2 rounded text-sm text-[#8c9bab] hover:text-white">Cancel</button>
                  <button type="submit" className="px-4 py-2 bg-[#1c9be8] rounded text-sm text-white hover:bg-[#1580c4]">Submit Application</button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
