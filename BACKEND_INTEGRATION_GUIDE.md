# Customer Management — Backend Integration Guide

This guide explains how the frontend's Customer Management module (Customer
Creation, Onboarding Requests, Customer Details) talks to a backend today,
what's already wired up, and exactly what to do to plug in a real Spring
Boot API. No `Customer` fields and no other module were changed to produce
this — see `CHANGES.md` for the full file-by-file diff summary.

## 1. How it works right now (no backend needed)

Every screen in Customer Management calls a small API client
(`src/screens/customer/api/customerApi.ts`) first. If `VITE_API_BASE_URL` is
unset, every call throws `ApiUnavailableError` immediately (see
`src/screens/customer/api/apiClient.ts`), and the screen falls back to the
existing local/mock data path — the in-memory `CUSTOMERS` array in
`src/data.ts`. This is why the app still works exactly as before with zero
configuration: **the backend is optional, additive infrastructure**, not a
requirement.

```
User action → customerApi.ts call
                 │
                 ├─ VITE_API_BASE_URL unset/unreachable → ApiUnavailableError
                 │     → fall back to local CUSTOMERS array (old behavior)
                 │
                 └─ VITE_API_BASE_URL set + backend up → real response
                       → Redux store updated from the server's data
```

## 2. Where the API layer lives

Per your request, the API layer now lives **inside** the customer folder,
not as a sibling `src/api/`:

```
src/screens/customer/
├── api/
│   ├── apiClient.ts              ← generic fetch wrapper, error types
│   ├── customerApi.ts            ← every Customer Management endpoint
│   └── CUSTOMER_API_CONTRACT.md  ← full endpoint-by-endpoint spec for backend devs
├── CustomerCreation.tsx
├── OnboardingRequests.tsx
├── CustomerDetails.tsx
├── customerConstants.ts
├── customerIO.ts
└── customerUI.tsx
```

Nothing outside `src/screens/customer/` imports from this `api/` folder, so
moving it here didn't require touching any other module.

## 3. What's already wired to the backend

| Screen | Action | Calls | Falls back to |
|---|---|---|---|
| Customer Creation | Submit wizard | `createCustomer()` | Local id generation + `CUSTOMERS.push()` (old behavior) |
| Onboarding Requests | Mark In Review / Verify | `advanceOnboardingStatus()` | Local status-advance logic (old behavior) |
| Customer Details | Refresh | `fetchCustomers()` | Re-sync from `CUSTOMERS` (old behavior) |
| Customer Details | Import (CSV) | `importCustomersFile()` | `parseCustomersCSV()` (old behavior) |
| Customer Details | Export (CSV) | `exportCustomers()` | `customersToCSV()` (old behavior) |
| Customer Details | Any profile edit / Change Status | `updateCustomer()` | Local patch merge (old behavior) |
| Customer Details | Add Activity note | `addCustomerActivity()` | Local activity push (old behavior) |

Two more functions exist in `customerApi.ts` for completeness but aren't
called from the UI yet because nothing in the current screens needs them:
- `fetchCustomerById(id)` — for a future deep-link into one customer
- (all others above are fully wired)

In every case, a **real backend error** (the server is up but rejects the
request — e.g. duplicate PAN, validation failure) is surfaced to the user as
an error message, not silently swallowed. Only "no backend configured /
unreachable" (`ApiUnavailableError`) triggers the local fallback.

## 4. State management: Redux Toolkit

The customer list is now a single Redux store slice
(`src/store/customersSlice.ts`) instead of three separate local `useState`
mirrors (one per screen, as it was before). All three Customer Management
screens read from and dispatch to the same store via typed hooks
(`src/store/hooks.ts`):

```ts
const customers = useAppSelector((s) => s.customers.items)
const dispatch = useAppDispatch()
dispatch(customerUpdated({ id, patch }))
```

The store is seeded from — and every mutation is mirrored back into — the
existing `CUSTOMERS` array in `src/data.ts`, because other modules
(`KYC.tsx`, and any future module) still import `CUSTOMERS` directly and
expect it to reflect the current state. This means:
- No other screen had to change.
- The Redux store is the reactive layer Customer Management's own screens
  use; `data.ts` remains the shared "local database" other modules read.

## 5. Turning on a real backend

1. Build the Spring Boot API against
   `src/screens/customer/api/CUSTOMER_API_CONTRACT.md` — it documents all 9
   endpoints (list, get-by-id, create, update, KYC advance, activity, import,
   export, and the shared error shape) with exact request/response JSON.
2. Copy `.env.example` to `.env` and set:
   ```
   VITE_API_BASE_URL=https://your-backend-host/
   ```
3. Restart the dev server (`npm run dev`) or rebuild (`npm run build`).
4. That's it — no component code changes. Every `customerApi.ts` call starts
   succeeding, the Redux store fills from real server responses, and each
   screen's "using local data" indicator (where shown) switches off.

## 6. Verifying the cutover

- Customer Details toolbar: Refresh should populate from the server instead
  of re-syncing local data — check the network tab for `GET /api/customers`.
- Create a customer: should hit `POST /api/customers` and the returned
  server-assigned `id` should appear on the success screen. This lets you
  distinguish real server errors (e.g. duplicate PAN with the backend
  running) from the local fallback path.
- Onboarding Requests: "Mark In Review"/"Verify" should hit
  `POST /api/customers/{id}/kyc-status/advance`.
- If `VITE_API_BASE_URL` is wrong or the backend is down, everything keeps
  working via the local fallback — this is expected and by design, not a
  bug to fix.

## 7. What was intentionally left unchanged

- The `Customer` type and all its fields — untouched.
- Every non-Customer-Management screen (`KYC.tsx`, `LoanApplications.tsx`,
  `Approvals.tsx`, etc.) — untouched.
- The visual design/theme of Customer Management — untouched.
- The CSV column set / import-export contract — untouched.

See `CHANGES.md` for the complete file-by-file list of what was modified,
added, or moved, and why.
