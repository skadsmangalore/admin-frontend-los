import { useState } from 'react'
import { Plus, Settings, AlertCircle, X } from 'lucide-react'
import type { LoanProduct } from '../types'

const PRODUCT_TYPES = ['Home', 'Auto', 'Personal', 'Business', 'Education', 'Gold', 'Mortgage', 'Agricultural', 'Two-Wheeler', 'Consumer Durable']

const initialProducts: LoanProduct[] = [
  { id: 'PROD-001', name: 'Premium Home Loan', type: 'Home', minAmount: 1000000, maxAmount: 50000000, minTenure: 12, maxTenure: 360, rateType: 'Floating', rate: 8.5, processingFee: 0.5, status: 'Active' },
  { id: 'PROD-002', name: 'Express Auto Loan', type: 'Auto', minAmount: 100000, maxAmount: 5000000, minTenure: 6, maxTenure: 84, rateType: 'Fixed', rate: 10.5, processingFee: 1.0, status: 'Active' },
  { id: 'PROD-003', name: 'Personal Flexi', type: 'Personal', minAmount: 50000, maxAmount: 2000000, minTenure: 6, maxTenure: 60, rateType: 'Fixed', rate: 14.0, processingFee: 2.0, status: 'Active' },
  { id: 'PROD-004', name: 'SME Growth Loan', type: 'Business', minAmount: 500000, maxAmount: 100000000, minTenure: 12, maxTenure: 120, rateType: 'Floating', rate: 11.5, processingFee: 1.5, status: 'Active' },
]

const emptyForm = {
  name: '', type: 'Home', minAmount: '', maxAmount: '', minTenure: '', maxTenure: '',
  rateType: 'Floating', rate: '', processingFee: '', prepaymentCharge: '',
  minCreditScore: '', collateralRequired: 'Yes', eligibilityCriteria: '', description: '', status: 'Active',
}

export default function LoanProducts() {
  const [products, setProducts] = useState<LoanProduct[]>(initialProducts)
  const [selectedProduct, setSelectedProduct] = useState<LoanProduct | null>(initialProducts[0])
  const [isConfiguring, setIsConfiguring] = useState(false)
  const [showAddForm, setShowAddForm] = useState(false)
  const [form, setForm] = useState(emptyForm)

  function handleAddProduct(e: React.FormEvent) {
    e.preventDefault()
    const newProduct: LoanProduct = {
      id: `PROD-${String(products.length + 1).padStart(3, '0')}`,
      name: form.name,
      type: form.type as LoanProduct['type'],
      minAmount: parseFloat(form.minAmount),
      maxAmount: parseFloat(form.maxAmount),
      minTenure: parseInt(form.minTenure),
      maxTenure: parseInt(form.maxTenure),
      rateType: form.rateType as 'Fixed' | 'Floating',
      rate: parseFloat(form.rate),
      processingFee: parseFloat(form.processingFee),
      status: 'Active',
    }
    setProducts(prev => [...prev, newProduct])
    setSelectedProduct(newProduct)
    setShowAddForm(false)
    setForm(emptyForm)
  }

  if (showAddForm) {
    return (
      <div className="p-6 max-w-[900px] mx-auto w-full font-sans text-white">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-xl font-semibold">Add New Loan Product</h2>
            <p className="text-sm text-[#8c9bab] mt-0.5">Configure product parameters and eligibility criteria</p>
          </div>
          <button onClick={() => setShowAddForm(false)} className="p-2 rounded hover:bg-[#1a2333]" style={{ color: '#6a8298' }}><X size={18} /></button>
        </div>

        <form onSubmit={handleAddProduct} className="space-y-6">
          {/* Basic Info */}
          <Section title="Basic Information">
            <div className="grid grid-cols-2 gap-4">
              <div className="col-span-2">
                <label className="block text-sm text-[#8c9bab] mb-1.5">Product Name *</label>
                <input required type="text" placeholder="e.g. Senior Citizen Home Loan" value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} className="w-full bg-[#121620] border border-[#1a2333] rounded p-2.5 text-sm outline-none" style={{ color: '#c8d8e8' }} />
              </div>
              <div>
                <label className="block text-sm text-[#8c9bab] mb-1.5">Product / Loan Type *</label>
                <select required value={form.type} onChange={e => setForm(p => ({ ...p, type: e.target.value }))} className="w-full bg-[#121620] border border-[#1a2333] rounded p-2.5 text-sm outline-none" style={{ color: '#c8d8e8' }}>
                  {PRODUCT_TYPES.map(t => <option key={t}>{t}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm text-[#8c9bab] mb-1.5">Status</label>
                <select value={form.status} onChange={e => setForm(p => ({ ...p, status: e.target.value }))} className="w-full bg-[#121620] border border-[#1a2333] rounded p-2.5 text-sm outline-none" style={{ color: '#c8d8e8' }}>
                  <option>Active</option><option>Inactive</option><option>Pilot</option>
                </select>
              </div>
              <div className="col-span-2">
                <label className="block text-sm text-[#8c9bab] mb-1.5">Product Description</label>
                <textarea rows={2} placeholder="Brief description of this loan product..." value={form.description} onChange={e => setForm(p => ({ ...p, description: e.target.value }))} className="w-full bg-[#121620] border border-[#1a2333] rounded p-2.5 text-sm outline-none resize-none" style={{ color: '#c8d8e8' }} />
              </div>
            </div>
          </Section>

          {/* Amount & Tenure */}
          <Section title="Amount & Tenure">
            <div className="grid grid-cols-2 gap-4">
              {[
                { label: 'Minimum Loan Amount (₹) *', key: 'minAmount', placeholder: '50000' },
                { label: 'Maximum Loan Amount (₹) *', key: 'maxAmount', placeholder: '50000000' },
                { label: 'Minimum Tenure (Months) *', key: 'minTenure', placeholder: '6' },
                { label: 'Maximum Tenure (Months) *', key: 'maxTenure', placeholder: '360' },
              ].map(f => (
                <div key={f.key}>
                  <label className="block text-sm text-[#8c9bab] mb-1.5">{f.label}</label>
                  <input required type="number" placeholder={f.placeholder} value={(form as any)[f.key]} onChange={e => setForm(p => ({ ...p, [f.key]: e.target.value }))} className="w-full bg-[#121620] border border-[#1a2333] rounded p-2.5 text-sm outline-none" style={{ color: '#c8d8e8' }} />
                </div>
              ))}
            </div>
          </Section>

          {/* Interest & Fees */}
          <Section title="Interest Rate & Fees">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm text-[#8c9bab] mb-1.5">Rate Type *</label>
                <select required value={form.rateType} onChange={e => setForm(p => ({ ...p, rateType: e.target.value }))} className="w-full bg-[#121620] border border-[#1a2333] rounded p-2.5 text-sm outline-none" style={{ color: '#c8d8e8' }}>
                  <option>Fixed</option><option>Floating</option><option>Hybrid</option>
                </select>
              </div>
              <div>
                <label className="block text-sm text-[#8c9bab] mb-1.5">Interest Rate (% p.a.) *</label>
                <input required type="number" step="0.05" placeholder="e.g. 8.75" value={form.rate} onChange={e => setForm(p => ({ ...p, rate: e.target.value }))} className="w-full bg-[#121620] border border-[#1a2333] rounded p-2.5 text-sm outline-none" style={{ color: '#c8d8e8' }} />
              </div>
              <div>
                <label className="block text-sm text-[#8c9bab] mb-1.5">Processing Fee (% of loan amount) *</label>
                <input required type="number" step="0.1" placeholder="e.g. 0.5" value={form.processingFee} onChange={e => setForm(p => ({ ...p, processingFee: e.target.value }))} className="w-full bg-[#121620] border border-[#1a2333] rounded p-2.5 text-sm outline-none" style={{ color: '#c8d8e8' }} />
              </div>
              <div>
                <label className="block text-sm text-[#8c9bab] mb-1.5">Prepayment Charge</label>
                <input type="text" placeholder="e.g. 2% after 12 months / Nil" value={form.prepaymentCharge} onChange={e => setForm(p => ({ ...p, prepaymentCharge: e.target.value }))} className="w-full bg-[#121620] border border-[#1a2333] rounded p-2.5 text-sm outline-none" style={{ color: '#c8d8e8' }} />
              </div>
            </div>
          </Section>

          {/* Eligibility */}
          <Section title="Eligibility Criteria">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm text-[#8c9bab] mb-1.5">Minimum CIBIL Score</label>
                <input type="number" placeholder="e.g. 700" value={form.minCreditScore} onChange={e => setForm(p => ({ ...p, minCreditScore: e.target.value }))} className="w-full bg-[#121620] border border-[#1a2333] rounded p-2.5 text-sm outline-none" style={{ color: '#c8d8e8' }} />
              </div>
              <div>
                <label className="block text-sm text-[#8c9bab] mb-1.5">Collateral Required</label>
                <select value={form.collateralRequired} onChange={e => setForm(p => ({ ...p, collateralRequired: e.target.value }))} className="w-full bg-[#121620] border border-[#1a2333] rounded p-2.5 text-sm outline-none" style={{ color: '#c8d8e8' }}>
                  <option>Yes</option><option>No</option><option>Optional</option>
                </select>
              </div>
              <div className="col-span-2">
                <label className="block text-sm text-[#8c9bab] mb-1.5">Additional Eligibility Criteria</label>
                <textarea rows={3} placeholder="e.g. Minimum age 21, salaried/self-employed, minimum income ₹25,000/month..." value={form.eligibilityCriteria} onChange={e => setForm(p => ({ ...p, eligibilityCriteria: e.target.value }))} className="w-full bg-[#121620] border border-[#1a2333] rounded p-2.5 text-sm outline-none resize-none" style={{ color: '#c8d8e8' }} />
              </div>
            </div>
          </Section>

          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setShowAddForm(false)} className="px-5 py-2 rounded text-sm" style={{ background: '#1a2333', color: '#8c9bab' }}>Cancel</button>
            <button type="submit" className="px-5 py-2 bg-[#1c9be8] rounded text-sm font-medium hover:bg-[#1580c4]">Save Product</button>
          </div>
        </form>
      </div>
    )
  }

  return (
    <div className="p-6 max-w-[1600px] mx-auto w-full flex gap-6 h-full font-sans text-white">
      <div className="w-1/3 flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-semibold">Loan Products</h2>
          <button onClick={() => setShowAddForm(true)} className="flex items-center gap-1.5 bg-[#1c9be8] px-3 py-2 rounded hover:bg-[#1580c4] text-sm">
            <Plus size={14} /> Add Product
          </button>
        </div>
        <div className="flex-1 overflow-y-auto pr-2 space-y-3">
          {products.map(p => (
            <div
              key={p.id}
              onClick={() => { setSelectedProduct(p); setIsConfiguring(false); }}
              className={`p-4 rounded-lg cursor-pointer border ${selectedProduct?.id === p.id ? 'bg-[#1a2333] border-[#1c9be8]' : 'bg-[#0d1017] border-[#1a2333] hover:border-[#3a5060]'}`}
            >
              <div className="flex justify-between items-start mb-2">
                <div>
                  <h3 className="font-medium text-[15px]">{p.name}</h3>
                  <span className="text-xs text-[#8c9bab]">{p.id}</span>
                </div>
                <span className="px-2 py-1 text-[10px] font-medium bg-[#1c9be8]/10 text-[#1c9be8] rounded">{p.type}</span>
              </div>
              <div className="flex justify-between text-xs text-[#8c9bab]">
                <span>Rate: <span className="text-white">{p.rate}%</span></span>
                <span>Max: <span className="text-white">₹{(p.maxAmount / 100000).toFixed(0)}L</span></span>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="w-2/3 bg-[#0d1017] border border-[#1a2333] rounded-lg flex flex-col">
        {selectedProduct ? (
          <>
            <div className="p-6 border-b border-[#1a2333] flex justify-between items-center">
              <div>
                <h2 className="text-xl font-semibold mb-1">{isConfiguring ? 'Configure Product' : selectedProduct.name}</h2>
                <p className="text-sm text-[#8c9bab]">{selectedProduct.id}</p>
              </div>
              {!isConfiguring && (
                <button
                  onClick={() => setIsConfiguring(true)}
                  className="flex items-center gap-2 bg-[#1a2333] border border-[#3a5060] px-4 py-2 rounded text-sm hover:bg-[#253245]"
                >
                  <Settings size={16} /> Configure
                </button>
              )}
            </div>
            <div className="p-6 flex-1 overflow-y-auto">
              {isConfiguring ? (
                <form className="space-y-6" onSubmit={(e) => { e.preventDefault(); setIsConfiguring(false); }}>
                  <div className="grid grid-cols-2 gap-6">
                    <div>
                      <label className="block text-sm text-[#8c9bab] mb-2">Product Name</label>
                      <input type="text" defaultValue={selectedProduct.name} className="w-full bg-[#121620] border border-[#1a2333] rounded p-2.5 text-sm outline-none" style={{ color: '#c8d8e8' }} />
                    </div>
                    <div>
                      <label className="block text-sm text-[#8c9bab] mb-2">Loan Type</label>
                      <select defaultValue={selectedProduct.type} className="w-full bg-[#121620] border border-[#1a2333] rounded p-2.5 text-sm outline-none" style={{ color: '#c8d8e8' }}>
                        {PRODUCT_TYPES.map(t => <option key={t}>{t}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm text-[#8c9bab] mb-2">Interest Rate (%)</label>
                      <input type="number" defaultValue={selectedProduct.rate} step="0.1" className="w-full bg-[#121620] border border-[#1a2333] rounded p-2.5 text-sm outline-none" style={{ color: '#c8d8e8' }} />
                    </div>
                    <div>
                      <label className="block text-sm text-[#8c9bab] mb-2">Rate Type</label>
                      <select defaultValue={selectedProduct.rateType} className="w-full bg-[#121620] border border-[#1a2333] rounded p-2.5 text-sm outline-none" style={{ color: '#c8d8e8' }}>
                        <option>Fixed</option><option>Floating</option><option>Hybrid</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm text-[#8c9bab] mb-2">Min Amount (₹)</label>
                      <input type="number" defaultValue={selectedProduct.minAmount} className="w-full bg-[#121620] border border-[#1a2333] rounded p-2.5 text-sm outline-none" style={{ color: '#c8d8e8' }} />
                    </div>
                    <div>
                      <label className="block text-sm text-[#8c9bab] mb-2">Max Amount (₹)</label>
                      <input type="number" defaultValue={selectedProduct.maxAmount} className="w-full bg-[#121620] border border-[#1a2333] rounded p-2.5 text-sm outline-none" style={{ color: '#c8d8e8' }} />
                    </div>
                    <div>
                      <label className="block text-sm text-[#8c9bab] mb-2">Min Tenure (Months)</label>
                      <input type="number" defaultValue={selectedProduct.minTenure} className="w-full bg-[#121620] border border-[#1a2333] rounded p-2.5 text-sm outline-none" style={{ color: '#c8d8e8' }} />
                    </div>
                    <div>
                      <label className="block text-sm text-[#8c9bab] mb-2">Max Tenure (Months)</label>
                      <input type="number" defaultValue={selectedProduct.maxTenure} className="w-full bg-[#121620] border border-[#1a2333] rounded p-2.5 text-sm outline-none" style={{ color: '#c8d8e8' }} />
                    </div>
                    <div>
                      <label className="block text-sm text-[#8c9bab] mb-2">Processing Fee (%)</label>
                      <input type="number" defaultValue={selectedProduct.processingFee} step="0.1" className="w-full bg-[#121620] border border-[#1a2333] rounded p-2.5 text-sm outline-none" style={{ color: '#c8d8e8' }} />
                    </div>
                    <div>
                      <label className="block text-sm text-[#8c9bab] mb-2">Status</label>
                      <select defaultValue={selectedProduct.status} className="w-full bg-[#121620] border border-[#1a2333] rounded p-2.5 text-sm outline-none" style={{ color: '#c8d8e8' }}>
                        <option>Active</option><option>Inactive</option><option>Pilot</option>
                      </select>
                    </div>
                  </div>
                  <div className="pt-4 border-t border-[#1a2333] flex justify-end gap-3">
                    <button type="button" onClick={() => setIsConfiguring(false)} className="px-4 py-2 rounded text-sm text-[#8c9bab] hover:text-white">Cancel</button>
                    <button type="submit" className="px-4 py-2 bg-[#1c9be8] rounded text-sm text-white hover:bg-[#1580c4]">Save Configuration</button>
                  </div>
                </form>
              ) : (
                <div className="grid grid-cols-2 gap-8">
                  <div className="space-y-6">
                    <div>
                      <h4 className="text-sm text-[#8c9bab] mb-1">Product Type</h4>
                      <p className="text-base">{selectedProduct.type} Loan</p>
                    </div>
                    <div>
                      <h4 className="text-sm text-[#8c9bab] mb-1">Interest Rate Details</h4>
                      <p className="text-base font-medium">{selectedProduct.rate}% <span className="text-sm font-normal text-[#8c9bab]">({selectedProduct.rateType})</span></p>
                    </div>
                    <div>
                      <h4 className="text-sm text-[#8c9bab] mb-1">Processing Fee</h4>
                      <p className="text-base">{selectedProduct.processingFee}% of loan amount</p>
                    </div>
                  </div>
                  <div className="space-y-6">
                    <div>
                      <h4 className="text-sm text-[#8c9bab] mb-1">Amount Limits</h4>
                      <p className="text-base">₹{selectedProduct.minAmount.toLocaleString()} – ₹{selectedProduct.maxAmount.toLocaleString()}</p>
                    </div>
                    <div>
                      <h4 className="text-sm text-[#8c9bab] mb-1">Tenure Limits (Months)</h4>
                      <p className="text-base">{selectedProduct.minTenure} – {selectedProduct.maxTenure} months</p>
                    </div>
                    <div>
                      <h4 className="text-sm text-[#8c9bab] mb-1">Status</h4>
                      <span className="px-2 py-1 text-xs font-medium bg-green-500/10 text-green-500 rounded">{selectedProduct.status}</span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-[#8c9bab]">
            <AlertCircle size={48} className="mb-4 opacity-50" />
            <p>Select a product to view details</p>
          </div>
        )}
      </div>
    </div>
  )
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-lg p-5" style={{ background: '#0d1017', border: '1px solid #1a2333' }}>
      <h3 className="text-sm font-medium mb-4" style={{ color: '#8c9bab' }}>{title}</h3>
      {children}
    </div>
  )
}
