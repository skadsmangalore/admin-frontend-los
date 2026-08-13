Since I already have the exact color tokens and field structure from your actual code, here's a prompt built directly against them — not generic placeholders.

```
Update the existing "Customer Management" screen. This is an ADDITIVE change
only — do not alter, remove, rename, restyle, or reorder any existing field,
column, section, or badge listed below. Do not redesign the layout, spacing,
fonts, or color scheme already in use.

EXISTING ELEMENTS — KEEP EXACTLY AS IS:

Table columns (in this order, unchanged):
Customer ID, Name, Type, PAN, Mobile, Branch, CIBIL, Income/mo, KYC Status, Joined

Detail panel sections (unchanged):
- Profile: PAN, Mobile, Email, Branch, Joined
- Financial Profile: Monthly Income, Annual Income, CIBIL Score, Max Loan Eligibility
- Documents: PAN Card, Aadhaar, Income Proof (Form 16), Bank Statement (6m), Address Proof
- Applications: list of linked loan applications with status badges

Existing filter chips (unchanged): All, Pending, In Review, Verified, Rejected
Existing stats row (unchanged): Total, Verified, In Review, Pending, Rejected

Existing color tokens — reuse these exact values, introduce no new colors:
- Page background: #0a0f1a
- Panel/card background: #0e1520
- Border: #1a2030
- Primary text: #c8d8e8
- Muted/label text: #3a5060
- Secondary text: #6a8298
- Accent (primary action): #5ba3ff
- Success/Verified: #22c55e
- Warning/In Review: #f5a623
- Danger/Rejected: #f0455f
- Neutral/Pending: #6a8298

NEW ADDITIONS — build these four capabilities:

1. ADD NEW CUSTOMER
   Wire the existing "+ New Customer" button (currently a non-functional
   stub) to open a form (modal or right-side panel, matching the existing
   detail panel's visual style) capturing only these fields:
   Name, Type (Individual/Organisation toggle), PAN, Mobile, Email, Branch,
   Monthly Income.
   Do NOT include KYC Status or CIBIL Score as enterable fields in this form
   — KYC Status defaults to "Pending" and is not user-set; CIBIL Score is
   not entered here at all. Customer ID and Joined date are system-generated,
   not shown as inputs.
   On submit, show an inline duplicate-check warning state (styled like the
   existing badges, using the warning color #f5a623) if a matching PAN
   already exists, with options "Continue Anyway" / "View Existing Record".

2. EDIT CUSTOMER
   Add an "Edit" button in the detail panel, next to the existing action
   buttons ("Initiate KYC Review", "New Loan App"), same button style as
   the existing secondary button ("New Loan App").
   Edit opens the same field set as Add New Customer (Name, Type, Mobile,
   Email, Branch, Monthly Income) as editable inputs.
   PAN must render as READ-ONLY (grayed out, using #3a5060 text) whenever
   KYC Status is "Verified" — editable only when KYC Status is Pending,
   In Review, or Rejected.
   KYC Status and CIBIL Score are never editable from this form under any
   condition — render them as read-only display values if shown at all.

3. DEACTIVATE / REACTIVATE CUSTOMER
   Add a new "Status" indicator: Active or Inactive, shown as a badge in
   the same visual style as the existing KYC Status badge, using
   Active = #22c55e, Inactive = #6a8298. Place this badge in the table as
   a new rightmost column, and in the detail panel header next to the
   existing KYC Status badge — do not replace or resize any existing
   column/badge to make room; add the new column at the end of the table.
   Add a new filter chip "Active" / "Inactive" alongside the existing five
   filter chips (All, Pending, In Review, Verified, Rejected) — these
   filter on two different fields (KYC Status vs Active Status) and should
   be visually grouped as two separate filter rows, not merged into one.
   Add a "Deactivate" button in the detail panel (same secondary-button
   style, danger-tinted using #f0455f for the icon/text only, not a full
   red button fill). When a customer is Inactive, this button changes to
   "Reactivate" (accent-blue style, #5ba3ff).
   When a customer is Inactive, the existing "New Loan App" button in the
   detail panel should render disabled/grayed out (#3a5060), with a tooltip
   "Reactivate customer to create a new application."

4. DELETE CUSTOMER (SCOPED)
   Add a "Delete" option (text-only or icon button, danger color #f0455f,
   minimal/understated styling — this should look like a rarer, more
   careful action than Edit/Deactivate, not a prominent button) — but ONLY
   render this option when the Applications section shows "No applications
   yet" (i.e., the customer has zero linked loan applications). When the
   customer has any application history, do not render a Delete option at
   all — Deactivate is the only offered action in that case.
   Delete triggers a confirmation dialog (styled consistent with the app's
   existing panel/border/color tokens) stating this action is permanent,
   requiring the user to type the customer's name to confirm before the
   delete button becomes enabled.

Do not add any field, section, button, or color not explicitly listed above.
```

A couple of things worth confirming before you run this: (1) whether Edit should also let PAN change when KYC is *not yet* Verified — I assumed yes above, since a typo fix before verification is reasonable — and (2) whether "type the name to confirm" for Delete is the right friction level for you, or you'd prefer something lighter/heavier. Once you've run this in Figma Make, send me the resulting code and I'll fold the real field/button structure into `Customers.tsx`, the Oracle `customer` table (new `status` column), and the API contract's Customer Management section.