/**
 * Customer Management API client.
 *
 * This file is the authoritative contract for what the Java/Spring Boot
 * backend needs to expose for the entire Customer Management module
 * (Customer Creation, Onboarding Requests, Customer Details — Refresh,
 * Import, Export, Create, Update, KYC status advance, Activity log) to
 * work for real. See CUSTOMER_API_CONTRACT.md alongside this module for
 * the same contract written out as endpoint-by-endpoint documentation
 * (request params, response JSON shape, status codes) — keep both in
 * sync if either changes.
 *
 * No backend exists yet, so every function here will throw
 * ApiUnavailableError until VITE_API_BASE_URL is set to a running Spring
 * Boot instance that implements these endpoints. Callers (CustomerCreation.tsx,
 * OnboardingRequests.tsx, CustomerDetails.tsx) catch that specific error and
 * fall back to the local/mock data path (the in-memory CUSTOMERS array in
 * src/data.ts) - see customerIO.ts - so the app keeps working today.
 */

import { apiRequest, ApiUnavailableError, isBackendConfigured } from './apiClient'
import type { Customer, CustomerType, CustomerSource, CustomerActiveStatus, KYCStatus } from '../../../types'

export { ApiUnavailableError, isBackendConfigured }

// ── Refresh (list) ───────────────────────────────────────────────────────

export interface CustomerListQuery {
  page?: number          // 1-indexed to match the UI's existing Pagination component
  pageSize?: number
  search?: string
  type?: CustomerType | 'All'
  source?: CustomerSource | 'All'
  kycStatus?: KYCStatus | 'All'
  activeStatus?: CustomerActiveStatus | 'All'
  registeredFrom?: string  // ISO date
  registeredTo?: string    // ISO date
}

export interface CustomerListResponse {
  items: Customer[]
  page: number
  pageSize: number
  totalItems: number
  totalPages: number
}

/**
 * GET /api/customers
 * Backs the Refresh button and the initial list load. Spring Boot side:
 * a @GetMapping("/api/customers") returning Page<CustomerDto> mapped into
 * this shape (page is 1-indexed here, so subtract 1 for Spring Data's
 * Pageable if using it directly).
 */
export function fetchCustomers(query: CustomerListQuery, signal?: AbortSignal): Promise<CustomerListResponse> {
  return apiRequest<CustomerListResponse>('/api/customers', {
    method: 'GET',
    query: {
      page: query.page,
      pageSize: query.pageSize,
      search: query.search || undefined,
      type: query.type && query.type !== 'All' ? query.type : undefined,
      source: query.source && query.source !== 'All' ? query.source : undefined,
      kycStatus: query.kycStatus && query.kycStatus !== 'All' ? query.kycStatus : undefined,
      activeStatus: query.activeStatus && query.activeStatus !== 'All' ? query.activeStatus : undefined,
      registeredFrom: query.registeredFrom || undefined,
      registeredTo: query.registeredTo || undefined,
    },
    signal,
  })
}

/**
 * GET /api/customers/{id}
 * Fetches a single Customer 360 record. Not on the hot path today (the
 * list already carries full records), but needed once pagination means
 * a given customer might not be in the currently-loaded page - e.g. a
 * deep link straight into Customer Details for one id.
 */
export function fetchCustomerById(id: string, signal?: AbortSignal): Promise<Customer> {
  return apiRequest<Customer>(`/api/customers/${encodeURIComponent(id)}`, {
    method: 'GET',
    signal,
  })
}

// ── Create ────────────────────────────────────────────────────────────────

/** Payload accepted by POST /api/customers - everything the Customer
 * Creation wizard collects except server-assigned fields (id, createdAt,
 * createdBy, kycStatus, documents, activity). */
export type CreateCustomerPayload = Omit<
  Customer,
  'id' | 'createdAt' | 'createdBy' | 'kycStatus' | 'documents' | 'activity' | 'updatedAt' | 'updatedBy'
>

/**
 * POST /api/customers
 * Backs the Customer Creation wizard's final "Submit" step. The backend
 * owns id generation, duplicate-PAN rejection, and initial kycStatus
 * ('Pending'), and should return the fully-formed Customer record
 * (including the seeded "Customer registered via <source>" activity
 * entry) so the UI can show it as-is on the success screen.
 */
export function createCustomer(payload: CreateCustomerPayload, signal?: AbortSignal): Promise<Customer> {
  return apiRequest<Customer>('/api/customers', {
    method: 'POST',
    body: payload,
    signal,
  })
}

// ── Update ───────────────────────────────────────────────────────────────

/**
 * PATCH /api/customers/{id}
 * Backs every in-place edit made from the Customer Details profile
 * (Overview/Employment/Financial tab edits, the Change Status modal,
 * etc). Partial body - only changed fields need to be sent. Server sets
 * updatedAt/updatedBy and should append its own audit-trail entry
 * server-side rather than trusting a client-supplied one.
 */
export function updateCustomer(id: string, patch: Partial<Customer>, signal?: AbortSignal): Promise<Customer> {
  return apiRequest<Customer>(`/api/customers/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: patch,
    signal,
  })
}

// ── Onboarding / KYC status ─────────────────────────────────────────────────

/**
 * POST /api/customers/{id}/kyc-status/advance
 * Backs the "Mark In Review" / "Verify" action in Onboarding Requests.
 * Server-side owns the Pending -> In Review -> Verified state machine
 * (so the client can't skip a step by calling this twice quickly) and
 * stamps kycDetails.verificationDate when the new status is 'Verified'.
 * Returns the updated Customer so the row can re-render from the
 * authoritative record.
 */
export function advanceOnboardingStatus(id: string, signal?: AbortSignal): Promise<Customer> {
  return apiRequest<Customer>(`/api/customers/${encodeURIComponent(id)}/kyc-status/advance`, {
    method: 'POST',
    signal,
  })
}

// ── Activity log ─────────────────────────────────────────────────────────

/**
 * POST /api/customers/{id}/activity
 * Backs manual activity-log entries added from the Customer Details
 * Activity tab. Server assigns the entry id/date/actor (from the
 * authenticated session) - the client only supplies the description.
 */
export function addCustomerActivity(id: string, description: string, signal?: AbortSignal): Promise<Customer> {
  return apiRequest<Customer>(`/api/customers/${encodeURIComponent(id)}/activity`, {
    method: 'POST',
    body: { description },
    signal,
  })
}

// ── Import ────────────────────────────────────────────────────────────────

export interface CustomerImportSkippedRow {
  row: number
  reason: string
}

export interface CustomerImportResponse {
  importedCount: number
  imported: Customer[]
  skipped: CustomerImportSkippedRow[]
}

/**
 * POST /api/customers/import (multipart/form-data, field name "file")
 * Backs the Import button. The backend owns validation (required fields,
 * PAN format, duplicate-PAN detection against the DB) and returns which
 * rows landed vs. were skipped and why, same shape the current client-side
 * parseCustomersCSV() already produces - so ImportSummaryModal in
 * customerUI.tsx needs no changes either way.
 *
 * Server should reject (413) files over ~5MB and cap row count (e.g. 2000)
 * server-side too - the file's size/type is not something the client can
 * be trusted to enforce alone.
 */
export function importCustomersFile(file: File, signal?: AbortSignal): Promise<CustomerImportResponse> {
  const formData = new FormData()
  formData.append('file', file)
  return apiRequest<CustomerImportResponse>('/api/customers/import', {
    method: 'POST',
    formData,
    signal,
  })
}

// ── Export ───────────────────────────────────────────────────────────────

export interface CustomerExportQuery extends CustomerListQuery {
  format?: 'csv' | 'xlsx'
}

/**
 * GET /api/customers/export (streamed file download, not JSON)
 * Backs the Export button. Takes the SAME filter params as fetchCustomers
 * so "export what I'm currently looking at" matches what's on screen -
 * the backend should apply identical filter logic to both endpoints
 * (ideally sharing one query-building method server-side) so they can
 * never drift apart. Response: Content-Type text/csv (or the xlsx
 * equivalent) with a Content-Disposition: attachment header; body is the
 * file bytes, not a JSON envelope.
 */
export async function exportCustomers(query: CustomerExportQuery, signal?: AbortSignal): Promise<Blob> {
  return apiRequest<Blob>('/api/customers/export', {
    method: 'GET',
    query: {
      format: query.format ?? 'csv',
      search: query.search || undefined,
      type: query.type && query.type !== 'All' ? query.type : undefined,
      source: query.source && query.source !== 'All' ? query.source : undefined,
      kycStatus: query.kycStatus && query.kycStatus !== 'All' ? query.kycStatus : undefined,
      activeStatus: query.activeStatus && query.activeStatus !== 'All' ? query.activeStatus : undefined,
      registeredFrom: query.registeredFrom || undefined,
      registeredTo: query.registeredTo || undefined,
    },
    expectBlob: true,
    signal,
  })
}
