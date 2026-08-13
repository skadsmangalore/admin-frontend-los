import { LayoutDashboard,  
  BarChart3, Users, FileText, Settings, Shield, 
  CreditCard, Briefcase, FileSignature, Landmark,
  FolderOpen, UserCheck, Activity, Calculator,
  CheckCircle, FileKey, History, FileOutput, ShieldCheck
} from 'lucide-react'
import type { Screen } from '../types'

const modules = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'customer-management', label: 'Customer Management', icon: Users },
  { id: 'kyc-ckyc', label: 'KYC & CKYC', icon: UserCheck },
  { id: 'loan-product-master', label: 'Loan Product Master', icon: Briefcase },
  { id: 'loan-application', label: 'Loan Application', icon: FileText },
  { id: 'document-management', label: 'Document Management (DMS)', icon: FolderOpen },
  { id: 'credit-bureau-integration', label: 'Credit Bureau Integration', icon: Activity },
  { id: 'ai-underwriting', label: 'AI-Based Underwriting', icon: Shield },
  { id: 'eligibility-calculator', label: 'Eligibility Calculator', icon: Calculator },
  { id: 'loan-approval-workflow', label: 'Loan Approval Workflow', icon: CheckCircle },
  { id: 'sanction-letter', label: 'Sanction Letter Generation', icon: FileKey },
  { id: 'loan-agreement', label: 'Loan Agreement', icon: FileSignature },
  { id: 'disbursement', label: 'Disbursement', icon: Landmark },
  { id: 'repayment-schedule', label: 'Repayment Schedule', icon: CreditCard },
  { id: 'audit-trail', label: 'Audit Trail', icon: History },
  { id: 'reports-mis', label: 'Reports & MIS', icon: FileOutput },
  { id: 'user-role-management', label: 'User & Role Management', icon: ShieldCheck },
]

export default function Sidebar({ active, onNavigate }: { active: Screen | 'dashboard', onNavigate: (s: Screen | 'dashboard') => void }) {
  return (
    <div
      style={{
        width: 260,
        background: '#0d1017',
        borderRight: '1px solid #1a2333',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      <div
        className="flex items-center gap-2"
        style={{ height: 60, padding: '0 24px', borderBottom: '1px solid #1a2333' }}
        onClick={() => onNavigate('dashboard')}
      >
        <div style={{ width: 24, height: 24, background: '#1c9be8', borderRadius: 4, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <Landmark size={14} color="#fff" />
        </div>
        <span className="font-semibold text-[13px] text-white" style={{ fontFamily: 'var(--font-sans)', cursor: 'pointer' }}>
          Loan Origination System (LOS)
        </span>
      </div>

      <div className="flex-1 overflow-y-auto" style={{ padding: '16px 12px' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          {modules.map((m) => {
            const isActive = active === m.id
            const Icon = m.icon
            return (
              <button
                key={m.id}
                onClick={() => onNavigate(m.id as Screen)}
                className="flex items-center gap-3 w-full text-left"
                style={{
                  padding: '8px 12px',
                  borderRadius: 6,
                  background: isActive ? '#1a2333' : 'transparent',
                  color: isActive ? '#fff' : '#698199',
                  transition: 'all 0.15s ease',
                }}
              >
                <Icon size={16} />
                <span className="font-medium text-[12px]">{m.label}</span>
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}
