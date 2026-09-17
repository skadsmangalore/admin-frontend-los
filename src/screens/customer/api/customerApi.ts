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
import type { Customer, CustomerType, CustomerSource, CustomerActiveStatus, KYCStatus, CustomerDocumentRecord } from '../customer.types'

export { ApiUnavailableError, isBackendConfigured }

// ── Refresh (list) ───────────────────────────────────────────────────────

export interface CustomerListQuery {
  page?: number          // 1-indexed to match the UI's existing Pagination component
  pageSize?: number
  search?: string
  searchField?: 'name' | 'customerId' | 'pan' | 'mobile' | 'email' | 'aadhaar' | 'memberId' | 'membershipNumber'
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
export interface CustomerBranchDetails {
  /** Branch Master database primary key returned by GET /api/branches. */
  id?: number
  /** Database-independent business branch identifier from Branch Management. */
  branchId: string
  /** Branch master name; never entered manually in Customer Creation. */
  branchName: string
  /** Bank name from Branch Management. */
  bankName: string
  /** IFSC from Branch Management, normalized to uppercase. */
  ifscCode: string
}

export type CreateCustomerPayload = Omit<
  Customer,
  'id' | 'createdAt' | 'createdBy' | 'kycStatus' | 'documents' | 'activity' | 'updatedAt' | 'updatedBy'
> & {
  /** Servicing/onboarding branch metadata. This is not a customer bank account. */
  branchDetails?: CustomerBranchDetails
}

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

export interface CustomerDocumentUploadMetadata {
  /** Logical document category selected in Customer Creation. */
  docType: string
  /** Original filename supplied by the browser. */
  originalFileName: string
  /** Browser MIME type; backend persists CONTENT_TYPE. */
  contentType: string
  /** File size in bytes; backend persists FILE_SIZE. */
  fileSize: number
  /** Client-generated reference used to correlate the upload before DMS assigns DOCUMENT_ID. */
  reference: string
  /** Optional user remarks; backend persists REMARKS. */
  remarks?: string
}

/**
 * POST /api/customers/{customerId}/documents
 * Uploads one customer document as multipart/form-data.
 * The backend should create the Customer Document record with: 
 * DOCUMENT_ID, CUSTOMER_ID, DOC_TYPE, ORIGINAL_FILE_NAME, CONTENT_TYPE,
 * FILE_SIZE, REFERENCE, STATUS, UPLOADED_AT, UPLOADED_BY, VERIFIED_AT,
 * VERIFIED_BY and REMARKS. DOCUMENT_ID, STATUS, UPLOADED_AT and UPLOADED_BY
 * are server-owned; CUSTOMER_ID comes from the URL/customer context.
 */
export async function uploadCustomerDocument(
  customerId: string,
  file: File,
  metadata: CustomerDocumentUploadMetadata,
  signal?: AbortSignal,
): Promise<CustomerDocumentRecord> {
  const formData = new FormData()
  formData.append('file', file, file.name)
  formData.append('type', metadata.docType)
  formData.append('reference', metadata.reference)
  if (metadata.remarks) formData.append('remarks', metadata.remarks)

  return apiRequest<CustomerDocumentRecord>(
    `/api/customers/${encodeURIComponent(customerId)}/documents`,
    {
      method: 'POST',
      formData,
      signal,
    },
  )
}

/** Downloads document bytes through the authenticated API for in-app preview. */
export function downloadCustomerDocument(
  customerId: string,
  documentId: string,
  signal?: AbortSignal,
): Promise<Blob> {
  return apiRequest<Blob>(
    `/api/customers/${encodeURIComponent(customerId)}/documents/${encodeURIComponent(documentId)}/content`,
    {
      method: 'GET',
      expectBlob: true,
      signal,
    },
  )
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
      searchField: query.searchField || undefined,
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

// ── Location Verification / Reverse Geocoding ────────────────────────────

export interface LocationAddressData {
  line1?: string
  line2?: string
  landmark?: string
  city?: string
  district?: string
  state?: string
  country?: string
  pincode?: string
}

/**
 * GET-like call to free OpenStreetMap Nominatim API for reverse geocoding.
 * Takes latitude/longitude and returns address components.
 * 
 * Note: Uses free Nominatim service (must adhere to usage policy).
 * For production, consider switching to Google Maps Geocoding API or
 * Mapbox for higher rate limits and SLA.
 * 
 * @param latitude - GPS latitude coordinate
 * @param longitude - GPS longitude coordinate
 * @returns Promise resolving to parsed address components or null if not found
 */
export async function reverseGeocodeLocation(
  latitude: number,
  longitude: number,
): Promise<LocationAddressData | null> {
  const controller = new AbortController()
  const timeoutId = window.setTimeout(() => controller.abort(), 5000)

  try {
    const response = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}&zoom=18&addressdetails=1`,
      {
        headers: {
          'Accept': 'application/json',
          'User-Agent': 'LOS-Frontend',
        },
        signal: controller.signal,
      }
    )

    if (!response.ok) {
      console.warn(`Reverse geocoding failed with status ${response.status}`)
      return null
    }

    const data = await response.json()
    const address = data.address || {}

    return {
      line1: address.house_number && address.road
        ? `${address.house_number} ${address.road}`
        : address.road || address.house_number || '',
      line2: address.suburb || '',
      landmark: address.amenity || address.shop || '',
      city: address.city || address.town || address.village || '',
      district: address.county || '',
      state: address.state || '',
      country: address.country || 'India',
      pincode: address.postcode || '',
    }
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      console.warn('Reverse geocoding timed out')
    } else {
      console.warn('Reverse geocoding unavailable', error)
    }
    return null
  } finally {
    window.clearTimeout(timeoutId)
  }
}
