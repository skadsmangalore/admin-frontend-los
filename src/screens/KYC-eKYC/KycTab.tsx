import { useEffect, useState } from "react";
import type { Customer, CustomerDocumentRecord } from "../../types";
import {
  REQUIRED_DOC_TYPES,
  DOC_COLOR,
  docFor,
  verifyDocumentApi,
  approveKycApi,
  rejectKycApi,
  saveKycNotesApi,
} from "./KycApi";

function WorkflowStep({
  label,
  active,
  done,
}: {
  label: string;
  active?: boolean;
  done?: boolean;
}) {
  return (
    <div className="flex items-center gap-2">
      <div
        className="w-5 h-5 rounded-full flex items-center justify-center text-[9px] font-mono font-bold shrink-0"
        style={{
          background: done ? "#22c55e22" : active ? "#5ba3ff22" : "#1a2030",
          color: done ? "#22c55e" : active ? "#5ba3ff" : "#3a5060",
          border: `1px solid ${
            done ? "#22c55e44" : active ? "#5ba3ff44" : "#1a2030"
          }`,
        }}
      >
        {done ? "✓" : "·"}
      </div>
      <span
        className="text-[10px] font-mono"
        style={{
          color: done ? "#22c55e" : active ? "#c8d8e8" : "#3a5060",
        }}
      >
        {label}
      </span>
    </div>
  );
}

interface KYCTabProps {
  customer: Customer;
  onUpdateCustomer: (
    patch: Partial<Customer>,
    activityDescription: string,
  ) => void;
}

export default function KYCTab({ customer, onUpdateCustomer }: KYCTabProps) {
  const [notes, setNotes] = useState("");
  const [rejectReason, setRejectReason] = useState("");
  const [showRejectBox, setShowRejectBox] = useState(false);
  const [fileUrls] = useState<Record<string, string>>({});
  const [viewedDocs, setViewedDocs] = useState<Set<string>>(new Set());

  useEffect(() => {
    setNotes("");
    setShowRejectBox(false);
    setRejectReason("");
  }, [customer.id]);

  function getDocumentUrl(doc: CustomerDocumentRecord) {
    return fileUrls[doc.id] ?? doc.reference;
  }

  function viewDocument(doc: CustomerDocumentRecord) {
    const url = getDocumentUrl(doc);

    if (url && /^(blob:|https?:|data:)/.test(url)) {
      window.open(url, "_blank", "noopener");
    }

    setViewedDocs((prev) => new Set(prev).add(doc.id));
  }

  function reviewDocument(docType: string, outcome: "Verified" | "Rejected") {
    const existing = docFor(customer, docType);
    if (!existing) return;

    if (!viewedDocs.has(existing.id)) return;

    verifyDocumentApi(existing, outcome).then((updatedDoc) => {
      const nextDocs = customer.documents.map((d) =>
        d.type === docType ? updatedDoc : d,
      );

      onUpdateCustomer({ documents: nextDocs }, `${docType} marked ${outcome}`);
    });
  }

  const allVerified = REQUIRED_DOC_TYPES.every(
    (type) => docFor(customer, type)?.status === "Verified",
  );

  const hasRejected = REQUIRED_DOC_TYPES.some(
    (type) => docFor(customer, type)?.status === "Rejected",
  );

  function approveKYC() {
    if (!allVerified) return;

    approveKycApi(customer.kycDetails).then((patch) => {
      onUpdateCustomer(patch, "KYC approved — all documents verified");
    });
  }

  function rejectKYC() {
    if (!rejectReason.trim()) return;

    const reason = rejectReason.trim();

    rejectKycApi(customer.kycDetails, reason).then((patch) => {
      onUpdateCustomer(patch, `KYC rejected — ${reason}`);
      setRejectReason("");
      setShowRejectBox(false);
    });
  }

  function saveNotes() {
    if (!notes.trim()) return;

    saveKycNotesApi(customer.kycDetails, notes.trim()).then((patch) => {
      onUpdateCustomer(patch, "Reviewer notes updated");
    });
  }

  return (
    <>
      <div
        className="rounded-lg p-4"
        style={{
          background: "#0e1520",
          border: "1px solid #1a2030",
        }}
      >
        <div
          className="text-[9px] font-mono uppercase tracking-wider mb-3"
          style={{ color: "#3a5060" }}
        >
          KYC Verification Workflow
        </div>

        <div className="flex items-center gap-4">
          <WorkflowStep
            label="Documents Uploaded"
            done={customer.documents.length > 0}
          />
          <div className="flex-1 h-px" style={{ background: "#1a2030" }} />

          <WorkflowStep
            label="Pending"
            active={customer.kycStatus === "Pending"}
            done={
              customer.kycStatus === "In Review" ||
              customer.kycStatus === "Verified" ||
              customer.kycStatus === "Rejected"
            }
          />
          <div className="flex-1 h-px" style={{ background: "#1a2030" }} />

          <WorkflowStep
            label="In Review"
            active={customer.kycStatus === "In Review"}
            done={
              customer.kycStatus === "Verified" ||
              customer.kycStatus === "Rejected"
            }
          />
          <div className="flex-1 h-px" style={{ background: "#1a2030" }} />

          <WorkflowStep
            label="Verified"
            done={customer.kycStatus === "Verified"}
          />
          <div className="flex-1 h-px" style={{ background: "#1a2030" }} />

          <WorkflowStep
            label="Rejected"
            done={customer.kycStatus === "Rejected"}
          />
        </div>
      </div>

      <div
        className="rounded-lg overflow-hidden"
        style={{ border: "1px solid #1a2030" }}
      >
        <div
          className="px-4 py-3"
          style={{
            background: "#0a0f1a",
            borderBottom: "1px solid #1a2030",
          }}
        >
          <div
            className="text-[9px] font-mono uppercase tracking-wider"
            style={{ color: "#3a5060" }}
          >
            KYC Document Verification
          </div>
          <div
            className="text-[9px] font-mono mt-1"
            style={{ color: "#3a5060" }}
          >
            Documents were uploaded during Customer Creation. Review them here.
          </div>
        </div>

        <div className="p-4 grid grid-cols-3 gap-3">
          {REQUIRED_DOC_TYPES.map((docType) => {
            const doc = docFor(customer, docType);
            const status = doc?.status ?? "Missing";
            const color = DOC_COLOR[status];
            const hasBeenViewed = doc ? viewedDocs.has(doc.id) : false;

            return (
              <div
                key={docType}
                className="p-3 rounded"
                style={{
                  background: "#0a0f1a",
                  border: `1px solid ${color}30`,
                }}
              >
                <div className="flex items-start justify-between mb-2">
                  <span
                    className="text-[10px] font-medium"
                    style={{ color: "#c8d8e8" }}
                  >
                    {docType}
                  </span>

                  <span
                    className="text-[8px] font-mono px-1 py-0.5 rounded"
                    style={{
                      color,
                      background: color + "18",
                      border: `1px solid ${color}44`,
                    }}
                  >
                    {status}
                  </span>
                </div>

                {!doc && (
                  <div
                    className="text-[9px] font-mono"
                    style={{ color: "#6a8298" }}
                  >
                    Not uploaded
                  </div>
                )}

                {doc && status === "Verified" && (
                  <div>
                    <div
                      className="text-[9px] font-mono"
                      style={{ color: "#3a5060" }}
                    >
                      Verified: {doc.verifiedDate}
                    </div>
                    <div
                      className="text-[9px] font-mono"
                      style={{ color: "#3a5060" }}
                    >
                      By: {doc.verifiedBy}
                    </div>

                    <button
                      onClick={() => viewDocument(doc)}
                      className="w-full py-1 text-[9px] font-mono rounded mt-2"
                      style={{
                        background: "#5ba3ff22",
                        color: "#5ba3ff",
                        border: "1px solid #5ba3ff44",
                      }}
                    >
                      View Document
                    </button>
                  </div>
                )}

                {doc && (status === "Pending" || status === "Rejected") && (
                  <div className="mt-1 space-y-1">
                    <button
                      onClick={() => viewDocument(doc)}
                      className="w-full py-1 text-[9px] font-mono rounded"
                      style={{
                        background: "#5ba3ff22",
                        color: "#5ba3ff",
                        border: "1px solid #5ba3ff44",
                      }}
                    >
                      {hasBeenViewed ? "Document Viewed ✓" : "View Document"}
                    </button>

                    <div className="flex gap-1">
                      <button
                        onClick={() => reviewDocument(docType, "Verified")}
                        disabled={!hasBeenViewed}
                        title={!hasBeenViewed ? "Open the document first" : ""}
                        className="flex-1 py-1 text-[9px] font-mono rounded"
                        style={{
                          background: hasBeenViewed ? "#22c55e22" : "#1a2030",
                          color: hasBeenViewed ? "#22c55e" : "#3a5060",
                          border: `1px solid ${
                            hasBeenViewed ? "#22c55e44" : "#1a2030"
                          }`,
                          cursor: hasBeenViewed ? "pointer" : "not-allowed",
                        }}
                      >
                        Verify
                      </button>

                      <button
                        onClick={() => reviewDocument(docType, "Rejected")}
                        disabled={!hasBeenViewed}
                        title={!hasBeenViewed ? "Open the document first" : ""}
                        className="flex-1 py-1 text-[9px] font-mono rounded"
                        style={{
                          background: hasBeenViewed ? "#f0455f22" : "#1a2030",
                          color: hasBeenViewed ? "#f0455f" : "#3a5060",
                          border: `1px solid ${
                            hasBeenViewed ? "#f0455f44" : "#1a2030"
                          }`,
                          cursor: hasBeenViewed ? "pointer" : "not-allowed",
                        }}
                      >
                        Reject
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Reviewer notes */}
      <div
        className="rounded-lg p-4"
        style={{
          background: "#0e1520",
          border: "1px solid #1a2030",
        }}
      >
        <div
          className="text-[9px] font-mono uppercase tracking-wider mb-2"
          style={{ color: "#3a5060" }}
        >
          Reviewer Notes
        </div>

        <textarea
          className="w-full h-20 text-[11px] p-2 rounded resize-none outline-none font-mono"
          style={{
            background: "#0a0f1a",
            border: "1px solid #1a2030",
            color: "#c8d8e8",
          }}
          placeholder="Add verification notes..."
          value={notes || customer.kycDetails.remarks || ""}
          onChange={(e) => setNotes(e.target.value)}
        />

        <button
          onClick={saveNotes}
          disabled={!notes.trim()}
          className="mt-2 px-3 py-1.5 text-[10px] font-mono font-medium rounded"
          style={{
            background: notes.trim() ? "#5ba3ff" : "#1a2030",
            color: notes.trim() ? "#000" : "#3a5060",
          }}
        >
          Save Notes
        </button>
      </div>
    </>
  );
}
