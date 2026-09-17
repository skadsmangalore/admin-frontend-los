import { useState, useEffect } from "react";
import type { Screen, AuthSession } from "./types";

import Sidebar from "./components/Sidebar";
import EnhancedHeader from "./components/EnhancedHeader";

import Dashboard from "./screens/Dashboard";
import CustomerCreation from "./screens/customer/CustomerCreation";
import OnboardingRequests from "./screens/customer/OnboardingRequests";
import CustomerDetails from "./screens/customer/CustomerDetails";
import KYCScreen from "./screens/KYC-eKYC/KYC";
import LoanProducts from "./screens/loanProductMaster/LoanProducts";
import LoanApplications from "./screens/LoanApplications";
import Approvals from "./screens/Approvals";
import Sanction from "./screens/Sanction";
import Disbursement from "./screens/Disbursement";
import MISReports from "./screens/MISReports";
import Users from "./screens/Users";
import AuditTrail from "./screens/AuditTrail";
import CBSIntegration from "./screens/CBSIntegration";

import Landing from "./screens/Landing";
import EnhancedAuth from "./screens/EnhancedAuth";
import PasswordResetScreen from "./screens/PasswordResetScreen";
import AdminSignup from "./screens/AdminSignup";
import type { AdminAuthResponse } from "./screens/customer/api/adminAuthApi";

import DocumentManagement from "./screens/DocumentManagement";
import AIUnderwriting from "./screens/AIUnderwriting";
import EligibilityCalculator from "./screens/EligibilityCalculator";
import LoanAgreement from "./screens/LoanAgreement";
import RepaymentSchedule from "./screens/RepaymentSchedule";

import BranchManagement from "./screens/branch-management/BranchManagement";

// ─────────────────────────────────────────────────────────────────────────────
// TYPES
// ─────────────────────────────────────────────────────────────────────────────

interface PrefillCustomer {
  id: string;
  name: string;
  pan: string;
  mobile: string;
  email: string;
}

function getJwtExpiry(token: string): number | null {
  try {
    const payloadPart = token.split(".")[1];
    if (!payloadPart) return null;

    const base64 = payloadPart
      .replace(/-/g, "+")
      .replace(/_/g, "/")
      .padEnd(Math.ceil(payloadPart.length / 4) * 4, "=");
    const payload = JSON.parse(atob(base64)) as { exp?: unknown };

    return typeof payload.exp === "number" ? payload.exp * 1000 : null;
  } catch {
    return null;
  }
}

interface ScreenContentProps {
  screen: Screen | 'dashboard'
  pendingCustomer: PrefillCustomer | null
  onStartNewApplication: (customer: PrefillCustomer) => void
  onConsumeInitialCustomer: () => void
  onNavigate: (screen: Screen | 'dashboard') => void
  pendingCustomerViewId: string | null
  onConsumePendingCustomerViewId: () => void
  onNavigateToCustomerCreation: () => void
  onViewCustomer: (id: string) => void
  customerReturnScreen: Screen | 'dashboard'
  onNavigateToKyc: (customerId: string) => void
  pendingKycCustomerId: string | null
  onConsumePendingKycCustomerId: () => void
}

// ─────────────────────────────────────────────────────────────────────────────
// SCREEN CONTENT ROUTER
// ─────────────────────────────────────────────────────────────────────────────

function ScreenContent({
  screen,
  pendingCustomer,
  onStartNewApplication,
  onConsumeInitialCustomer,
  onNavigate,
  pendingCustomerViewId,
  onConsumePendingCustomerViewId,
  onNavigateToCustomerCreation,
  onViewCustomer,
  customerReturnScreen,
  onNavigateToKyc,
  pendingKycCustomerId,
  onConsumePendingKycCustomerId,
}: ScreenContentProps) {
  switch (screen) {
    // ─────────────────────────────────────────────
    // DASHBOARD
    // ─────────────────────────────────────────────

    case "dashboard":
      return <Dashboard onNavigate={onNavigate} />;

    // ─────────────────────────────────────────────
    // BRANCH MANAGEMENT
    // ─────────────────────────────────────────────

    case "branch-management":
      return <BranchManagement />;

    // ─────────────────────────────────────────────
    // CUSTOMER MANAGEMENT
    // ─────────────────────────────────────────────

    case "customer-creation":
      return (
        <CustomerCreation
          onViewCustomer={onViewCustomer}
          onCreateApplicationFor={onStartNewApplication}
        />
      );

    case 'onboarding-requests':
      return <OnboardingRequests onViewCustomer={onViewCustomer} onNavigateToKyc={onNavigateToKyc} />

    case "customer-details":
      return (
        <CustomerDetails
          initialCustomerId={pendingCustomerViewId}
          onConsumeInitialCustomerId={onConsumePendingCustomerViewId}
          onNavigateToCreation={onNavigateToCustomerCreation}
          onCreateApplicationFor={onStartNewApplication}
          returnScreen={customerReturnScreen}
          onNavigate={onNavigate}
        />
      );

    // ─────────────────────────────────────────────
    // KYC & EKYC
    // ─────────────────────────────────────────────

    case 'kyc-ekyc':
      return <KYCScreen initialCustomerId={pendingKycCustomerId} onConsumeInitialCustomerId={onConsumePendingKycCustomerId} />

    // ─────────────────────────────────────────────
    // LOAN PRODUCT MASTER
    // ─────────────────────────────────────────────

    case "loan-product-master":
      return <LoanProducts />;

    // ─────────────────────────────────────────────
    // LOAN APPLICATION
    // ─────────────────────────────────────────────

    case "loan-application":
      return (
        <LoanApplications
          initialCustomer={pendingCustomer}
          onConsumeInitialCustomer={onConsumeInitialCustomer}
        />
      );

    // ─────────────────────────────────────────────
    // LOAN APPROVAL WORKFLOW
    // ─────────────────────────────────────────────

    case "loan-approval-workflow":
      return <Approvals />;

    // ─────────────────────────────────────────────
    // SANCTION LETTER
    // ─────────────────────────────────────────────

    case "sanction-letter":
      return <Sanction />;

    // ─────────────────────────────────────────────
    // DISBURSEMENT
    // ─────────────────────────────────────────────

    case "disbursement":
      return <Disbursement />;

    // ─────────────────────────────────────────────
    // REPORTS & MIS
    // ─────────────────────────────────────────────

    case "reports-mis":
      return <MISReports />;

    // ─────────────────────────────────────────────
    // USER & ROLE MANAGEMENT
    // ─────────────────────────────────────────────

    case "user-role-management":
      return <Users />;

    // ─────────────────────────────────────────────
    // AUDIT TRAIL
    // ─────────────────────────────────────────────

    case "audit-trail":
      return <AuditTrail />;

    // ─────────────────────────────────────────────
    // CREDIT BUREAU
    // ─────────────────────────────────────────────

    case "credit-bureau-integration":
      return <CBSIntegration />;

    // ─────────────────────────────────────────────
    // DOCUMENT MANAGEMENT
    // ─────────────────────────────────────────────

    case "document-management":
      return <DocumentManagement />;

    // ─────────────────────────────────────────────
    // AI UNDERWRITING
    // ─────────────────────────────────────────────

    case "ai-underwriting":
      return <AIUnderwriting />;

    // ─────────────────────────────────────────────
    // ELIGIBILITY CALCULATOR
    // ─────────────────────────────────────────────

    case "eligibility-calculator":
      return <EligibilityCalculator />;

    // ─────────────────────────────────────────────
    // LOAN AGREEMENT
    // ─────────────────────────────────────────────

    case "loan-agreement":
      return <LoanAgreement />;

    // ─────────────────────────────────────────────
    // REPAYMENT SCHEDULE
    // ─────────────────────────────────────────────

    case "repayment-schedule":
      return <RepaymentSchedule />;

    // ─────────────────────────────────────────────
    // DEFAULT
    // ─────────────────────────────────────────────

    default:
      return (
        <div className="flex items-center justify-center h-full">
          <span className="text-[11px] font-mono" style={{ color: "#3a5060" }}>
            Screen not implemented yet: {screen}
          </span>
        </div>
      );
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// MAIN APP COMPONENT
// ─────────────────────────────────────────────────────────────────────────────

export default function App() {
  // ─────────────────────────────────────────────────────────────────────────────
  // AUTHENTICATION STATE
  // ─────────────────────────────────────────────────────────────────────────────

  const [authState, setAuthState] = useState<
    | "checking"
    | "landing"
    | "staff-login"
    | "admin-login"
    | "admin-signup"
    | "password-reset"
    | "dashboard"
  >("checking");

  const [session, setSession] = useState<AuthSession | null>(null);

  // ─────────────────────────────────────────────────────────────────────────────
  // NAVIGATION STATE
  // ─────────────────────────────────────────────────────────────────────────────

  const [screen, setScreen] = useState<Screen | "dashboard">("dashboard");

  const [pendingCustomer, setPendingCustomer] =
    useState<PrefillCustomer | null>(null);

  const [pendingCustomerViewId, setPendingCustomerViewId] =
    useState<string | null>(null)

  // Customer pre-selected in the KYC module when navigated from Onboarding.
  const [pendingKycCustomerId, setPendingKycCustomerId] =
    useState<string | null>(null)

  // Screen the user was on right before opening a customer's profile, so
  // Customer Details' Back button can return them there (e.g. Onboarding
  // Requests) instead of only ever landing on Customer Details' own list.
  const [customerReturnScreen, setCustomerReturnScreen] = useState<
    Screen | "dashboard"
  >("dashboard");

  // Mobile/tablet sidebar drawer
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // ─────────────────────────────────────────────────────────────────────────────
  // SESSION MANAGEMENT
  // ─────────────────────────────────────────────────────────────────────────────

  // Initialize session from localStorage
  useEffect(() => {
    const savedSession = localStorage.getItem("authSession");

    if (savedSession) {
      try {
        const parsedSession = JSON.parse(savedSession) as AuthSession;

        // The backend JWT is authoritative. Do not restore a session with a
        // missing, malformed, or expired access token.
        const tokenExpiresAt = parsedSession.accessToken
          ? getJwtExpiry(parsedSession.accessToken)
          : null;

        if (tokenExpiresAt && tokenExpiresAt > Date.now()) {
          setSession(parsedSession);
          setAuthState("dashboard");
        } else {
          // Session expired
          localStorage.removeItem("authSession");
          setAuthState("landing");
        }
      } catch (error) {
        console.error("Failed to restore session:", error);
        localStorage.removeItem("authSession");
        setAuthState("landing");
      }
    } else {
      setAuthState("landing");
    }
  }, []);

  useEffect(() => {
    const handleAuthLogout = () => {
      setSession(null);
      setAuthState("landing");
      setScreen("dashboard");
    };

    window.addEventListener("auth:logout", handleAuthLogout);

    return () => {
      window.removeEventListener("auth:logout", handleAuthLogout);
    };
  }, []);

  // ─────────────────────────────────────────────────────────────────────────────
  // UPDATE LAST ACTIVITY
  // ─────────────────────────────────────────────────────────────────────────────

  useEffect(() => {
    if (session && authState === "dashboard") {
      const updateActivity = () => {
        const updated = {
          ...session,
          lastActivityAt: new Date().toISOString(),
        };

        setSession(updated);
        localStorage.setItem("authSession", JSON.stringify(updated));
      };

      const timer = setInterval(updateActivity, 60000);

      return () => clearInterval(timer);
    }
  }, [session, authState]);

  // ─────────────────────────────────────────────────────────────────────────────
  // LOGIN SUCCESS
  // ─────────────────────────────────────────────────────────────────────────────

  function handleLoginSuccess(account?: AdminAuthResponse) {
    const tokenExpiresAt = account?.token
      ? getJwtExpiry(account.token)
      : null;
    const session: AuthSession = {
      userId: account?.id ?? "USR001",
      email: account?.email ?? "officer@bank.com",
      name: account ? "Administrator" : "John Doe",
      role: account ? "Admin" : "Loan Officer",
      branch: account ? "Head Office" : "Mumbai Main",
      accessToken: account?.token ?? "",
      tokenType: "Bearer",
      createdAt: new Date().toISOString(),
      expiresAt: new Date(tokenExpiresAt ?? Date.now()).toISOString(),
      lastActivityAt: new Date().toISOString(),
      isEmailVerified: true,
      isMfaVerified: !account,
      ipAddress: "",
      userAgent: navigator.userAgent,
    };

    setSession(session);

    localStorage.setItem("authSession", JSON.stringify(session));

    setAuthState("dashboard");
    setScreen("dashboard");
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // LOGOUT
  // ─────────────────────────────────────────────────────────────────────────────

  function handleLogout() {
    if (session) {
      console.log("AUDIT: USER_LOGOUT", {
        userId: session.userId,
        email: session.email,
        sessionDuration:
          new Date(session.expiresAt).getTime() -
          new Date(session.createdAt).getTime(),
        timestamp: new Date().toISOString(),
      });
    }

    setSession(null);
    localStorage.removeItem("authSession");
    setAuthState("landing");
    setScreen("dashboard");
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // FORGOT PASSWORD
  // ─────────────────────────────────────────────────────────────────────────────

  function handleForgotPassword() {
    setAuthState("password-reset");
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // PASSWORD RESET SUCCESS
  // ─────────────────────────────────────────────────────────────────────────────

  function handlePasswordResetSuccess() {
    setAuthState("admin-login");
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // BACK TO LANDING
  // ─────────────────────────────────────────────────────────────────────────────

  function handleBackToLanding() {
    setAuthState("landing");
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // BACK TO LOGIN
  // ─────────────────────────────────────────────────────────────────────────────

  function handleBackToLogin() {
    setAuthState("staff-login");
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // ADMIN SIGNUP SUCCESS
  // ─────────────────────────────────────────────────────────────────────────────

  function handleAdminSignupSuccess() {
    setAuthState("admin-login");
  }

  function handleBackToAdminLogin() {
    setAuthState("admin-login");
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // START NEW APPLICATION
  // ─────────────────────────────────────────────────────────────────────────────

  function handleStartNewApplication(customer: PrefillCustomer) {
    setPendingCustomer(customer);
    setScreen("loan-application");
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // VIEW CUSTOMER
  // ─────────────────────────────────────────────────────────────────────────────

  function handleViewCustomer(id: string) {
    setCustomerReturnScreen(screen)
    setPendingCustomerViewId(id)
    setScreen('customer-details')
  }

  // Navigate to KYC module with a specific customer pre-selected.
  // Called from Onboarding Requests when the user clicks Verify on a
  // Rejected customer (only Rejected customers can be re-verified).
  function handleNavigateToKyc(customerId: string) {
    setPendingKycCustomerId(customerId)
    setScreen('kyc-ekyc')
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // CHANGE PASSWORD
  // ─────────────────────────────────────────────────────────────────────────────

  function handleChangePassword() {
    console.log("ACTION: CHANGE_PASSWORD_NAVIGATED", {
      userId: session?.userId,
      timestamp: new Date().toISOString(),
    });

    alert("Change password feature - to be implemented");
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // VIEW PROFILE
  // ─────────────────────────────────────────────────────────────────────────────

  function handleProfile() {
    console.log("ACTION: PROFILE_NAVIGATED", {
      userId: session?.userId,
      timestamp: new Date().toISOString(),
    });

    alert("Profile settings - to be implemented");
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // CHECKING SESSION
  // ─────────────────────────────────────────────────────────────────────────────

  if (authState === "checking") {
    return (
      <div className="min-h-screen bg-[#08090d] flex items-center justify-center p-4 font-sans">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 bg-[#1c9be8] rounded flex items-center justify-center animate-pulse">
            <span className="text-2xl">🏦</span>
          </div>

          <div className="w-5 h-5 border-2 border-[#1a2030] border-t-[#1c9be8] rounded-full animate-spin" />
        </div>
      </div>
    );
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // LANDING PAGE
  // ─────────────────────────────────────────────────────────────────────────────

  if (authState === "landing") {
    return (
      <Landing
        onNavigateToAuth={(mode) =>
          setAuthState(mode === "signup" ? "admin-login" : "staff-login")
        }
      />
    );
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // STAFF LOGIN
  // ─────────────────────────────────────────────────────────────────────────────

  if (authState === "staff-login") {
    return (
      <EnhancedAuth
        mode="login"
        isAdmin={false}
        onLoginSuccess={handleLoginSuccess}
        onBack={handleBackToLanding}
        onNavigateForgot={handleForgotPassword}
        onNavigateLogin={() => setAuthState("staff-login")}
      />
    );
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // ADMIN LOGIN
  // ─────────────────────────────────────────────────────────────────────────────

  if (authState === "admin-login") {
    return (
      <EnhancedAuth
        mode="login"
        isAdmin={true}
        onLoginSuccess={handleLoginSuccess}
        onBack={handleBackToLanding}
        onNavigateForgot={handleForgotPassword}
        onNavigateLogin={() => setAuthState("admin-login")}
        onNavigateSignup={() => setAuthState("admin-signup")}
      />
    );
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // ADMIN SIGNUP
  // ─────────────────────────────────────────────────────────────────────────────

  if (authState === "admin-signup") {
    return (
      <AdminSignup
        onSignupSuccess={handleAdminSignupSuccess}
        onBackToLogin={handleBackToAdminLogin}
      />
    );
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // PASSWORD RESET
  // ─────────────────────────────────────────────────────────────────────────────

  if (authState === "password-reset") {
    return (
      <PasswordResetScreen
        onResetSuccess={handlePasswordResetSuccess}
        onBackToLogin={handleBackToLogin}
      />
    );
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // AUTHENTICATED DASHBOARD
  // ─────────────────────────────────────────────────────────────────────────────

  if (authState === "dashboard" && session) {
    return (
      <div
        className="flex flex-col lg:flex-row"
        style={{
          minHeight: "100vh",
          background: "#08090d",
          fontFamily: "var(--font-sans)",
        }}
      >
        <Sidebar
          active={screen}
          onNavigate={setScreen}
          isOpen={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
        />

        <div
          className="flex flex-col flex-1 min-w-0"
          style={{ minHeight: "100vh" }}
        >
          <EnhancedHeader
            screen={screen as any}
            currentUser={{
              id: session.userId,
              name: session.name,
              email: session.email,
              role: session.role,
            }}
            onLogout={handleLogout}
            onChangePassword={handleChangePassword}
            onProfile={handleProfile}
            onToggleSidebar={() => setSidebarOpen((v) => !v)}
          />

          <main className="flex-1" style={{ overflowY: "auto" }}>
            <ScreenContent
              screen={screen}
              pendingCustomer={pendingCustomer}
              onStartNewApplication={handleStartNewApplication}
              onConsumeInitialCustomer={() => setPendingCustomer(null)}
              onNavigate={setScreen}
              pendingCustomerViewId={pendingCustomerViewId}
              onConsumePendingCustomerViewId={() =>
                setPendingCustomerViewId(null)
              }
              onNavigateToCustomerCreation={() =>
                setScreen("customer-creation")
              }
              onViewCustomer={handleViewCustomer}
              customerReturnScreen={customerReturnScreen}
              onNavigateToKyc={handleNavigateToKyc}
              pendingKycCustomerId={pendingKycCustomerId}
              onConsumePendingKycCustomerId={() =>
                setPendingKycCustomerId(null)
              }
            />
          </main>
        </div>
      </div>
    );
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // FALLBACK: UNAUTHORIZED
  // ─────────────────────────────────────────────────────────────────────────────

  return (
    <div className="min-h-screen bg-[#08090d] flex items-center justify-center p-4">
      <div className="text-center">
        <h2 className="text-2xl font-bold text-white mb-4">Session Expired</h2>

        <p className="text-[#698199] mb-6">Please log in again to continue</p>

        <button
          onClick={() => {
            setAuthState("landing");
            setSession(null);
          }}
          className="px-6 py-2 bg-[#1c9be8] hover:bg-[#1580c4] text-white font-semibold rounded-lg transition-colors"
        >
          Return to Login
        </button>
      </div>
    </div>
  );
}
