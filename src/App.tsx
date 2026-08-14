import { useState, useEffect } from 'react'
import type { Screen, AuthSession } from './types'

import Sidebar from './components/Sidebar'
import EnhancedHeader from './components/EnhancedHeader'

import Dashboard from './screens/Dashboard'
import Customers from './screens/Customers'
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

    case 'customer-management':
      return (
        <Customers
          onStartNewApplication={
            onStartNewApplication
          }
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

  const [authState, setAuthState] = useState<
    | 'landing'
    | 'staff-login'
    | 'admin-login'
    | 'admin-signup'
    | 'password-reset'
    | 'dashboard'
  >('landing')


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


  // ───────────────────────────────────────────────────────────────────────────
  // RESTORE SESSION
  // ───────────────────────────────────────────────────────────────────────────

  useEffect(() => {

    const savedSession =
      localStorage.getItem(
        'authSession'
      )


    if (!savedSession) {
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
  // LANDING
  // ───────────────────────────────────────────────────────────────────────────

  if (
    authState === 'landing'
  ) {

    return (

      <div className="min-h-screen bg-[#08090d] flex items-center justify-center p-4 font-sans">

        <div className="w-full max-w-2xl text-center">

          <div className="w-20 h-20 bg-[#1c9be8] rounded mb-8 flex items-center justify-center mx-auto">

            <span className="text-4xl">
              🏦
            </span>

          </div>


          <h1 className="text-4xl font-bold text-white mb-4">
            Loan Origination System
          </h1>


          <p className="text-[#698199] text-lg mb-12">
            Complete digital lending platform
            for modern banks
          </p>


          <div className="flex flex-col sm:flex-row gap-4 justify-center">

            <button
              onClick={() =>
                setAuthState(
                  'staff-login'
                )
              }
              className="px-8 py-3 bg-[#1c9be8] hover:bg-[#1580c4] text-white font-semibold rounded-lg transition-colors"
            >
              Staff Login
            </button>


            <button
              onClick={() =>
                setAuthState(
                  'admin-login'
                )
              }
              className="px-8 py-3 bg-[#1a2030] hover:bg-[#2a3040] text-white font-semibold rounded-lg border border-[#1c9be8] transition-colors"
            >
              Admin Login
            </button>

          </div>


          <p className="text-[#3a5060] text-sm mt-8 font-mono">

            Only existing system users can login.
            <br />

            New user accounts created by
            administrators only.

          </p>

        </div>

      </div>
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
        className="flex flex-col md:flex-row"
        style={{
          minHeight: '100vh',
          background: '#08090d',
          fontFamily: 'var(--font-sans)',
        }}
      >

        {/* EXISTING SIDEBAR NAVIGATION */}

        <Sidebar
          active={screen}
          onNavigate={setScreen}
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