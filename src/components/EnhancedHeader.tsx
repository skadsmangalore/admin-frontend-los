import { useState } from 'react'
import type { Screen } from '../types'
import { ChevronDown, LogOut, Settings, Lock, Menu } from 'lucide-react'

const TITLES: Record<Screen, { title: string; sub: string }> = {
  dashboard: { title: 'Dashboard', sub: 'Portfolio overview and key metrics' },
  'customer-creation': { title: 'Customer Creation', sub: 'Register new individual and organisation customers' },
  'onboarding-requests': { title: 'Onboarding Requests', sub: 'Customers awaiting KYC completion and activation' },
  'customer-details': { title: 'Customer Details', sub: 'Search, profiles, and full customer 360 view' },
  'branch-management': { title: 'Branch Management', sub: 'Manage bank branches and branch details' },
  'loan-product-master': { title: 'Loan Product Master', sub: 'Products, eligibility rules, and EMI calculator' },
  'loan-application': { title: 'Loan Applications', sub: 'Application processing and origination pipeline' },
  'document-management': { title: 'Document Management', sub: 'DMS integration and document tracking' },
  'kyc-ekyc': { title: 'KYC & EKYC', sub: 'Verification workflows and document tracking' },
  'credit-bureau-integration': { title: 'Credit Bureau Integration', sub: 'Bureau API status and score retrieval' },
  'ai-underwriting': { title: 'AI-Based Underwriting', sub: 'Automated risk assessment and decisioning' },
  'eligibility-calculator': { title: 'Eligibility Calculator', sub: 'Loan eligibility computation engine' },
  'loan-approval-workflow': { title: 'Loan Approval Workflow', sub: 'Multi-level approvals and SLA tracking' },
  'sanction-letter': { title: 'Sanction Letter Generation', sub: 'Template-driven letter generation' },
  'loan-agreement': { title: 'Loan Agreement', sub: 'Agreement generation and e-sign' },
  'disbursement': { title: 'Loan Disbursement', sub: 'Disbursement schedules and activations' },
  'repayment-schedule': { title: 'Repayment Schedule', sub: 'EMI schedules and repayment tracking' },
  'audit-trail': { title: 'Audit Trail', sub: 'Immutable activity log and compliance' },
  'reports-mis': { title: 'Reports & MIS', sub: 'Analytics, portfolio reports, and dashboards' },
  'user-role-management': { title: 'User & Role Management', sub: 'User accounts, roles, and permissions' },
}

interface EnhancedHeaderProps {
  screen: Screen
  currentUser?: {
    id: string
    name: string
    email: string
    role: string
  }
  onLogout?: () => void
  onChangePassword?: () => void
  onProfile?: () => void
  /** Hamburger toggle — shown only below the `lg` breakpoint, wired to the Sidebar drawer. */
  onToggleSidebar?: () => void
}

export default function EnhancedHeader({
  screen,
  currentUser,
  onLogout,
  onChangePassword,
  onProfile,
  onToggleSidebar,
}: EnhancedHeaderProps) {
  const [userMenuOpen, setUserMenuOpen] = useState(false)
  const t = TITLES[screen] ?? { title: screen, sub: '' }
  const now = new Date().toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })

  function handleLogoutClick() {
    setUserMenuOpen(false)
    if (onLogout) {
      // Show confirmation dialog
      const confirmed = window.confirm('Are you sure you want to log out?')
      if (confirmed) {
        // Log audit entry
        console.log('AUDIT: USER_LOGOUT', {
          userId: currentUser?.id,
          email: currentUser?.email,
          timestamp: new Date().toISOString(),
        })
        onLogout()
      }
    }
  }

  function handleChangePassword() {
    setUserMenuOpen(false)
    if (onChangePassword) {
      console.log('ACTION: CHANGE_PASSWORD_CLICKED', {
        userId: currentUser?.id,
        timestamp: new Date().toISOString(),
      })
      onChangePassword()
    }
  }

  function handleProfile() {
    setUserMenuOpen(false)
    if (onProfile) {
      console.log('ACTION: PROFILE_CLICKED', {
        userId: currentUser?.id,
        timestamp: new Date().toISOString(),
      })
      onProfile()
    }
  }

  return (
    <header
      className="flex items-center justify-between px-4 sm:px-6 py-3 relative"
      style={{ borderBottom: '1px solid #1a2030', background: '#08090d' }}
    >
      <div className="flex items-center gap-3 min-w-0">
        {/* Hamburger — mobile/tablet only, toggles the Sidebar drawer */}
        <button
          onClick={onToggleSidebar}
          className="lg:hidden flex items-center justify-center flex-shrink-0 hover:bg-[#0e1520] transition-all"
          style={{ width: 30, height: 30, borderRadius: 6, border: '1px solid #1a2030', color: '#c8d8e8' }}
          aria-label="Open menu"
        >
          <Menu size={16} />
        </button>
        <div className="min-w-0">
          <h1 className="text-sm font-semibold truncate" style={{ color: '#c8d8e8', fontFamily: 'var(--font-display)' }}>
            {t.title}
          </h1>
          <p className="text-[10px] font-mono mt-0.5 truncate hidden sm:block" style={{ color: '#3a5060' }}>{t.sub}</p>
        </div>
      </div>

      <div className="flex items-center gap-2 sm:gap-4">
        {/* Search bar */}
        {/* <div
          className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded text-[10px] font-mono"
          style={{ background: '#0e1520', border: '1px solid #1a2030', color: '#3a5060' }}
        >
          <span>⌕</span>
          <span>Search... ⌘K</span>
        </div> */}

        {/* Status indicator */}
        <div className="hidden sm:flex items-center gap-2">
          <div
            className="text-[10px] font-mono px-2 py-1 rounded"
            style={{ background: '#1a3a1a', color: '#22c55e', border: '1px solid #22c55e30' }}
          >
            ● LIVE
          </div>
          <span className="text-[10px] font-mono" style={{ color: '#3a5060' }}>{now}</span>
        </div>

        {/* Notification button */}
        <button
          className="hidden sm:flex w-7 h-7 rounded items-center justify-center text-xs transition-all hover:bg-[#0a1520]"
          style={{ background: '#0e1520', border: '1px solid #1a2030', color: '#6a8298' }}
          title="Notifications"
        >
          🔔
        </button>

        {/* User menu dropdown */}
        <div className="relative">
          <button
            onClick={() => setUserMenuOpen(!userMenuOpen)}
            className="flex items-center gap-2 px-3 py-1.5 rounded text-[11px] font-mono transition-all"
            style={{
              background: userMenuOpen ? '#1a2030' : '#0e1520',
              border: '1px solid #1a2030',
              color: '#c8d8e8',
            }}
            title={currentUser ? `${currentUser.name} (${currentUser.role})` : 'User'}
          >
            <div className="w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold"
              style={{ background: '#1c9be8', color: '#fff' }}>
              {currentUser?.name?.charAt(0) ?? 'U'}
            </div>
            <span className="hidden sm:inline">{currentUser?.name ?? 'User'}</span>
            <ChevronDown size={14} className="opacity-60" />
          </button>

          {/* User menu dropdown panel */}
          {userMenuOpen && (
            <div
              className="absolute top-full right-0 mt-1 w-56 rounded-md border z-50"
              style={{
                background: '#0d1017',
                border: '1px solid #1a2333',
                boxShadow: '0 4px 16px rgba(0, 0, 0, 0.5)',
              }}
            >
              {/* User info header */}
              <div className="px-4 py-3 border-b" style={{ borderColor: '#1a2030' }}>
                <div className="text-[11px] font-semibold" style={{ color: '#c8d8e8' }}>
                  {currentUser?.name ?? 'User'}
                </div>
                <div className="text-[9px] font-mono mt-1" style={{ color: '#3a5060' }}>
                  {currentUser?.email ?? 'user@bank.com'}
                </div>
                <div className="text-[9px] font-mono mt-0.5" style={{ color: '#698199' }}>
                  Role: {currentUser?.role ?? 'Staff'}
                </div>
              </div>

              {/* Menu items */}
              <div className="py-2">
                {/* Profile settings */}
                <button
                  onClick={handleProfile}
                  className="w-full flex items-center gap-3 px-4 py-2 text-[11px] font-mono text-left hover:bg-[#1a2030] transition-colors"
                  style={{ color: '#c8d8e8' }}
                >
                  <Settings size={14} />
                  <span>Profile Settings</span>
                </button>

                {/* Change password */}
                {/* <button
                  onClick={handleChangePassword}
                  className="w-full flex items-center gap-3 px-4 py-2 text-[11px] font-mono text-left hover:bg-[#1a2030] transition-colors"
                  style={{ color: '#c8d8e8' }}
                >
                  <Lock size={14} />
                  <span>Change Password</span>
                </button> */}

                {/* Divider */}
                <div className="my-1" style={{ borderTop: '1px solid #1a2030' }} />

                {/* Logout */}
                <button
                  onClick={handleLogoutClick}
                  className="w-full flex items-center gap-3 px-4 py-2 text-[11px] font-mono text-left hover:bg-[#f0455f18] transition-colors"
                  style={{ color: '#f0455f' }}
                  title="Sign out of Loan Origination System"
                >
                  <LogOut size={14} />
                  <span>Logout</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Click outside to close menu */}
      {userMenuOpen && (
        <div
          className="fixed inset-0 z-40"
          onClick={() => setUserMenuOpen(false)}
        />
      )}
    </header>
  )
}
