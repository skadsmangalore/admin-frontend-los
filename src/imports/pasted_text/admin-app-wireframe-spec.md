1. Customer Management (admin) — 3 screens
Screen	Contents	Layout
Customer List/Search	Searchable/filterable table, status tags, bulk actions	Data table with filter bar + saved views
Customer 360 Profile	All loans, docs, KYC status, communication history in tabs	Header summary + tabbed detail panel
Activity/Interaction Log	Timeline of calls, emails, system events per customer	Right-side drawer or dedicated tab, timeline list
2. Loan Product Master (admin) — 3 screens
Screen	Contents	Layout
Product List	All loan products, status (active/draft), quick edit	Data table + "Add Product" CTA
Add/Edit Product Form	Name, rate range, tenure, fees, eligibility rules	Multi-tab form (basic info / pricing / rules)
Rate Card Configuration	Risk-based pricing matrix, tenure/amount slabs	Editable grid/matrix table
3. Document Management (admin) — 2 screens
Screen	Contents	Layout
Verification Queue	Pending docs across customers, priority/SLA flags	Data table with filters + row-level actions
Document Viewer	Zoomable doc preview, approve/reject with reason, annotation tools	Split-pane: list left, viewer + action panel right
4. KYC & CKYC (admin) — 2 screens
Screen	Contents	Layout
KYC Verification Queue	Pending KYC cases, method used, aging	Data table with status filters
KYC Detail	CKYC match/mismatch fields, source docs, verify/reject	Split-pane: case list left, detail + doc preview right
5. Credit Bureau Integration — 2 screens
Screen	Contents	Layout
Bureau Consent Log	Consent captured per application, timestamp, bureau used	Data table
Credit Report Viewer	Score, trade lines, DPD history, enquiry history	Report layout: score header + expandable sections
6. AI-Based Underwriting — 4 screens
Screen	Contents	Layout
Underwriting Dashboard	Queue with AI risk scores, flags, SLA status	Data table with score/risk color-coding
AI Recommendation Detail	Score breakdown, feature-level explainability, flagged reasons	Two-column: application summary left, model explanation right
Manual Override/Notes	Override decision, justification notes, approver sign-off	Form panel within detail view
Policy/Rule Configuration	Editable underwriting rules, thresholds, weightages	Rule-builder table/form
7. Loan Approval Workflow — 4 screens
Screen	Contents	Layout
Approval Queue	Applications by stage/level, aging, assignee	Kanban (by stage) or table view toggle
Application Detail	Full application recap, approve/reject/query actions, comments	Two-column: data summary left, action/comment panel right
Approval Hierarchy View	Multi-level sign-off chain, current stage indicator	Vertical stepper/org-chart style view
Query/Clarification Thread	Back-and-forth notes between underwriter and RM/customer	Threaded comment view attached to application
8. Sanction Letter (admin) — 2 screens
Screen	Contents	Layout
Template Editor	Editable clauses/placeholders, branding	Form/editor + live preview pane
Generate & Send	Auto-filled preview, send/download/email actions	Preview pane + action bar
9. Loan Agreement (admin) — 1 screen
Screen	Contents	Layout
Agreement Template Management	Clause library, versioning, effective-date control	Table of templates + editor drawer
10. Disbursement (admin) — 2 screens
Screen	Contents	Layout
Disbursement Processing Dashboard	Pending/processed disbursements, bank integration status	Data table with status filters
Batch Approval Screen	Multi-select disbursements, bulk approve, failure log	Table + bulk-action toolbar
11. Repayment Schedule (admin) — 3 screens
Screen	Contents	Layout
Collections Dashboard	Overdue trends, collection KPIs, agent performance	Dashboard: KPI cards + charts
Overdue/NPA Bucket View	Accounts by DPD bucket, contact status	Data table grouped by bucket
Restructuring/Waiver Screen	Case detail, proposed new schedule, approval action	Form + before/after schedule comparison
12. Audit Trail — 2 screens
Screen	Contents	Layout
Audit Log Search/Filter	Filter by user/module/date/action type	Data table with advanced filter bar
Audit Event Detail	Who/what/when, before-after value diff	Expandable row or side drawer
13. Reports & MIS — 3 screens
Screen	Contents	Layout
Reports Dashboard	KPI tiles, disbursement/NPA/TAT charts	Dashboard grid, filterable date range
Report Builder	Field/metric selection, filters, grouping	Form-driven builder + live preview table
Scheduled/Export Reports	Saved reports, schedule frequency, export formats	Table list + schedule config modal
14. User & Role Management — 4 screens
Screen	Contents	Layout
User List	All staff users, role, status, last login	Data table with filters
Add/Edit User	Name, role assignment, module access	Form modal/drawer
Role & Permission Matrix	Roles vs. modules/actions grid (view/edit/approve)	Editable permission matrix/grid
Admin Action Log	Sensitive actions by admins (role changes, overrides)	Data table, filterable

Admin Web App subtotal: 5 (shell) + 37 (modules) = ~42 screens

Global/shared screens — Borrower App only (Part A) — ~8 screens

Splash, Onboarding carousel, Login/Auth, Home Dashboard, Notifications, Settings, Help/Support/Chat, Empty/Error states.

(Part B's own shell/global screens are counted above and are not shared with Part A — the two apps use different navigation paradigms: mobile single-column vs. web sidebar+table.)

Totals
Borrower App only: 34 module screens + 8 global = ~42 templates
Admin Web App only: 37 module screens + 5 shell/global = ~42 templates
Full system (Borrower App + Admin Web App): ~84 templates
Layout system recommendation

Standardize on a small set of reusable layout patterns rather than designing each screen from scratch:

Form/Wizard (application, KYC, agreement) — stepper header, single-column fields, sticky bottom CTA
Dashboard (underwriting, collections, reports) — KPI cards + filterable table/chart
List + Detail split-pane (queues, document review, audit) — left list, right detail panel
Document/Report viewer (agreement, sanction letter, credit report) — scrollable doc + action bar
Status/Tracker (application status, disbursement, KYC status) — timeline or stepper visualization
Table with bulk actions (user management, disbursement batch) — sortable table, row selection, toolbar