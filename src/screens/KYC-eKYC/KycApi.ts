import type {
  Customer,
  CustomerDocumentRecord,
  DocumentStatus,
  Signatory,
} from "../../types";

export const REQUIRED_DOC_TYPES = [
  "PAN Card",
  "Aadhaar Card",
  "Income Proof",
  "Address Proof",
  "Signature",
  "Photo",
];

export const REQUIRED_ENTITY_DOC_TYPES = [
  "Certificate of Incorporation",
  "GST Certificate",
  "Company PAN",
  "MOA/AOA",
  "Registered Address Proof",
];

export const DOC_COLOR: Record<DocumentStatus, string> = {
  Verified: "#22c55e",
  Pending: "#f5a623",
  Missing: "#6a8298",
  Rejected: "#f0455f",
};

export function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

export function docFor(
  customer: Customer,
  type: string,
): CustomerDocumentRecord | undefined {
  return customer.documents.find((d) => d.type === type);
}

export function entityDocFor(
  customer: Customer,
  type: string,
): CustomerDocumentRecord | undefined {
  return customer.entityDocuments?.find((d) => d.type === type);
}

export function signatoryDocFor(
  signatory: Signatory,
  type: string,
): CustomerDocumentRecord | undefined {
  return signatory.documents.find((d) => d.type === type);
}

export function verifyDocumentApi(
  doc: CustomerDocumentRecord,
  outcome: "Verified" | "Rejected",
): Promise<CustomerDocumentRecord> {
  const updatedDoc: CustomerDocumentRecord = {
    ...doc,
    status: outcome,
    verifiedDate: outcome === "Verified" ? todayISO() : undefined,
    verifiedBy: outcome === "Verified" ? "CURRENT_USER" : undefined,
  };

  return Promise.resolve(updatedDoc);
}

// Approve KYC for a customer once all required documents are verified.
export function approveKycApi(
  kycDetails: Customer["kycDetails"],
): Promise<Partial<Customer>> {
  return Promise.resolve({
    kycStatus: "Verified",
    kycDetails: {
      ...kycDetails,
      verificationDate: todayISO(),
      verificationSource: "Manual",
    },
  });
}

// Reject KYC with a reason.
export function rejectKycApi(
  kycDetails: Customer["kycDetails"],
  reason: string,
): Promise<Partial<Customer>> {
  return Promise.resolve({
    kycStatus: "Rejected",
    kycDetails: {
      ...kycDetails,
      remarks: reason,
    },
  });
}

// Save reviewer notes.
export function saveKycNotesApi(
  kycDetails: Customer["kycDetails"],
  notes: string,
): Promise<Partial<Customer>> {
  return Promise.resolve({
    kycDetails: {
      ...kycDetails,
      remarks: notes,
    },
  });
}

// eKYC: Aadhaar OTP

export function requestAadhaarOtpApi(): Promise<void> {
  return new Promise((resolve) => {
    window.setTimeout(resolve, 800);
  });
}

export function checkAadhaarOtpApi(
  otp: string,
): Promise<{ success: boolean; error?: string }> {
  return new Promise((resolve) => {
    window.setTimeout(() => {
      if (otp !== "123456") {
        resolve({
          success: false,
          error: "Incorrect OTP. Demo code is 123456.",
        });
        return;
      }
      resolve({ success: true });
    }, 900);
  });
}

export function buildAadhaarVerifiedDoc(
  customerId: string,
  existing: CustomerDocumentRecord | undefined,
  aadhaarNumber: string,
): CustomerDocumentRecord {
  return {
    id: existing?.id ?? `DOC-${customerId}-AadhaarCard`,
    type: "Aadhaar Card",
    reference: aadhaarNumber,
    status: "Verified",
    uploadedDate: existing?.uploadedDate ?? todayISO(),
    verifiedDate: todayISO(),
    verifiedBy: "Aadhaar eKYC (OTP)",
  };
}

// eKYC: Face verification

export function submitFaceVerificationApi(): Promise<void> {
  return new Promise((resolve) => {
    window.setTimeout(resolve, 1200);
  });
}

export function buildFaceVerifiedDoc(
  customerId: string,
  existing: CustomerDocumentRecord | undefined,
): CustomerDocumentRecord {
  return {
    id: existing?.id ?? `DOC-${customerId}-Photo`,
    type: "Photo",
    reference: "Face capture submitted",
    status: "Verified",
    uploadedDate: existing?.uploadedDate ?? todayISO(),
    verifiedDate: todayISO(),
    verifiedBy: "Face Verification",
  };
}
