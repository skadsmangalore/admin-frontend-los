import { useState } from "react";
import {
  LayoutDashboard,
  Users,
  FileText,
  Shield,
  CreditCard,
  Briefcase,
  FileSignature,
  Landmark,
  Banknote,
  FolderOpen,
  UserCheck,
  Activity,
  Calculator,
  CheckCircle,
  FileKey,
  History,
  FileOutput,
  ShieldCheck,
  UserPlus,
  Inbox,
  IdCard,
  ChevronDown,
  ChevronRight,
  X,
} from "lucide-react";
import type { Screen } from "../types";

const CUSTOMER_MANAGEMENT_SCREENS: Screen[] = [
  "customer-creation",
  "onboarding-requests",
  "customer-details",
];

const customerManagementGroup = {
  id: "customer-management-group",
  label: "Customer Management",
  icon: Users,
  children: [
    {
      id: "customer-creation" as Screen,
      label: "Customer Creation",
      icon: UserPlus,
    },
    {
      id: "onboarding-requests" as Screen,
      label: "Onboarding Requests",
      icon: Inbox,
    },
    {
      id: "customer-details" as Screen,
      label: "Customer Details",
      icon: IdCard,
    },
  ],
};

const modules = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "branch-management", label: "Branch Management", icon: Landmark },
  customerManagementGroup,
  { id: "kyc-ekyc", label: "KYC & EKYC", icon: UserCheck },
  { id: "loan-product-master", label: "Loan Product Master", icon: Briefcase },
  { id: "loan-application", label: "Loan Application", icon: FileText },
  {
    id: "document-management",
    label: "Document Management (DMS)",
    icon: FolderOpen,
  },
  {
    id: "credit-bureau-integration",
    label: "Credit Bureau Integration",
    icon: Activity,
  },
  { id: "ai-underwriting", label: "AI-Based Underwriting", icon: Shield },
  {
    id: "eligibility-calculator",
    label: "Eligibility Calculator",
    icon: Calculator,
  },
  {
    id: "loan-approval-workflow",
    label: "Loan Approval Workflow",
    icon: CheckCircle,
  },
  { id: "sanction-letter", label: "Sanction Letter Generation", icon: FileKey },
  { id: "loan-agreement", label: "Loan Agreement", icon: FileSignature },
  { id: "disbursement", label: "Disbursement", icon: Banknote },
  { id: "repayment-schedule", label: "Repayment Schedule", icon: CreditCard },
  { id: "audit-trail", label: "Audit Trail", icon: History },
  { id: "reports-mis", label: "Reports & MIS", icon: FileOutput },
  {
    id: "user-role-management",
    label: "User & Role Management",
    icon: ShieldCheck,
  },
];

interface SidebarProps {
  active: Screen | "dashboard";
  onNavigate: (s: Screen | "dashboard") => void;
  /** Mobile/tablet drawer state — ignored (sidebar always visible) at lg+ widths. */
  isOpen?: boolean;
  onClose?: () => void;
}

export default function Sidebar({
  active,
  onNavigate,
  isOpen = false,
  onClose,
}: SidebarProps) {
  const isInCustomerManagement = CUSTOMER_MANAGEMENT_SCREENS.includes(
    active as Screen,
  );
  const [customerGroupOpen, setCustomerGroupOpen] = useState(
    isInCustomerManagement,
  );

  // Below the `lg` breakpoint (mobile/tablet — phones and most tablets in
  // portrait) the sidebar becomes an off-canvas drawer that slides in over
  // the content and is toggled by the hamburger button in the header; at
  // `lg` and above it's always visible as a static column, same as before.
  function handleNavigate(s: Screen | "dashboard") {
    onNavigate(s);
    onClose?.();
  }

  return (
    <>
      {/* Backdrop — mobile/tablet only, closes the drawer on tap outside it */}
      {isOpen && (
        <div
          className="fixed inset-0 z-30 lg:hidden"
          style={{ background: "rgba(0,0,0,0.5)" }}
          onClick={onClose}
        />
      )}

      <div
        className={`fixed inset-y-0 left-0 z-40 w-[260px] transform transition-transform duration-200 ease-in-out lg:static lg:z-auto lg:translate-x-0 ${
          isOpen ? "translate-x-0" : "-translate-x-full"
        }`}
        style={{
          background: "#0d1017",
          borderRight: "1px solid #1a2333",
          display: "flex",
          flexDirection: "column",
        }}
      >
        <div
          className="flex items-center justify-between gap-2"
          style={{
            height: 60,
            padding: "0 24px",
            borderBottom: "1px solid #1a2333",
          }}
        >
          <div
            className="flex items-center gap-2"
            style={{ cursor: "pointer" }}
            onClick={() => handleNavigate("dashboard")}
          >
            <div
              style={{
                width: 24,
                height: 24,
                background: "#1c9be8",
                borderRadius: 4,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Landmark size={14} color="#fff" />
            </div>
            <span
              className="font-semibold text-[13px] text-white"
              style={{ fontFamily: "var(--font-sans)" }}
            >
              Loan Origination System (LOS)
            </span>
          </div>
          {/* Close button — mobile/tablet drawer only */}
          <button
            onClick={onClose}
            className="lg:hidden flex items-center justify-center"
            style={{ width: 28, height: 28, color: "#698199" }}
            aria-label="Close menu"
          >
            <X size={18} />
          </button>
        </div>

        <div
          className="flex-1 overflow-y-auto"
          style={{ padding: "16px 12px" }}
        >
          <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
            {/* Dashboard */}
            {(() => {
              const m = modules[0];
              const isActive = active === m.id;
              const Icon = m.icon;

              return (
                <button
                  key={m.id}
                  onClick={() => handleNavigate(m.id as Screen)}
                  className="flex items-center gap-3 w-full text-left"
                  style={{
                    padding: "8px 12px",
                    borderRadius: 6,
                    background: isActive ? "#1A2333" : "transparent",
                    color: isActive ? "#fff" : "#698199",
                    transition: "all 0.15s ease",
                  }}
                >
                  <Icon size={16} />
                  <span className="font-medium text-[12px]">{m.label}</span>
                </button>
              );
            })()}

            {/* Branch Management */}
            {(() => {
              const m = modules[1];
              const isActive = active === m.id;
              const Icon = m.icon;

              return (
                <button
                  key={m.id}
                  onClick={() => handleNavigate(m.id as Screen)}
                  className="flex items-center gap-3 w-full text-left"
                  style={{
                    padding: "8px 12px",
                    borderRadius: 6,
                    background: isActive ? "#1A2333" : "transparent",
                    color: isActive ? "#fff" : "#698199",
                    transition: "all 0.15s ease",
                  }}
                >
                  <Icon size={16} />
                  <span className="font-medium text-[12px]">{m.label}</span>
                </button>
              );
            })()}

            {/* Customer Management */}
            <div>
              <button
                onClick={() => setCustomerGroupOpen((v) => !v)}
                className="flex items-center gap-3 w-full text-left"
                style={{
                  padding: "8px 12px",
                  borderRadius: 6,
                  background: isInCustomerManagement
                    ? "#1A2333"
                    : "transparent",
                  color: isInCustomerManagement ? "#fff" : "#698199",
                  transition: "all 0.15s ease",
                }}
              >
                <customerManagementGroup.icon size={16} />

                <span className="font-medium text-[12px] flex-1">
                  {customerManagementGroup.label}
                </span>

                {customerGroupOpen ? (
                  <ChevronDown size={14} />
                ) : (
                  <ChevronRight size={14} />
                )}
              </button>

              {customerGroupOpen && (
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: 2,
                    marginTop: 2,
                    paddingLeft: 14,
                  }}
                >
                  {customerManagementGroup.children.map((child) => {
                    const isActive = active === child.id;
                    const ChildIcon = child.icon;

                    return (
                      <button
                        key={child.id}
                        onClick={() => handleNavigate(child.id)}
                        className="flex items-center gap-3 w-full text-left"
                        style={{
                          padding: "7px 12px",
                          borderRadius: 6,
                          background: isActive ? "#1A2333" : "transparent",
                          color: isActive ? "#fff" : "#5C7188",
                          borderLeft: "1px solid #1A2333",
                          transition: "all 0.15s ease",
                        }}
                      >
                        <ChildIcon size={14} />

                        <span className="font-medium text-[11.5px]">
                          {child.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Remaining Modules */}
            {modules.slice(3).map((m) => {
              const isActive = active === m.id;
              const Icon = m.icon;

              return (
                <button
                  key={m.id}
                  onClick={() => handleNavigate(m.id as Screen)}
                  className="flex items-center gap-3 w-full text-left"
                  style={{
                    padding: "8px 12px",
                    borderRadius: 6,
                    background: isActive ? "#1A2333" : "transparent",
                    color: isActive ? "#fff" : "#698199",
                    transition: "all 0.15s ease",
                  }}
                >
                  <Icon size={16} />

                  <span className="font-medium text-[12px]">{m.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </>
  );
}
