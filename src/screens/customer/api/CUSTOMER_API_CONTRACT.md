# Customer Management — Backend API Contract

This is the requirements spec for the Java/Spring Boot backend that backs the
**entire Customer Management module** (Customer Creation, Onboarding Requests,
Customer Details — Refresh, Import, Export, Create, Update, KYC status advance,
Activity log). The frontend (`customerApi.ts`, in this same folder) already
calls these exact endpoints — implementing the backend to this contract is a
drop-in integration, no frontend changes needed.

Until a backend exists, `VITE_API_BASE_URL` is unset, every call fails fast with
a clear `ApiUnavailableError`, and each screen falls back to the existing
local/mock data path (`customerIO.ts` + the in-memory `CUSTOMERS` array in
`src/data.ts`) so the app keeps working for demos. See **Rollout** at the
bottom for how to cut over.

---

## 1. `GET /api/customers` — powers Refresh (and the initial list load)

**Query params** (all optional except pagination):

| Param | Type | Notes |
|---|---|---|
| `page` | int | 1-indexed (not 0-indexed — matches the existing `Pagination` UI component) |
| `pageSize` | int | default 10 |
| `search` | string | matches against name, PAN, mobile, email (case-insensitive, partial) |
| `type` | `Individual` \| `Organisation` | |
| `source` | `Consumer App` \| `Web Portal` \| `Branch` \| `Agent/DSA` \| `Employee` | |
| `kycStatus` | `Pending` \| `In Review` \| `Verified` \| `Rejected` \| `Expired` | |
| `activeStatus` | `Active` \| `Inactive` | |
| `registeredFrom` | ISO date `YYYY-MM-DD` | inclusive |
| `registeredTo` | ISO date `YYYY-MM-DD` | inclusive |

**Response `200`:**
```json
{
  "items": [ /* array of Customer objects, full shape below */ ],
  "page": 1,
  "pageSize": 10,
  "totalItems": 247,
  "totalPages": 25
}
```

**Customer object shape** — mirrors `src/types.ts`'s `Customer` interface exactly;
the frontend deserializes the response directly into that type with no mapping
layer, so field names/casing must match verbatim (camelCase, as below). **No
field may be renamed, added, or removed on the frontend side to match this
contract — the backend maps onto this exact shape.**

```json
{
  "id": "C001",
  "type": "Individual",
  "status": "Active",
  "statusReason": null,
  "source": "Branch",
  "consumerAppCustomerId": null,
  "registeredBranch": "Mumbai Main",
  "createdAt": "2024-03-12",
  "createdBy": "suresh.p",
  "updatedAt": null,
  "updatedBy": null,
  "name": "Ravi Kumar",
  "dob": "1990-04-12",
  "gender": "Male",
  "pan": "ABCDE1234F",
  "aadhaar": "123456789012",
  "mobile": "9876543210",
  "email": "ravi.kumar@example.com",
  "address": { "type": "Permanent", "line1": "221B Baker Colony", "line2": null, "city": "Mumbai", "district": null, "state": "Maharashtra", "country": "India", "pincode": "400001" },
  "employment": { "type": "Salaried", "employerOrBusinessName": "Acme Textiles Pvt Ltd", "designationOrBusinessType": null, "startDate": null },
  "financial": { "monthlyNetIncome": 65000, "otherMonthlyIncome": 5000, "existingMonthlyObligations": 0 },
  "kycStatus": "Verified",
  "kycDetails": { "verificationDate": "2024-03-14", "verificationSource": "CKYC", "referenceNumber": "CKYC-9981", "remarks": null },
  "documents": [],
  "activity": []
}
```

---

## 2. `GET /api/customers/{id}` — single Customer 360 record

Used for a direct deep-link into Customer Details for one id (e.g. a
notification or another module linking straight to a customer that isn't in
the currently-loaded page). Returns the same Customer object shape as above,
or `404` with the shared error shape (§9) if the id doesn't exist.

---

## 3. `POST /api/customers` — powers Customer Creation (final wizard step)

**Request body:** every field the wizard collects **except** server-assigned
ones — i.e. the Customer object above minus `id`, `createdAt`, `createdBy`,
`kycStatus`, `documents`, `activity`, `updatedAt`, `updatedBy`.

**Server responsibilities:**
- Generate `id` (format `C###`, sequential — client never supplies it)
- Reject duplicate PAN (case-insensitive) with `409` and a `fieldErrors` entry
  for `pan` — the wizard already runs a client-side duplicate check as an
  early warning, but the server check is authoritative
- Set `createdAt` (today, `YYYY-MM-DD`), `createdBy` (from the authenticated
  session, not the client)
- Set initial `kycStatus: "Pending"` and seed `kycDetails.remarks`
- Seed the first `activity` entry: `"Customer registered via <source>"`

**Response `201`:** the full created Customer object (same shape as §1), so
the wizard's success screen can render it as-is.

---

## 4. `PATCH /api/customers/{id}` — powers every in-place edit

Backs Customer Details profile edits (Overview/Employment/Financial tabs) and
the Change Status modal. **Request body:** partial `Customer` — only the
fields being changed. Server sets `updatedAt`/`updatedBy` (never trust these
from the client) and should write its own audit-trail row rather than trusting
a client-supplied one. Returns the full updated Customer object (`200`).

---

## 5. `POST /api/customers/{id}/kyc-status/advance` — powers Onboarding Requests actions

Backs the "Mark In Review" / "Verify" button. No request body — the server
owns the `Pending → In Review → Verified` state machine so a double-click
can't skip a step. When the new status is `Verified`, stamp
`kycDetails.verificationDate` with today's date. Appends its own activity
entry (`"KYC status moved to <status>"`). Returns the full updated Customer
object (`200`).

---

## 6. `POST /api/customers/{id}/activity` — manual activity log entries

**Request body:** `{ "description": "..." }`. Server assigns the entry's
`id`, `date`, and `actor` (from the authenticated session — never from the
client). Returns the full updated Customer object (`200`) with the new entry
appended to `activity`.

---

## 7. `POST /api/customers/import` — powers Import

- **Content-Type:** `multipart/form-data`, single field named `file`
- **File constraints (enforce server-side, don't trust the client):** `.csv` only, reject over 5 MB (`413`), cap at 2000 data rows
- **CSV column headers expected** (same as Export produces — round-trippable): `id, name, type, status, statusReason, source, consumerAppCustomerId, registeredBranch, dob, gender, pan, aadhaar, mobile, email, address.type, address.line1, address.line2, address.city, address.district, address.state, address.country, address.pincode, employment.type, employment.employerOrBusinessName, employment.designationOrBusinessType, employment.startDate, financial.monthlyNetIncome, financial.otherMonthlyIncome, financial.existingMonthlyObligations, kycStatus, kycDetails.referenceNumber, kycDetails.verificationDate, kycDetails.verificationSource, createdAt, createdBy, updatedAt, updatedBy`
- **Required per row:** `name`, `pan`, `mobile`, `email` — a row missing any of these is skipped, not rejected outright (the whole import doesn't fail because of one bad row)
- **Duplicate check:** reject a row whose `pan` already exists in the DB (case-insensitive) — skip it, don't overwrite the existing record
- **Validation:** PAN format `^[A-Z]{5}[0-9]{4}[A-Z]$`, mobile 10 digits, email format — same rules already enforced client-side in `customerConstants.ts` (`validateMobile`, `validateEmail`, `validatePincode`), so the backend is a second, authoritative layer of the same rules, not a divergent one
- **ID generation:** server assigns `id` (client-provided `id` column, if present, is ignored)

**Response `200`:**
```json
{
  "importedCount": 42,
  "imported": [ /* full Customer objects for the created rows */ ],
  "skipped": [
    { "row": 7, "reason": "Missing required field (name, pan, mobile, or email)" },
    { "row": 15, "reason": "Duplicate PAN ABCDE1234F" }
  ]
}
```
`row` is 1-indexed against the file including the header row (row 2 = first data row), matching what `parseCustomersCSV()` already reports today.

**Error responses:** `400` malformed CSV, `413` file too large — body `{ "errorCode": "...", "message": "..." }` (see §9).

---

## 8. `GET /api/customers/export` — powers Export

Same query params as `GET /api/customers` **except pagination** (`page`/`pageSize` are
ignored — export always returns every matching row, not just the current page) plus:

| Param | Type | Notes |
|---|---|---|
| `format` | `csv` \| `xlsx` | default `csv` |

**Response `200`:** the file itself, not JSON.
- `Content-Type: text/csv; charset=utf-8` (or the xlsx MIME type)
- `Content-Disposition: attachment; filename="customers-2026-08-13.csv"`
- Same column set as the Import CSV above, so a round-trip Export → edit → Import works.

**Important:** apply the exact same filter logic as `GET /api/customers` (share one
query-building method server-side) — "Export" is documented everywhere in the UI as
"export what I'm currently looking at," so the two endpoints must never disagree
about which rows match a given filter set.

---

## 9. Shared error shape

Every non-2xx response from any endpoint above:
```json
{
  "errorCode": "VALIDATION_ERROR",
  "message": "A human-readable, safe-to-display message.",
  "fieldErrors": [{ "field": "pan", "message": "PAN must be in the format AAAAA9999A" }]
}
```
`fieldErrors` is omitted where not applicable. The frontend's `ApiError` class
(`apiClient.ts`, alongside this file) already expects exactly this shape.

---

## Rollout

1. Implement the endpoints above against Oracle (see the `CUSTOMER` table
   schema from the Auth/Customer Phase 1 backend work, if reusing that project —
   otherwise map to whatever persistence layer this codebase ends up using).
2. Set `VITE_API_BASE_URL` (see `.env.example`) to the running backend's URL.
3. Nothing else changes — every function in `customerApi.ts` starts succeeding
   instead of throwing `ApiUnavailableError`, and each screen stops falling
   back to local data automatically (see `isBackendConfigured()` / the
   `usingLocalData` state in each component).
4. See `/BACKEND_INTEGRATION_GUIDE.md` at the project root for the
   step-by-step frontend wiring (already done) and how to verify the cutover.
