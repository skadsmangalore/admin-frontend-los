import { useState } from 'react'
import { Upload, FileText, CheckCircle, Clock, XCircle, Eye, Download, Trash2, Plus } from 'lucide-react'

const DOC_TYPES = [
  'Aadhaar Card', 'PAN Card', 'Passport', 'Voter ID', 'Driving License',
  'Salary Slip (Last 3 months)', 'Form 16', 'Bank Statement (6 months)',
  'ITR (Last 2 years)', 'CIBIL Report', 'Property Documents', 'NOC',
  'Business Registration', 'GST Certificate', 'Audited Balance Sheet', 'Other',
]

const STATUS_COLOR: Record<string, string> = {
  Verified: '#22c55e',
  Pending: '#f5a623',
  Rejected: '#f0455f',
  Uploaded: '#5ba3ff',
}

const STATUS_ICON: Record<string, typeof CheckCircle> = {
  Verified: CheckCircle,
  Pending: Clock,
  Rejected: XCircle,
  Uploaded: FileText,
}

const SAMPLE_DOCS = [
  { id: 'DOC-001', loanId: 'LA-2024-001', borrower: 'Rajesh Kumar', type: 'Aadhaar Card', status: 'Verified', uploadedBy: 'lo.sharma', uploadedOn: '2024-05-10', size: '1.2 MB', remarks: 'Clear copy, verified OK' },
  { id: 'DOC-002', loanId: 'LA-2024-001', borrower: 'Rajesh Kumar', type: 'PAN Card', status: 'Verified', uploadedBy: 'lo.sharma', uploadedOn: '2024-05-10', size: '0.8 MB', remarks: '' },
  { id: 'DOC-003', loanId: 'LA-2024-002', borrower: 'Priya Nair', type: 'Salary Slip (Last 3 months)', status: 'Pending', uploadedBy: 'lo.mehta', uploadedOn: '2024-05-14', size: '2.4 MB', remarks: 'Under review' },
  { id: 'DOC-004', loanId: 'LA-2024-002', borrower: 'Priya Nair', type: 'Bank Statement (6 months)', status: 'Pending', uploadedBy: 'lo.mehta', uploadedOn: '2024-05-14', size: '3.1 MB', remarks: '' },
  { id: 'DOC-005', loanId: 'LA-2024-003', borrower: 'Suresh Patel', type: 'ITR (Last 2 years)', status: 'Rejected', uploadedBy: 'lo.sharma', uploadedOn: '2024-05-12', size: '1.8 MB', remarks: 'Document unclear, please re-upload' },
  { id: 'DOC-006', loanId: 'LA-2024-004', borrower: 'Meena Reddy', type: 'Property Documents', status: 'Uploaded', uploadedBy: 'lo.verma', uploadedOn: '2024-05-15', size: '5.6 MB', remarks: '' },
]

type Doc = typeof SAMPLE_DOCS[0]

export default function DocumentManagement() {
  const [docs, setDocs] = useState<Doc[]>(SAMPLE_DOCS)
  const [filterStatus, setFilterStatus] = useState('All')
  const [search, setSearch] = useState('')
  const [showUploadForm, setShowUploadForm] = useState(false)
  const [selected, setSelected] = useState<Doc | null>(null)

  const [form, setForm] = useState({
    loanId: '', borrower: '', type: '', remarks: '',
  })

  const filtered = docs.filter(d => {
    const matchStatus = filterStatus === 'All' || d.status === filterStatus
    const matchSearch = d.borrower.toLowerCase().includes(search.toLowerCase()) ||
      d.loanId.toLowerCase().includes(search.toLowerCase()) ||
      d.type.toLowerCase().includes(search.toLowerCase())
    return matchStatus && matchSearch
  })

  function handleUpload(e: React.FormEvent) {
    e.preventDefault()
    const newDoc: Doc = {
      id: `DOC-${String(docs.length + 1).padStart(3, '0')}`,
      loanId: form.loanId || 'LA-2024-999',
      borrower: form.borrower || 'Unknown',
      type: form.type || DOC_TYPES[0],
      status: 'Uploaded',
      uploadedBy: 'current.user',
      uploadedOn: new Date().toISOString().slice(0, 10),
      size: '1.0 MB',
      remarks: form.remarks,
    }
    setDocs(prev => [newDoc, ...prev])
    setShowUploadForm(false)
    setForm({ loanId: '', borrower: '', type: '', remarks: '' })
  }

  return (
    <div className="flex flex-col h-full" style={{ minHeight: 0 }}>
      {/* Toolbar */}
      <div className="px-6 py-3 flex items-center gap-3 flex-wrap" style={{ borderBottom: '1px solid #1a2030' }}>
        <input
          className="flex-1 min-w-[180px] px-3 py-1.5 rounded text-[11px] font-mono outline-none"
          style={{ background: '#0e1520', border: '1px solid #1a2030', color: '#c8d8e8' }}
          placeholder="Search by borrower, loan ID, or document type..."
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
        {['All', 'Uploaded', 'Pending', 'Verified', 'Rejected'].map(s => (
          <button
            key={s}
            onClick={() => setFilterStatus(s)}
            className="px-2.5 py-1.5 text-[10px] font-mono rounded"
            style={{
              background: filterStatus === s ? (STATUS_COLOR[s] ?? '#5ba3ff') + '22' : '#0e1520',
              color: filterStatus === s ? (STATUS_COLOR[s] ?? '#5ba3ff') : '#6a8298',
              border: `1px solid ${filterStatus === s ? (STATUS_COLOR[s] ?? '#5ba3ff') + '44' : '#1a2030'}`,
            }}
          >
            {s}
          </button>
        ))}
        <button
          onClick={() => { setShowUploadForm(true); setSelected(null) }}
          className="flex items-center gap-1.5 px-3 py-1.5 text-[10px] font-mono rounded"
          style={{ background: '#1c9be8', color: '#fff', fontWeight: 600 }}
        >
          <Upload size={12} /> Upload Document
        </button>
      </div>

      <div className="flex flex-1 overflow-hidden">
        {/* Table */}
        <div className="flex-1 overflow-y-auto">
          <table className="w-full text-[11px]">
            <thead className="sticky top-0" style={{ background: '#0a0f1a' }}>
              <tr style={{ borderBottom: '1px solid #1a2030' }}>
                {['Doc ID', 'Loan ID', 'Borrower', 'Document Type', 'Status', 'Uploaded By', 'Date', 'Size', 'Actions'].map(h => (
                  <th key={h} className="text-left px-4 py-2 text-[9px] font-mono uppercase tracking-wider" style={{ color: '#3a5060' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map(doc => {
                const color = STATUS_COLOR[doc.status]
                const Icon = STATUS_ICON[doc.status]
                return (
                  <tr
                    key={doc.id}
                    className="cursor-pointer"
                    style={{ borderBottom: '1px solid #0e1520', background: selected?.id === doc.id ? '#1a2a3a' : 'transparent' }}
                    onClick={() => { setSelected(doc); setShowUploadForm(false) }}
                  >
                    <td className="px-4 py-3 font-mono" style={{ color: '#5ba3ff' }}>{doc.id}</td>
                    <td className="px-4 py-3 font-mono" style={{ color: '#6a8298' }}>{doc.loanId}</td>
                    <td className="px-4 py-3" style={{ color: '#c8d8e8' }}>{doc.borrower}</td>
                    <td className="px-4 py-3" style={{ color: '#c8d8e8' }}>{doc.type}</td>
                    <td className="px-4 py-3">
                      <span className="flex items-center gap-1 text-[9px] font-mono" style={{ color }}>
                        <Icon size={10} /> {doc.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-mono" style={{ color: '#6a8298' }}>{doc.uploadedBy}</td>
                    <td className="px-4 py-3 font-mono" style={{ color: '#3a5060' }}>{doc.uploadedOn}</td>
                    <td className="px-4 py-3 font-mono" style={{ color: '#3a5060' }}>{doc.size}</td>
                    <td className="px-4 py-3">
                      <div className="flex gap-1">
                        <button className="p-1 rounded" style={{ background: '#1a2030', color: '#5ba3ff' }} title="View"><Eye size={11} /></button>
                        <button className="p-1 rounded" style={{ background: '#1a2030', color: '#22c55e' }} title="Download"><Download size={11} /></button>
                        <button className="p-1 rounded" style={{ background: '#1a2030', color: '#f0455f' }} title="Delete"><Trash2 size={11} /></button>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>

        {/* Side panel */}
        {(selected || showUploadForm) && (
          <div style={{ width: 300, borderLeft: '1px solid #1a2030', background: '#0a0f1a', overflowY: 'auto' }}>
            {showUploadForm ? (
              <form onSubmit={handleUpload} className="p-5 space-y-4">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[11px] font-semibold" style={{ color: '#c8d8e8' }}>Upload New Document</span>
                  <button type="button" onClick={() => setShowUploadForm(false)} className="text-[10px] font-mono" style={{ color: '#6a8298' }}>✕</button>
                </div>

                {[
                  { label: 'Loan Application ID', key: 'loanId', placeholder: 'e.g. LA-2024-001' },
                  { label: 'Borrower Name', key: 'borrower', placeholder: 'Full name' },
                ].map(f => (
                  <div key={f.key}>
                    <label className="block text-[9px] font-mono uppercase mb-1" style={{ color: '#3a5060' }}>{f.label}</label>
                    <input
                      className="w-full px-2.5 py-1.5 rounded text-[11px] outline-none font-mono"
                      style={{ background: '#0e1520', border: '1px solid #1a2030', color: '#c8d8e8' }}
                      placeholder={f.placeholder}
                      value={(form as any)[f.key]}
                      onChange={e => setForm(p => ({ ...p, [f.key]: e.target.value }))}
                    />
                  </div>
                ))}

                <div>
                  <label className="block text-[9px] font-mono uppercase mb-1" style={{ color: '#3a5060' }}>Document Type</label>
                  <select
                    className="w-full px-2.5 py-1.5 rounded text-[11px] outline-none font-mono"
                    style={{ background: '#0e1520', border: '1px solid #1a2030', color: '#c8d8e8' }}
                    value={form.type}
                    onChange={e => setForm(p => ({ ...p, type: e.target.value }))}
                    required
                  >
                    <option value="">Select type...</option>
                    {DOC_TYPES.map(t => <option key={t}>{t}</option>)}
                  </select>
                </div>

                <div>
                  <label className="block text-[9px] font-mono uppercase mb-1" style={{ color: '#3a5060' }}>File Upload</label>
                  <div
                    className="w-full rounded flex flex-col items-center justify-center py-6 cursor-pointer"
                    style={{ background: '#0e1520', border: '2px dashed #1a2030', color: '#6a8298' }}
                  >
                    <Upload size={20} className="mb-2" />
                    <span className="text-[10px] font-mono">Click to browse or drag & drop</span>
                    <span className="text-[9px] font-mono mt-1" style={{ color: '#3a5060' }}>PDF, JPG, PNG — max 10 MB</span>
                  </div>
                </div>

                <div>
                  <label className="block text-[9px] font-mono uppercase mb-1" style={{ color: '#3a5060' }}>Remarks</label>
                  <textarea
                    className="w-full px-2.5 py-1.5 rounded text-[11px] outline-none font-mono resize-none"
                    style={{ background: '#0e1520', border: '1px solid #1a2030', color: '#c8d8e8' }}
                    rows={3}
                    placeholder="Optional notes..."
                    value={form.remarks}
                    onChange={e => setForm(p => ({ ...p, remarks: e.target.value }))}
                  />
                </div>

                <div className="flex gap-2 pt-2">
                  <button type="button" onClick={() => setShowUploadForm(false)} className="flex-1 py-1.5 text-[10px] font-mono rounded" style={{ background: '#1a2030', color: '#6a8298' }}>Cancel</button>
                  <button type="submit" className="flex-1 py-1.5 text-[10px] font-mono rounded font-bold" style={{ background: '#1c9be8', color: '#fff' }}>Submit</button>
                </div>
              </form>
            ) : selected && (
              <div className="p-5 space-y-4">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[11px] font-semibold" style={{ color: '#c8d8e8' }}>Document Detail</span>
                  <button onClick={() => setSelected(null)} className="text-[10px] font-mono" style={{ color: '#6a8298' }}>✕</button>
                </div>
                <div className="flex items-center justify-center w-full py-8 rounded" style={{ background: '#0e1520', border: '1px solid #1a2030' }}>
                  <FileText size={40} style={{ color: '#3a5060' }} />
                </div>
                {[
                  { label: 'Document ID', value: selected.id },
                  { label: 'Loan ID', value: selected.loanId },
                  { label: 'Borrower', value: selected.borrower },
                  { label: 'Document Type', value: selected.type },
                  { label: 'Status', value: selected.status },
                  { label: 'Uploaded By', value: selected.uploadedBy },
                  { label: 'Upload Date', value: selected.uploadedOn },
                  { label: 'File Size', value: selected.size },
                  { label: 'Remarks', value: selected.remarks || '—' },
                ].map(f => (
                  <div key={f.label}>
                    <div className="text-[9px] font-mono uppercase" style={{ color: '#3a5060' }}>{f.label}</div>
                    <div className="text-[10px] mt-0.5" style={{ color: '#c8d8e8' }}>{f.value}</div>
                  </div>
                ))}
                <div className="pt-2 flex gap-2">
                  <button className="flex-1 py-1.5 text-[9px] font-mono rounded font-bold flex items-center justify-center gap-1" style={{ background: '#22c55e', color: '#000' }}>
                    <CheckCircle size={11} /> Verify
                  </button>
                  <button className="flex-1 py-1.5 text-[9px] font-mono rounded flex items-center justify-center gap-1" style={{ background: '#f0455f18', color: '#f0455f', border: '1px solid #f0455f44' }}>
                    <XCircle size={11} /> Reject
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      <div className="px-6 py-2 flex items-center justify-between" style={{ borderTop: '1px solid #1a2030' }}>
        <span className="text-[10px] font-mono" style={{ color: '#3a5060' }}>
          Showing {filtered.length} of {docs.length} documents
        </span>
        <span className="text-[10px] font-mono" style={{ color: '#22c55e' }}>
          ● DMS Storage: 245.3 MB / 10 GB used
        </span>
      </div>
    </div>
  )
}
