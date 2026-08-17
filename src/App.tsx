import { useState, useEffect } from 'react'
import type { Screen, AuthSession } from './types'

import Sidebar from './components/Sidebar'
import EnhancedHeader from './components/EnhancedHeader'

import Dashboard from './screens/Dashboard'
import CustomerCreation from './screens/customer/CustomerCreation'
import OnboardingRequests from './screens/customer/OnboardingRequests'
import CustomerDetails from './screens/customer/CustomerDetails'
import KYCScreen from './screens/KYC'
import LoanProducts from './screens/LoanProducts'
import LoanApplications from './screens/LoanApplications'
import Approvals from './screens/Approvals'
import Sanction from './screens/Sanction'
import Disbursement from './screens/Disbursement'
import MISReports from './screens/MISReports'
import Users from './screens/Users'
import AuditTrail from './screens/AuditTrail'
import CBSIntegration from './screens/CBSIntegration'

import Landing from './screens/Landing'
import EnhancedAuth from './screens/EnhancedAuth'
import PasswordResetScreen from './screens/PasswordResetScreen'
import AdminSignup from './screens/AdminSignup'

import DocumentManagement from './screens/DocumentManagement'
import AIUnderwriting from './screens/AIUnderwriting'
import EligibilityCalculator from './screens/EligibilityCalculator'
import LoanAgreement from './screens/LoanAgreement'
import RepaymentSchedule from './screens/RepaymentSchedule'


// ─────────────────────────────────────────────────────────────────────────────
// TYPES
// ─────────────────────────────────────────────────────────────────────────────

interface PrefillCustomer {
  id: string
  name: string
  pan: string
  mobile: string
  email: string
}


interface ScreenContentProps {
  screen: Screen | 'dashboard'
  pendingCustomer: PrefillCustomer | null
  onStartNewApplication: (customer: PrefillCustomer) => void
  onConsumeInitialCustomer: () => void

  // Same navigation function used by Sidebar
  onNavigate: (screen: Screen | 'dashboard') => void

  // Customer Management (Customer Creation / Onboarding Requests / Customer Details)
  pendingCustomerViewId: string | null
  onConsumePendingCustomerViewId: () => void
  onNavigateToCustomerCreation: () => void
  onViewCustomer: (id: string) => void
}


// ─────────────────────────────────────────────────────────────────────────────
// SCREEN CONTENT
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
}: ScreenContentProps) {

  switch (screen) {

    // ─────────────────────────────────────────────
    // DASHBOARD
    // ─────────────────────────────────────────────

    case 'dashboard':
      return (
        <Dashboard
          onNavigate={onNavigate}
        />
      )


    // ─────────────────────────────────────────────
    // CUSTOMER MANAGEMENT
    // ─────────────────────────────────────────────

    case 'customer-creation':
      return (
        <CustomerCreation
          onViewCustomer={onViewCustomer}
          onCreateApplicationFor={onStartNewApplication}
        />
      )

    case 'onboarding-requests':
      return <OnboardingRequests onViewCustomer={onViewCustomer} />

    case 'customer-details':
      return (
        <CustomerDetails
          initialCustomerId={pendingCustomerViewId}
          onConsumeInitialCustomerId={onConsumePendingCustomerViewId}
          onNavigateToCreation={onNavigateToCustomerCreation}
          onCreateApplicationFor={onStartNewApplication}
        />
      )


    // ─────────────────────────────────────────────
    // KYC & CKYC
    // ─────────────────────────────────────────────

    case 'kyc-ckyc':
      return <KYCScreen />


    // ─────────────────────────────────────────────
    // LOAN PRODUCT MASTER
    // ─────────────────────────────────────────────

    case 'loan-product-master':
      return <LoanProducts />


    // ─────────────────────────────────────────────
    // LOAN APPLICATION
    // ─────────────────────────────────────────────

    case 'loan-application':
      return (
        <LoanApplications
          initialCustomer={
            pendingCustomer
          }
          onConsumeInitialCustomer={
            onConsumeInitialCustomer
          }
        />
      )


    // ─────────────────────────────────────────────
    // DOCUMENT MANAGEMENT
    // ─────────────────────────────────────────────

    case 'document-management':
      return <DocumentManagement />


    // ─────────────────────────────────────────────
    // CREDIT BUREAU
    // ─────────────────────────────────────────────

    case 'credit-bureau-integration':
      return <CBSIntegration />


    // ─────────────────────────────────────────────
    // AI UNDERWRITING
    // ─────────────────────────────────────────────

    case 'ai-underwriting':
      return <AIUnderwriting />


    // ─────────────────────────────────────────────
    // ELIGIBILITY CALCULATOR
    // ─────────────────────────────────────────────

    case 'eligibility-calculator':
      return <EligibilityCalculator />


    // ─────────────────────────────────────────────
    // LOAN APPROVAL WORKFLOW
    // ─────────────────────────────────────────────

    case 'loan-approval-workflow':
      return <Approvals />


    // ─────────────────────────────────────────────
    // SANCTION LETTER
    // ─────────────────────────────────────────────

    case 'sanction-letter':
      return <Sanction />


    // ─────────────────────────────────────────────
    // LOAN AGREEMENT
    // ─────────────────────────────────────────────

    case 'loan-agreement':
      return <LoanAgreement />


    // ─────────────────────────────────────────────
    // DISBURSEMENT
    // ─────────────────────────────────────────────

    case 'disbursement':
      return <Disbursement />


    // ─────────────────────────────────────────────
    // REPAYMENT SCHEDULE
    // ─────────────────────────────────────────────

    case 'repayment-schedule':
      return <RepaymentSchedule />


    // ─────────────────────────────────────────────
    // AUDIT TRAIL
    // ─────────────────────────────────────────────

    case 'audit-trail':
      return <AuditTrail />


    // ─────────────────────────────────────────────
    // REPORTS & MIS
    // ─────────────────────────────────────────────

    case 'reports-mis':
      return <MISReports />


    // ─────────────────────────────────────────────
    // USER & ROLE MANAGEMENT
    // ─────────────────────────────────────────────

    case 'user-role-management':
      return <Users />


    // ─────────────────────────────────────────────
    // DEFAULT
    // ─────────────────────────────────────────────

    default:
      return (
        <div className="flex items-center justify-center h-full">

          <span
            className="text-[11px] font-mono"
            style={{
              color: '#3a5060',
            }}
          >
            Screen not implemented yet: {screen}
          </span>

        </div>
      )
  }
}


// ─────────────────────────────────────────────────────────────────────────────
// MAIN APP
// ─────────────────────────────────────────────────────────────────────────────

export default function App() {

  // ───────────────────────────────────────────────────────────────────────────
  // AUTHENTICATION STATE
  // ───────────────────────────────────────────────────────────────────────────

  // NOTE: 'checking' is a brief startup state used only while the session-restore
  // effect below runs. Without it the app rendered 'landing' for one frame before
  // the effect could confirm an existing session, causing a visible flash/flicker
  // of the landing page on every reload of an already-logged-in session.
  const [authState, setAuthState] = useState<
    | 'checking'
    | 'landing'
    | 'staff-login'
    | 'admin-login'
    | 'admin-signup'
    | 'password-reset'
    | 'dashboard'
  >('checking')


  const [session, setSession] =
    useState<AuthSession | null>(null)


  // ───────────────────────────────────────────────────────────────────────────
  // SCREEN NAVIGATION STATE
  // ───────────────────────────────────────────────────────────────────────────

  const [screen, setScreen] =
    useState<Screen | 'dashboard'>(
      'dashboard'
    )


  const [pendingCustomer, setPendingCustomer] =
    useState<PrefillCustomer | null>(
      null
    )

  const [pendingCustomerViewId, setPendingCustomerViewId] =
    useState<string | null>(
      null
    )

  // Mobile/tablet sidebar drawer — irrelevant at the `lg` breakpoint and above,
  // where the Sidebar renders as a static column regardless of this value.
  const [sidebarOpen, setSidebarOpen] = useState(false)


  // ───────────────────────────────────────────────────────────────────────────
  // RESTORE SESSION
  // ───────────────────────────────────────────────────────────────────────────

  useEffect(() => {

    const savedSession =
      localStorage.getItem(
        'authSession'
      )


    if (!savedSession) {
      setAuthState(
        'landing'
      )
      return
    }


    try {

      const parsedSession =
        JSON.parse(
          savedSession
        ) as AuthSession


      // Check session expiry

      if (
        new Date(
          parsedSession.expiresAt
        ) > new Date()
      ) {

        setSession(
          parsedSession
        )

        setAuthState(
          'dashboard'
        )

      } else {

        localStorage.removeItem(
          'authSession'
        )

        setAuthState(
          'landing'
        )
      }

    } catch (error) {

      console.error(
        'Failed to restore session:',
        error
      )

      localStorage.removeItem(
        'authSession'
      )

      setAuthState(
        'landing'
      )
    }

  }, [])


  // ───────────────────────────────────────────────────────────────────────────
  // UPDATE LAST ACTIVITY
  // ───────────────────────────────────────────────────────────────────────────

  useEffect(() => {

    if (
      session &&
      authState === 'dashboard'
    ) {

      const updateActivity = () => {

        const updatedSession = {
          ...session,
          lastActivityAt:
            new Date().toISOString(),
        }


        setSession(
          updatedSession
        )


        localStorage.setItem(
          'authSession',
          JSON.stringify(
            updatedSession
          )
        )
      }


      const timer =
        setInterval(
          updateActivity,
          60000
        )


      return () => {
        clearInterval(
          timer
        )
      }
    }

  }, [
    session,
    authState,
  ])


  // ───────────────────────────────────────────────────────────────────────────
  // LOGIN SUCCESS
  // ───────────────────────────────────────────────────────────────────────────

  function handleLoginSuccess() {

    const mockSession: AuthSession = {

      userId:
        'USR001',

      email:
        'officer@bank.com',

      name:
        'John Doe',

      role:
        'Loan Officer',

      branch:
        'Mumbai Main',

      accessToken:
        'mock-token-' + Date.now(),

      tokenType:
        'Bearer',

      createdAt:
        new Date().toISOString(),

      expiresAt:
        new Date(
          Date.now() +
          8 * 60 * 60 * 1000
        ).toISOString(),

      lastActivityAt:
        new Date().toISOString(),

      isEmailVerified:
        true,

      isMfaVerified:
        true,

      ipAddress:
        '192.168.1.1',

      userAgent:
        navigator.userAgent,
    }


    setSession(
      mockSession
    )


    localStorage.setItem(
      'authSession',
      JSON.stringify(
        mockSession
      )
    )


    console.log(
      'AUDIT: LOGIN_COMPLETE',
      {
        userId:
          mockSession.userId,

        email:
          mockSession.email,

        timestamp:
          new Date().toISOString(),

        ipAddress:
          mockSession.ipAddress,
      }
    )


    // Go directly to dashboard
    // No additional OTP verification here

    setAuthState(
      'dashboard'
    )

    setScreen(
      'dashboard'
    )
  }


  // ───────────────────────────────────────────────────────────────────────────
  // LOGOUT
  // ───────────────────────────────────────────────────────────────────────────

  function handleLogout() {

    if (session) {

      console.log(
        'AUDIT: USER_LOGOUT',
        {
          userId:
            session.userId,

          email:
            session.email,

          sessionDuration:
            new Date(
              session.expiresAt
            ).getTime()
            -
            new Date(
              session.createdAt
            ).getTime(),

          timestamp:
            new Date().toISOString(),
        }
      )
    }


    setSession(
      null
    )


    localStorage.removeItem(
      'authSession'
    )


    setAuthState(
      'landing'
    )


    setScreen(
      'dashboard'
    )
  }


  // ───────────────────────────────────────────────────────────────────────────
  // FORGOT PASSWORD
  // ───────────────────────────────────────────────────────────────────────────

  function handleForgotPassword() {

    setAuthState(
      'password-reset'
    )
  }


  // ───────────────────────────────────────────────────────────────────────────
  // PASSWORD RESET SUCCESS
  // ───────────────────────────────────────────────────────────────────────────

  function handlePasswordResetSuccess() {

    setAuthState(
      'staff-login'
    )
  }


  // ───────────────────────────────────────────────────────────────────────────
  // BACK TO LANDING
  // ───────────────────────────────────────────────────────────────────────────

  function handleBackToLanding() {

    setAuthState(
      'landing'
    )
  }


  // ───────────────────────────────────────────────────────────────────────────
  // BACK TO LOGIN
  // ───────────────────────────────────────────────────────────────────────────

  function handleBackToLogin() {

    setAuthState(
      'staff-login'
    )
  }


  // ───────────────────────────────────────────────────────────────────────────
  // ADMIN SIGNUP SUCCESS
  // ───────────────────────────────────────────────────────────────────────────

  function handleAdminSignupSuccess() {

    setAuthState(
      'admin-login'
    )
  }


  function handleBackToAdminLogin() {

    setAuthState(
      'admin-login'
    )
  }


  // ───────────────────────────────────────────────────────────────────────────
  // START NEW LOAN APPLICATION
  // ───────────────────────────────────────────────────────────────────────────

  function handleStartNewApplication(
    customer: PrefillCustomer
  ) {

    setPendingCustomer(
      customer
    )


    setScreen(
      'loan-application'
    )
  }


  // ───────────────────────────────────────────────────────────────────────────
  // VIEW A SPECIFIC CUSTOMER'S FULL PROFILE
  // Used by Customer Creation (after registering) and Onboarding Requests
  // to jump straight into that customer's record under Customer Details.
  // ───────────────────────────────────────────────────────────────────────────

  function handleViewCustomer(
    id: string
  ) {

    setPendingCustomerViewId(
      id
    )

    setScreen(
      'customer-details'
    )
  }


  // ───────────────────────────────────────────────────────────────────────────
  // CHANGE PASSWORD
  // ───────────────────────────────────────────────────────────────────────────

  function handleChangePassword() {

    console.log(
      'ACTION: CHANGE_PASSWORD_NAVIGATED',
      {
        userId:
          session?.userId,

        timestamp:
          new Date().toISOString(),
      }
    )


    alert(
      'Change password feature - to be implemented'
    )
  }


  // ───────────────────────────────────────────────────────────────────────────
  // VIEW PROFILE
  // ───────────────────────────────────────────────────────────────────────────

  function handleProfile() {

    console.log(
      'ACTION: PROFILE_NAVIGATED',
      {
        userId:
          session?.userId,

        timestamp:
          new Date().toISOString(),
      }
    )


    alert(
      'Profile settings - to be implemented'
    )
  }


  // ───────────────────────────────────────────────────────────────────────────
  // RENDER: CHECKING SESSION (brief loading state — prevents flashing the
  // wrong screen while localStorage is read on first mount)
  // ───────────────────────────────────────────────────────────────────────────

  if (
    authState === 'checking'
  ) {

    return (

      <div className="min-h-screen bg-[#08090d] flex items-center justify-center p-4 font-sans">

        <div className="flex flex-col items-center gap-4">

          <div className="w-12 h-12 bg-[#1c9be8] rounded flex items-center justify-center animate-pulse">
            <span className="text-2xl">🏦</span>
          </div>

          <div className="w-5 h-5 border-2 border-[#1a2030] border-t-[#1c9be8] rounded-full animate-spin" />

        </div>

      </div>
    )
  }


  // ───────────────────────────────────────────────────────────────────────────
  // LANDING
  // ───────────────────────────────────────────────────────────────────────────

  if (
    authState === 'landing'
  ) {

    return (
      <Landing
        onNavigateToAuth={(mode) =>
          setAuthState(
            mode === 'signup' ? 'admin-login' : 'staff-login'
          )
        }
      />
    )
  }


  // ───────────────────────────────────────────────────────────────────────────
  // STAFF LOGIN
  // ───────────────────────────────────────────────────────────────────────────

  if (
    authState === 'staff-login'
  ) {

    return (

      <EnhancedAuth

        mode="login"

        isAdmin={false}

        onLoginSuccess={
          handleLoginSuccess
        }

        onBack={
          handleBackToLanding
        }

        onNavigateForgot={
          handleForgotPassword
        }

        onNavigateLogin={() =>
          setAuthState(
            'staff-login'
          )
        }

      />
    )
  }


  // ───────────────────────────────────────────────────────────────────────────
  // ADMIN LOGIN
  // ───────────────────────────────────────────────────────────────────────────

  if (
    authState === 'admin-login'
  ) {

    return (

      <EnhancedAuth

        mode="login"

        isAdmin={true}

        onLoginSuccess={
          handleLoginSuccess
        }

        onBack={
          handleBackToLanding
        }

        onNavigateForgot={
          handleForgotPassword
        }

        onNavigateLogin={() =>
          setAuthState(
            'admin-login'
          )
        }

        onNavigateSignup={() =>
          setAuthState(
            'admin-signup'
          )
        }

      />
    )
  }


  // ───────────────────────────────────────────────────────────────────────────
  // ADMIN SIGNUP
  // ───────────────────────────────────────────────────────────────────────────

  if (
    authState === 'admin-signup'
  ) {

    return (

      <AdminSignup

        onSignupSuccess={
          handleAdminSignupSuccess
        }

        onBackToLogin={
          handleBackToAdminLogin
        }

      />
    )
  }


  // ───────────────────────────────────────────────────────────────────────────
  // PASSWORD RESET
  // ───────────────────────────────────────────────────────────────────────────

  if (
    authState === 'password-reset'
  ) {

    return (

      <PasswordResetScreen

        onResetSuccess={
          handlePasswordResetSuccess
        }

        onBackToLogin={
          handleBackToLogin
        }

      />
    )
  }


  // ───────────────────────────────────────────────────────────────────────────
  // AUTHENTICATED APPLICATION
  // ───────────────────────────────────────────────────────────────────────────

  if (
    authState === 'dashboard' &&
    session
  ) {

    return (

      <div
        className="flex flex-col lg:flex-row"
        style={{
          minHeight: '100vh',
          background: '#08090d',
          fontFamily: 'var(--font-sans)',
        }}
      >

        {/* EXISTING SIDEBAR NAVIGATION (static column at lg+, off-canvas drawer below it) */}

        <Sidebar
          active={screen}
          onNavigate={setScreen}
          isOpen={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
        />


        <div
          className="flex flex-col flex-1 min-w-0"
          style={{
            minHeight: '100vh',
          }}
        >

          <EnhancedHeader

            screen={
              screen as any
            }

            currentUser={{

              id:
                session.userId,

              name:
                session.name,

              email:
                session.email,

              role:
                session.role,

            }}

            onLogout={
              handleLogout
            }

            onChangePassword={
              handleChangePassword
            }

            onProfile={
              handleProfile
            }

            onToggleSidebar={() =>
              setSidebarOpen((v) => !v)
            }

          />


          <main
            className="flex-1"
            style={{
              overflowY: 'auto',
            }}
          >

            {/* 
              IMPORTANT:
              Dashboard and Sidebar both use
              the SAME setScreen function.
            */}

            <ScreenContent

              screen={
                screen
              }

              pendingCustomer={
                pendingCustomer
              }

              onStartNewApplication={
                handleStartNewApplication
              }

              onConsumeInitialCustomer={() =>
                setPendingCustomer(
                  null
                )
              }

              onNavigate={
                setScreen
              }

              pendingCustomerViewId={
                pendingCustomerViewId
              }

              onConsumePendingCustomerViewId={() =>
                setPendingCustomerViewId(
                  null
                )
              }

              onNavigateToCustomerCreation={() =>
                setScreen(
                  'customer-creation'
                )
              }

              onViewCustomer={
                handleViewCustomer
              }

            />

          </main>

        </div>

      </div>
    )
  }


  // ─────────────────────────────────────────────────────────────────────────────
  // FALLBACK
  // ─────────────────────────────────────────────────────────────────────────────

  return (

    <div className="min-h-screen bg-[#08090d] flex items-center justify-center p-4">

      <div className="text-center">

        <h2 className="text-2xl font-bold text-white mb-4">
          Session Expired
        </h2>


        <p className="text-[#698199] mb-6">
          Please log in again to continue
        </p>


        <button
          onClick={() => {

            setAuthState(
              'landing'
            )

            setSession(
              null
            )

          }}
          className="px-6 py-2 bg-[#1c9be8] hover:bg-[#1580c4] text-white font-semibold rounded-lg transition-colors"
        >
          Return to Login
        </button>

      </div>

    </div>
  )
}
