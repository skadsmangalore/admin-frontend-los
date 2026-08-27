import { useEffect, useState } from "react";
import type { Customer, CustomerDocumentRecord } from "../../types";
import {
  REQUIRED_DOC_TYPES,
  REQUIRED_ENTITY_DOC_TYPES,
  DOC_COLOR,
  docFor,
  entityDocFor,
  signatoryDocFor,
  verifyDocumentApi,
  saveKycNotesApi,
} from "./KycApi";

function WorkflowStep({
  label,
  active,
  done,
  rejected,
}: {
  label: string;
  active?: boolean;
  done?: boolean;
  rejected?: boolean;
}) {
  return (
    <div className="flex items-center gap-2">
      <div
        className="w-5 h-5 rounded-full flex items-center justify-center text-[9px] font-mono font-bold shrink-0"
        style={{
          background: done ? "#22c55e22" : active ? "#5ba3ff22" : "#1a2030",
          color: rejected
            ? "#f0455f"
            : done
              ? "#22c55e"
              : active
                ? "#5ba3ff"
                : "#3a5060",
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
          color: rejected
            ? "#f0455f"
            : done
              ? "#22c55e"
              : active
                ? "#c8d8e8"
                : "#3a5060",
        }}
      >
        {label}
      </span>
    </div>
  );
}

interface DocumentCardProps {
  docType: string;
  doc?: CustomerDocumentRecord;
  viewed: boolean;
  onView: (doc: CustomerDocumentRecord) => void;
  onVerify: (docType: string) => void;
  onReject: (docType: string) => void;
}

function DocumentCard({
  docType,
  doc,
  viewed,
  onView,
  onVerify,
  onReject,
}: DocumentCardProps) {
  const status = doc?.status ?? "Missing";
  const color = DOC_COLOR[status];

  return (
    <div
      className="p-3 rounded"
      style={{
        background: "#0a0f1a",
        border: `1px solid ${color}30`,
      }}
    >
      <div className="flex items-start justify-between mb-2">
        <span className="text-[10px] font-medium" style={{ color: "#c8d8e8" }}>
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
        <div className="text-[9px] font-mono" style={{ color: "#6a8298" }}>
          Not uploaded
        </div>
      )}

      {doc && status === "Verified" && (
        <div>
          <div className="text-[9px] font-mono" style={{ color: "#3a5060" }}>
            Verified Date: {doc.verifiedDate}
          </div>
          <div className="text-[9px] font-mono" style={{ color: "#3a5060" }}>
            Verified By: {doc.verifiedBy}
          </div>

          <button
            onClick={() => onView(doc)}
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

      {doc && status === "Pending" && (
        <div className="mt-1 space-y-1">
          <button
            onClick={() => onView(doc)}
            className="w-full py-1 text-[9px] font-mono rounded"
            style={{
              background: "#5ba3ff22",
              color: "#5ba3ff",
              border: "1px solid #5ba3ff44",
            }}
          >
            {viewed ? "Document Viewed ✓" : "View Document"}
          </button>

          <div className="flex gap-1">
            <button
              onClick={() => onVerify(docType)}
              disabled={!viewed}
              title={!viewed ? "Open the document first" : ""}
              className="flex-1 py-1 text-[9px] font-mono rounded"
              style={{
                background: viewed ? "#22c55e22" : "#1a2030",
                color: viewed ? "#22c55e" : "#3a5060",
                border: `1px solid ${viewed ? "#22c55e44" : "#1a2030"}`,
                cursor: viewed ? "pointer" : "not-allowed",
              }}
            >
              Verify
            </button>

            <button
              onClick={() => onReject(docType)}
              disabled={!viewed}
              title={!viewed ? "Open the document first" : ""}
              className="flex-1 py-1 text-[9px] font-mono rounded"
              style={{
                background: viewed ? "#f0455f22" : "#1a2030",
                color: viewed ? "#f0455f" : "#3a5060",
                border: `1px solid ${viewed ? "#f0455f44" : "#1a2030"}`,
                cursor: viewed ? "pointer" : "not-allowed",
              }}
            >
              Reject
            </button>
          </div>
        </div>
      )}

      {doc && status === "Rejected" && (
        <div className="mt-1 space-y-2">
          <div className="text-[9px] font-mono" style={{ color: "#f0455f" }}>
            Document rejected
          </div>

          <button
            onClick={() => onView(doc)}
            className="w-full py-1 text-[9px] font-mono rounded"
            style={{
              background: "#5ba3ff22",
              color: "#5ba3ff",
              border: "1px solid #5ba3ff44",
            }}
          >
            View Document
          </button>

          <button
            onClick={() => onVerify(docType)}
            className="w-full py-1 text-[9px] font-mono rounded"
            style={{
              background: "#f0a63a22",
              color: "#f0a63a",
              border: "1px solid #f0a63a44",
            }}
          >
            Re-Verify
          </button>
        </div>
      )}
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
  const [expandedSignatories, setExpandedSignatories] = useState<Set<string>>(
    new Set(),
  );

  const isOrganisation = customer.type === "Organisation";

  useEffect(() => {
    setNotes("");
    setShowRejectBox(false);
    setRejectReason("");
    setExpandedSignatories(new Set());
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

  function toggleSignatory(id: string) {
    setExpandedSignatories((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }

  function reviewDoc(
    docs: CustomerDocumentRecord[],
    docType: string,
    outcome: "Verified" | "Rejected",
    applyPatch: (nextDocs: CustomerDocumentRecord[]) => void,
    activityDescription: string,
  ) {
    const existing = docs.find((d) => d.type === docType);
    if (!existing) return;
    if (!viewedDocs.has(existing.id)) return;

    verifyDocumentApi(existing, outcome).then((updatedDoc) => {
      const nextDocs = docs.map((d) => (d.type === docType ? updatedDoc : d));
      applyPatch(nextDocs);
      onUpdateCustomer({}, activityDescription);
    });
  }

  // Individual documents
  function reviewCustomerDocument(
    docType: string,
    outcome: "Verified" | "Rejected",
  ) {
    reviewDoc(
      customer.documents,
      docType,
      outcome,
      (nextDocs) => onUpdateCustomer({ documents: nextDocs }, ""),
      `${docType} marked ${outcome}`,
    );
  }

  // Organisation documents
  function reviewEntityDocument(
    docType: string,
    outcome: "Verified" | "Rejected",
  ) {
    reviewDoc(
      customer.entityDocuments ?? [],
      docType,
      outcome,
      (nextDocs) => onUpdateCustomer({ entityDocuments: nextDocs }, ""),
      `Entity document ${docType} marked ${outcome}`,
    );
  }

  function reviewSignatoryDocument(
    signatoryId: string,
    docType: string,
    outcome: "Verified" | "Rejected",
  ) {
    const signatory = customer.signatories?.find((s) => s.id === signatoryId);
    if (!signatory) return;

    reviewDoc(
      signatory.documents,
      docType,
      outcome,
      (nextDocs) => {
        const nextSignatories = (customer.signatories ?? []).map((s) =>
          s.id === signatoryId ? { ...s, documents: nextDocs } : s,
        );
        onUpdateCustomer({ signatories: nextSignatories }, "");
      },
      `${signatory.name}: ${docType} marked ${outcome}`,
    );
  }

  const entityVerified = isOrganisation
    ? REQUIRED_ENTITY_DOC_TYPES.every(
        (t) => entityDocFor(customer, t)?.status === "Verified",
      )
    : true;

  const signatories = customer.signatories ?? [];

  const signatoriesVerified = isOrganisation
    ? signatories.length > 0 &&
      signatories.every((s) =>
        REQUIRED_DOC_TYPES.every(
          (t) => signatoryDocFor(s, t)?.status === "Verified",
        ),
      )
    : true;

  const allVerified = isOrganisation
    ? entityVerified && signatoriesVerified
    : REQUIRED_DOC_TYPES.every(
        (type) => docFor(customer, type)?.status === "Verified",
      );

  // function approveKYC() {
  //   if (!allVerified) return;

  //   approveKycApi(customer.kycDetails).then((patch) => {
  //     onUpdateCustomer(patch, "KYC approved — all documents verified");
  //   });
  // }

  // function rejectKYC() {
  //   if (!rejectReason.trim()) return;

  //   const reason = rejectReason.trim();

  //   rejectKycApi(customer.kycDetails, reason).then((patch) => {
  //     onUpdateCustomer(patch, `KYC rejected — ${reason}`);
  //     setRejectReason("");
  //     setShowRejectBox(false);
  //   });
  // }

  function saveNotes() {
    if (!notes.trim()) return;

    saveKycNotesApi(customer.kycDetails, notes.trim()).then((patch) => {
      onUpdateCustomer(patch, "Reviewer notes updated");
    });
  }

  const documentsUploaded = isOrganisation
    ? (customer.entityDocuments?.length ?? 0) > 0 ||
      (customer.signatories?.some((s) => s.documents.length > 0) ?? false)
    : customer.documents.length > 0;

  const pendingStep = customer.kycStatus === "Pending";

  const inReviewStep = customer.kycStatus === "In Review";

  const verifiedStep = customer.kycStatus === "Verified";

  const rejectedStep = customer.kycStatus === "Rejected";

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
          <WorkflowStep label="Documents Uploaded" done={documentsUploaded} />

          <div className="flex-1 h-px" style={{ background: "#1a2030" }} />

          <WorkflowStep
            label="Pending"
            active={pendingStep}
            done={inReviewStep || verifiedStep || rejectedStep}
          />

          <div className="flex-1 h-px" style={{ background: "#1a2030" }} />

          <WorkflowStep
            label="In Review"
            active={inReviewStep}
            done={verifiedStep || rejectedStep}
          />

          <div className="flex-1 h-px" style={{ background: "#1a2030" }} />

          <WorkflowStep
            label="Verified"
            active={verifiedStep}
            done={verifiedStep}
          />

          <div className="flex-1 h-px" style={{ background: "#1a2030" }} />

          <WorkflowStep
            label="Rejected"
            active={customer.kycStatus === "Rejected"}
            rejected={customer.kycStatus === "Rejected"}
          />
        </div>
      </div>

      {/*  INDIVIDUAL */}
      {!isOrganisation && (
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
              Documents were uploaded during Customer Creation. Review them
              here.
            </div>
          </div>

          <div className="p-4 grid grid-cols-3 gap-3">
            {customer.documents.map((doc) => (
              <DocumentCard
                key={doc.id}
                docType={doc.type}
                doc={doc}
                viewed={viewedDocs.has(doc.id)}
                onView={viewDocument}
                onVerify={(t) => reviewCustomerDocument(t, "Verified")}
                onReject={(t) => reviewCustomerDocument(t, "Rejected")}
              />
            ))}
          </div>
        </div>
      )}

      {/* ORGANISATION */}
      {isOrganisation && (
        <>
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
                Entity Document Verification
              </div>
              <div
                className="text-[9px] font-mono mt-1"
                style={{ color: "#3a5060" }}
              >
                Registration and statutory documents for the organisation.
              </div>
            </div>

            <div className="p-4 grid grid-cols-3 gap-3">
              {customer.documents.map((doc) => (
                <DocumentCard
                  key={doc.id}
                  docType={doc.type}
                  doc={doc}
                  viewed={viewedDocs.has(doc.id)}
                  onView={viewDocument}
                  onVerify={(t) => reviewCustomerDocument(t, "Verified")}
                  onReject={(t) => reviewCustomerDocument(t, "Rejected")}
                />
              ))}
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
                Authorized Signatories & Beneficial Owners
              </div>
              <div
                className="text-[9px] font-mono mt-1"
                style={{ color: "#3a5060" }}
              >
                Each signatory requires their own document verification.
              </div>
            </div>

            <div className="p-4 space-y-3">
              {signatories.length === 0 && (
                <div
                  className="text-[9px] font-mono text-center py-4"
                  style={{ color: "#3a5060" }}
                >
                  No signatories added yet.
                </div>
              )}

              {signatories.map((signatory) => {
                const expanded = expandedSignatories.has(signatory.id);
                const sigVerified = REQUIRED_DOC_TYPES.every(
                  (t) => signatoryDocFor(signatory, t)?.status === "Verified",
                );

                return (
                  <div
                    key={signatory.id}
                    className="rounded-lg overflow-hidden"
                    style={{ border: "1px solid #1a2030" }}
                  >
                    <button
                      onClick={() => toggleSignatory(signatory.id)}
                      className="w-full px-3 py-2.5 flex items-center justify-between"
                      style={{ background: "#0a0f1a" }}
                    >
                      <div className="text-left">
                        <div
                          className="text-[10px] font-medium"
                          style={{ color: "#c8d8e8" }}
                        >
                          {signatory.name}
                        </div>
                        <div
                          className="text-[9px] font-mono mt-0.5"
                          style={{ color: "#3a5060" }}
                        >
                          {signatory.designation}
                        </div>
                      </div>

                      <div>
                        {/* <span
                          className="text-[8px] font-mono px-1.5 py-0.5 rounded"
                          style={{
                            color: sigVerified ? "#22c55e" : "#f0a63a",
                            background: sigVerified ? "#22c55e18" : "#f0a63a18",
                            border: `1px solid ${
                              sigVerified ? "#22c55e44" : "#f0a63a44"
                            }`,
                          }}
                        >
                          {sigVerified ? "Verified" : "Pending"}
                        </span> */}
                        <span
                          className="text-lg font-mono mr-5"
                          style={{ color: "#3a5060" }}
                        >
                          {expanded ? "▲" : "▼"}
                        </span>
                      </div>
                    </button>

                    {expanded && (
                      <div className="p-3 grid grid-cols-3 gap-3">
                        {signatory.documents.map((doc) => (
                          <DocumentCard
                            key={doc.id}
                            docType={doc.type}
                            doc={doc}
                            viewed={viewedDocs.has(doc.id)}
                            onView={viewDocument}
                            onVerify={(t) =>
                              reviewSignatoryDocument(
                                signatory.id,
                                t,
                                "Verified",
                              )
                            }
                            onReject={(t) =>
                              reviewSignatoryDocument(
                                signatory.id,
                                t,
                                "Rejected",
                              )
                            }
                          />
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </>
      )}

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
