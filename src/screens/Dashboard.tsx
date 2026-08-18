import {
  FileText,
  Clock,
  FileSearch,
  CheckCircle,
  XCircle,
  TrendingUp,
  ChevronRight,
  CreditCard,
  ShieldCheck,
  Users,
  UserCheck,
  Briefcase,
  FolderOpen,
  Activity,
  Shield,
  Calculator,
  FileKey,
  FileSignature,
  Landmark,
  FileOutput,
  History,
} from 'lucide-react'

import type { Screen } from '../types'

const stats = [
  {
    id: 'submitted',
    label: 'Submitted',
    value: '142',
    icon: FileText,
    color: '#3b82f6',
    change: '+12%',
  },
  {
    id: 'under-review',
    label: 'Under Review',
    value: '56',
    icon: Clock,
    color: '#f59e0b',
    change: '+5%',
  },
  {
    id: 'appraised',
    label: 'Appraised',
    value: '38',
    icon: FileSearch,
    color: '#8b5cf6',
    change: '-2%',
  },
  {
    id: 'approved',
    label: 'Approved',
    value: '89',
    icon: CheckCircle,
    color: '#10b981',
    change: '+18%',
  },
  {
    id: 'rejected',
    label: 'Rejected',
    value: '12',
    icon: XCircle,
    color: '#ef4444',
    change: '-1%',
  },
]

const modules = [
  {
    id: 'customer-management',
    label: 'Customer Management',
    Description: 'Manage customer profiles, onboarding and details',
    icon: Users,
    color: '#3b82f6',
  },
  {
    id: 'kyc-ckyc',
    label: 'KYC & CKYC',
    Description: 'Verify customer identity and KYC compliance',
    icon: UserCheck,
    color: '#3b82f6',
  },
  {
    id: 'loan-product-master',
    label: 'Loan Product Master',
    Description: 'Manage loan products, rates and configurations',
    icon: Briefcase,
    color: '#3b82f6',
  },
  {
    id: 'loan-application',
    label: 'Loan Application',
    Description: 'Create, process and track loan applications',
    icon: FileText,
    color: '#3b82f6',
  },
  {
    id: 'document-management',
    label: 'Document Management (DMS)',
    Description: 'Upload, verify and manage loan documents',
    icon: FolderOpen,
    color: '#3b82f6',
  },
  {
    id: 'credit-bureau-integration',
    label: 'Credit Bureau Integration',
    Description: 'Check credit history and bureau information',
    icon: Activity,
    color: '#3b82f6',
  },
  {
    id: 'ai-underwriting',
    label: 'AI-Based Underwriting',
    Description: 'AI-powered credit risk assessment and analysis',
    icon: Shield,
    color: '#3b82f6',
  },
  {
    id: 'eligibility-calculator',
    label: 'Eligibility Calculator',
    Description: 'Calculate loan eligibility and repayment capacity',
    icon: Calculator,
    color: '#3b82f6',
  },
  {
    id: 'loan-approval-workflow',
    label: 'Loan Approval Workflow',
    Description: 'Review and manage loan approval decisions',
    icon: CheckCircle,
    color: '#3b82f6',
  },
  {
    id: 'sanction-letter',
    label: 'Sanction Letter Generation',
    Description: 'Generate and manage loan sanction letters',
    icon: FileKey,
    color: '#3b82f6',
  },
  {
    id: 'loan-agreement',
    label: 'Loan Agreement',
    Description: 'Prepare and manage loan agreements',
    icon: FileSignature,
    color: '#3b82f6',
  },
  {
    id: 'disbursement',
    label: 'Disbursement',
    Description: 'Process and track approved loan disbursements',
    icon: Landmark,
    color: '#3b82f6',
  },
  {
    id: 'repayment-schedule',
    label: 'Repayment Schedule',
    Description: 'Generate and manage loan repayment schedules',
    icon: CreditCard,
    color: '#3b82f6',
  },
  {
    id: 'audit-trail',
    label: 'Audit Trail',
    Description: 'Track system activities and user actions',
    icon: History,
    color: '#3b82f6',
  },
  {
    id: 'reports-mis',
    label: 'Reports & MIS',
    Description: 'Generate loan reports and management information',
    icon: FileOutput,
    color: '#3b82f6',
  },
  {
    id: 'user-role-management',
    label: 'User & Role Management',
    Description: 'Manage users, roles and system permissions',
    icon: ShieldCheck,
    color: '#3b82f6',
  },
]

const recentApplications = [
  {
    id: 'APP-2023-8901',
    name: 'Ravi Kumar',
    product: 'Home Loan',
    amount: '₹4,500,000',
    status: 'Submitted',
    date: 'Oct 12',
  },
  {
    id: 'APP-2023-8902',
    name: 'Priya Sharma',
    product: 'Personal Loan',
    amount: '₹500,000',
    status: 'Under Review',
    date: 'Oct 12',
  },
  {
    id: 'APP-2023-8903',
    name: 'Amit Patel',
    product: 'Business Loan',
    amount: '₹2,000,000',
    status: 'Appraised',
    date: 'Oct 11',
  },
  {
    id: 'APP-2023-8904',
    name: 'Neha Gupta',
    product: 'Auto Loan',
    amount: '₹800,000',
    status: 'Approved',
    date: 'Oct 10',
  },
  {
    id: 'APP-2023-8905',
    name: 'Vikram Singh',
    product: 'Personal Loan',
    amount: '₹300,000',
    status: 'Rejected',
    date: 'Oct 10',
  },
]

interface DashboardProps {
  onNavigate: (screen: Screen | 'dashboard') => void
}

export default function Dashboard({ onNavigate }: DashboardProps) {
  return (
    <div className="p-6 max-w-[1600px] mx-auto w-full flex flex-col gap-6">

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-white mb-1">
            Dashboard
          </h1>

          <p className="text-sm text-[#8c9bab]">
            Overview of your loan origination activities
          </p>
        </div>

        <button className="flex items-center gap-2 bg-[#1c9be8] text-white px-4 py-2 rounded text-sm font-medium hover:bg-[#1580c4]">
          <TrendingUp size={16} />
          Generate Report
        </button>
      </div>

      {/* Statistics */}
       <div className="mb-6 rounded-2xl border border-[#1d2733] bg-[#10141c] p-6 shadow-lg">
      <div className="grid grid-cols-5 gap-4">
        {stats.map((stat) => {
          const Icon = stat.icon
          const isPositive = stat.change.startsWith('+')

          return (
            <div
              key={stat.id}
              className="bg-[#0d1017] border border-[#1a2333] rounded-lg p-4 flex flex-col gap-3"
            >
              <div className="flex justify-between items-start">

                <div
                  className="w-10 h-10 rounded flex items-center justify-center"
                  style={{
                    background: `${stat.color}1a`,
                  }}
                >
                  <Icon size={20} color={stat.color} />
                </div>

                <div
                  className={`text-xs font-medium px-2 py-1 rounded ${
                    isPositive
                      ? 'bg-green-500/10 text-green-500'
                      : 'bg-red-500/10 text-red-500'
                  }`}
                >
                  {stat.change}
                </div>

              </div>

              <div>
                <div className="text-[#8c9bab] text-sm mb-1">
                  {stat.label}
                </div>

                <div className="text-2xl font-semibold text-white">
                  {stat.value}
                </div>
              </div>
            </div>
          )
        })}
      </div>
      </div>

      {/* Modules */}
   <div className="mb-6 rounded-2xl border border-[#1d2733] bg-[#10141c] p-6 shadow-lg">
      <div className="grid grid-cols-4 gap-4">
        {modules.map((item) => {
          const Icon = item.icon

          return (
            <button
              key={item.id}
              type="button"
              onClick={() =>
                onNavigate(item.id as Screen)
              }
              className="group bg-[#0d1017] border border-[#1a2333] rounded-lg p-6 flex flex-col gap-3 cursor-pointer text-left hover:bg-[#273344] transition-colors"
            >

              {/* Icon */}
              <div className="flex items-center justify-center">
                <div
                  className="w-10 h-10 rounded flex items-center justify-center"
                  style={{
                    background: `${item.color}1a`,
                  }}
                >
                  <Icon size={20} color={item.color} />
                </div>
              </div>

              {/* Text */}
              <div className="w-full">

                <div className="text-[#8c9bab] group-hover:text-white text-center text-md mb-1 transition-colors">
                  {item.label}
                </div>

                <div className="text-[#8c9bab] group-hover:text-white text-center text-xs transition-colors">
                  {item.Description}
                </div>

              </div>

            </button>
          )
        })}
      </div>
      </div>

      {/* Recent Applications */}
      <div className="bg-[#0d1017] border border-[#1a2333] rounded-lg flex flex-col mt-4">

        <div className="flex items-center justify-between p-4 border-b border-[#1a2333]">

          <h2 className="text-base font-semibold text-white">
            Recent Applications
          </h2>

          <button className="text-[#1c9be8] text-sm hover:underline flex items-center gap-1">
            View All
            <ChevronRight size={14} />
          </button>

        </div>

        <div className="overflow-x-auto">

          <table className="w-full text-left border-collapse">

            <thead>
              <tr className="bg-[#121620] border-b border-[#1a2333]">

                <th className="px-4 py-3 text-xs font-medium text-[#8c9bab]">
                  Application ID
                </th>

                <th className="px-4 py-3 text-xs font-medium text-[#8c9bab]">
                  Applicant Name
                </th>

                <th className="px-4 py-3 text-xs font-medium text-[#8c9bab]">
                  Product
                </th>

                <th className="px-4 py-3 text-xs font-medium text-[#8c9bab]">
                  Amount
                </th>

                <th className="px-4 py-3 text-xs font-medium text-[#8c9bab]">
                  Status
                </th>

                <th className="px-4 py-3 text-xs font-medium text-[#8c9bab]">
                  Date
                </th>

              </tr>
            </thead>

            <tbody>
              {recentApplications.map((app) => (
                <tr
                  key={app.id}
                  className="border-b border-[#1a2333] hover:bg-[#121620]/50"
                >

                  <td className="px-4 py-3 text-sm text-white">
                    {app.id}
                  </td>

                  <td className="px-4 py-3 text-sm text-white">
                    {app.name}
                  </td>

                  <td className="px-4 py-3 text-sm text-[#8c9bab]">
                    {app.product}
                  </td>

                  <td className="px-4 py-3 text-sm text-white font-medium">
                    {app.amount}
                  </td>

                  <td className="px-4 py-3 text-sm">

                    <span
                      className={`px-2.5 py-1 rounded-full text-xs font-medium
                        ${
                          app.status === 'Submitted'
                            ? 'bg-blue-500/10 text-blue-500'
                            : ''
                        }
                        ${
                          app.status === 'Under Review'
                            ? 'bg-amber-500/10 text-amber-500'
                            : ''
                        }
                        ${
                          app.status === 'Appraised'
                            ? 'bg-purple-500/10 text-purple-500'
                            : ''
                        }
                        ${
                          app.status === 'Approved'
                            ? 'bg-green-500/10 text-green-500'
                            : ''
                        }
                        ${
                          app.status === 'Rejected'
                            ? 'bg-red-500/10 text-red-500'
                            : ''
                        }
                      `}
                    >
                      {app.status}
                    </span>

                  </td>

                  <td className="px-4 py-3 text-sm text-[#8c9bab]">
                    {app.date}
                  </td>

                </tr>
              ))}
            </tbody>

          </table>

        </div>
      </div>

    </div>
  )
}