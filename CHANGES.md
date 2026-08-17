# Changes in this session

Scope: (1) move the API layer into the customer folder, (2) wire up backend
integration for all of Customer Management, (3) add Redux Toolkit state
management for the customer list, (4) make the navbar collapse into a
hamburger menu on small screens. No `Customer` (or any other) type fields
were changed, and no screen outside Customer Management was touched.

## Moved

- `src/api/apiClient.ts` → `src/screens/customer/api/apiClient.ts` (content unchanged)
- `src/api/customerApi.ts` → `src/screens/customer/api/customerApi.ts` (content extended, see below)
- `src/screens/customer/CUSTOMER_API_CONTRACT.md` → `src/screens/customer/api/CUSTOMER_API_CONTRACT.md`
- `src/api/` folder deleted (now empty)

## New files

- `src/screens/customer/api/apiClient.ts` — generic fetch wrapper (moved, unchanged)
- `src/screens/customer/api/customerApi.ts` — extended API client (moved + extended)
- `src/screens/customer/api/CUSTOMER_API_CONTRACT.md` — extended backend contract doc (moved + extended)
- `src/store/store.ts` — Redux Toolkit `configureStore`
- `src/store/hooks.ts` — typed `useAppDispatch`/`useAppSelector`
- `src/store/customersSlice.ts` — customer list slice (`customersSet`, `customerAdded`, `customersAdded`, `customerUpdated`, `customerActivityAdded`)
- `BACKEND_INTEGRATION_GUIDE.md` (project root) — how to plug in a real backend
- `CHANGES.md` (project root) — this file

## Edited files

**`src/screens/customer/api/customerApi.ts`** (in addition to the move)
- Added `fetchCustomerById(id)` — `GET /api/customers/{id}`
- Added `createCustomer(payload)` — `POST /api/customers`
- Added `updateCustomer(id, patch)` — `PATCH /api/customers/{id}`
- Added `advanceOnboardingStatus(id)` — `POST /api/customers/{id}/kyc-status/advance`
- Added `addCustomerActivity(id, description)` — `POST /api/customers/{id}/activity`
- Existing `fetchCustomers`, `importCustomersFile`, `exportCustomers` — unchanged
- Import path for `types.ts` updated for the new folder depth (`../../../types`)

**`src/screens/customer/CustomerCreation.tsx`**
- `handleSubmit` is now `async`: tries `createCustomer()` against the backend first, falls back to the exact same local id-generation logic as before on `ApiUnavailableError`; a real backend error (e.g. duplicate PAN) is shown in a new error banner instead of silently failing
- Duplicate-PAN check now reads from the Redux store instead of the `data.ts` module import directly (same data, now reactive)
- Dispatches `customerAdded` to the Redux store on success (local or remote)
- Still pushes to the shared `CUSTOMERS` array in `data.ts` so `KYC.tsx` and any other module reading it directly keep working unchanged
- Added `submitting`/`submitError` state and disabled/loading state on the "Create Customer" button

**`src/screens/customer/OnboardingRequests.tsx`**
- Replaced the local `useState<Customer[]>(CUSTOMERS)` mirror with the Redux store (`useAppSelector`)
- `advanceStatus` is now `async`: tries `advanceOnboardingStatus()` against the backend first, falls back to the exact same local state-machine logic as before on `ApiUnavailableError`
- Added an error banner for real backend failures
- Refresh now dispatches to the store instead of local `setCustomers`

**`src/screens/customer/CustomerDetails.tsx`**
- Import path for the API client updated: `'../../api/customerApi'` → `'./api/customerApi'`
- Replaced the local `useState<Customer[]>(CUSTOMERS)` mirror with the Redux store (`useAppSelector`)
- `handleRefresh`, `handleImportFile` now dispatch to the store instead of local `setCustomers`
- `updateCustomer` and `addActivity` (passed into `CustomerProfile` as `onUpdate`/`onActivity`) now apply the change optimistically via Redux (identical to previous behavior) **and** fire a background `PATCH`/`POST` call to the backend; a real backend failure surfaces in the existing error-banner state, a missing backend is silent (matches existing UX for the other actions in this screen)

**`src/store/customersSlice.ts`**
- New — initial state seeded from `CUSTOMERS` in `data.ts`

**`src/main.tsx`**
- Wrapped `<App />` in `<Provider store={store}>` from `react-redux`

**`package.json`**
- Added dependencies: `@reduxjs/toolkit`, `react-redux`

**`src/components/Sidebar.tsx`**
- Added `isOpen`/`onClose` props
- Below the `lg` Tailwind breakpoint (≈1024px — covers phones and most
  tablets in portrait, i.e. "mobile screen sizes"), the sidebar is now a
  fixed off-canvas drawer (slides in/out, backdrop overlay, close button)
  instead of always being rendered inline
- At `lg` and above, it renders exactly as before (static column, always visible)
- Clicking a nav item closes the drawer on mobile (no-op on desktop)
- All module/label content, ordering, and the Customer Management dropdown group are unchanged

**`src/components/EnhancedHeader.tsx`**
- Added a hamburger button (`onToggleSidebar` prop), visible only below `lg`
- Search bar, LIVE status pill, and notification button now hide progressively on narrower widths (`sm`/`md`) instead of overflowing
- Title/subtitle truncate instead of wrapping/overflowing on narrow screens
- All existing functionality (user menu, logout, change password, profile) unchanged

**`src/App.tsx`**
- Added `sidebarOpen` state, passed to `Sidebar` (`isOpen`/`onClose`) and `EnhancedHeader` (`onToggleSidebar`)
- Outer layout wrapper breakpoint changed from `md:flex-row` to `lg:flex-row` to match the Sidebar's new drawer breakpoint
- Everything else in `App.tsx` (routing, auth flow, session handling) is unchanged

**`.env.example`**
- Comment updated to point at the new `src/screens/customer/api/CUSTOMER_API_CONTRACT.md` path and mention the full set of now-wired actions (previously only mentioned Refresh/Import/Export)

## Explicitly not changed

- `src/types.ts` — no fields added, removed, or renamed
- `src/data.ts` — the `CUSTOMERS`/`LOAN_APPLICATIONS` arrays and all other exports
- `src/screens/customer/customerConstants.ts`, `customerIO.ts`, `customerUI.tsx`
- Every screen outside `src/screens/customer/` (`KYC.tsx`, `LoanApplications.tsx`, `Approvals.tsx`, `Sanction.tsx`, `Disbursement.tsx`, `MISReports.tsx`, `Users.tsx`, `AuditTrail.tsx`, `CBSIntegration.tsx`, `Landing.tsx`, `EnhancedAuth.tsx`, `PasswordResetScreen.tsx`, etc.)
- The Customer Management visual theme/styling (colors, layout, spacing) outside of the responsive navbar work described above

## Verification

- `npx tsc --noEmit` — zero new type errors (the handful of pre-existing
  unused-import/type warnings in files this session didn't touch are
  unchanged from before)
- `npx vite build` — production build succeeds
