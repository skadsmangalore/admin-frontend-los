import { useEffect, useRef, useState } from "react";
import type {
  Customer,
  CustomerDocumentRecord,
  DocumentStatus,
} from "../../types";
import { useAppSelector, useAppDispatch } from "../../store/hooks";
import {
  customerUpdated,
  customerActivityAdded,
} from "../../store/customersSlice";
import { CUSTOMERS } from "../../data";
import { KYC_STATUS_COLOR } from "../customer/customerConstants";

// Documents are uploaded during Customer Creation.
// The KYC module only reads, reviews and verifies those existing documents.
const REQUIRED_DOC_TYPES = [
  "PAN Card",
  "Aadhaar Card",
  "Income Proof",
  "Bank Statements",
  "Address Proof",
  "Photo",
];

const DOC_COLOR: Record<DocumentStatus, string> = {
  Verified: "#22c55e",
  Pending: "#f5a623",
  Missing: "#6a8298",
  Rejected: "#f0455f",
};

function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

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

export default function KYCScreen() {
  const dispatch = useAppDispatch();
  const customers = useAppSelector((s) => s.customers.items);

  // Left-side customer queue.
  const pending = customers.filter((c) => c.kycStatus !== "Verified");
  const [queueFilter, setQueueFilter] = useState<"pending" | "all">("pending");
  const [selected, setSelected] = useState<string | null>(
    pending[0]?.id ?? customers[0]?.id ?? null,
  );

  // Right-side tabs.
  const [activeTab, setActiveTab] = useState<"kyc" | "ekyc">("kyc");

  // KYC review state.
  const [notes, setNotes] = useState("");
  const [rejectReason, setRejectReason] = useState("");
  const [showRejectBox, setShowRejectBox] = useState(false);

  // Session-only preview links for documents uploaded during Customer Creation
  // in this browser session. With a backend, use the document URL/reference.
  const [fileUrls, setFileUrls] = useState<Record<string, string>>({});

  // Staff must open a pending document before Verify/Reject is enabled.
  const [viewedDocs, setViewedDocs] = useState<Set<string>>(new Set());

  // eKYC — Aadhaar OTP demo state.
  const [otpStep, setOtpStep] = useState<"idle" | "sent" | "checking">("idle");
  const [aadhaarNumber, setAadhaarNumber] = useState("");
  const [otpInput, setOtpInput] = useState("");
  const [otpError, setOtpError] = useState("");

  // eKYC — face capture state.
  const [cameraOpen, setCameraOpen] = useState(false);
  const [facePhoto, setFacePhoto] = useState<string | null>(null);
  const [faceStep, setFaceStep] = useState<"idle" | "checking">("idle");
  const [faceError, setFaceError] = useState("");
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const cameraStreamRef = useRef<MediaStream | null>(null);

  const detail = customers.find((c) => c.id === selected) ?? null;

  function updateCustomer(
    id: string,
    patch: Partial<Customer>,
    activityDescription: string,
  ) {
    dispatch(customerUpdated({ id, patch }));

    const idx = CUSTOMERS.findIndex((c) => c.id === id);
    if (idx !== -1) {
      CUSTOMERS[idx] = { ...CUSTOMERS[idx], ...patch };
    }

    const entry = {
      id: `AC-${id}-${Date.now()}`,
      date: todayISO(),
      description: activityDescription,
      actor: "CURRENT_USER",
    };

    dispatch(customerActivityAdded({ id, entry }));

    const idx2 = CUSTOMERS.findIndex((c) => c.id === id);
    if (idx2 !== -1) {
      CUSTOMERS[idx2] = {
        ...CUSTOMERS[idx2],
        activity: [...CUSTOMERS[idx2].activity, entry],
      };
    }
  }

  function docFor(
    customer: Customer,
    type: string,
  ): CustomerDocumentRecord | undefined {
    return customer.documents.find((d) => d.type === type);
  }

  function getDocumentUrl(doc: CustomerDocumentRecord) {
    return fileUrls[doc.id] ?? doc.reference;
  }

  // Documents come from Customer Creation. KYC only opens/views them.
  function viewDocument(doc: CustomerDocumentRecord) {
    const url = getDocumentUrl(doc);

    if (url && /^(blob:|https?:|data:)/.test(url)) {
      window.open(url, "_blank", "noopener");
    }

    setViewedDocs((prev) => new Set(prev).add(doc.id));
  }

  // Moving into the KYC screen means the customer has entered review.
  function startKYCReview(customer: Customer) {
    setSelected(customer.id);
    setActiveTab("kyc");
    setNotes("");
    setShowRejectBox(false);
    setRejectReason("");

    if (customer.kycStatus === "Pending") {
      updateCustomer(
        customer.id,
        { kycStatus: "In Review" },
        "KYC review started",
      );
    }
  }

  function reviewDocument(docType: string, outcome: "Verified" | "Rejected") {
    if (!detail) return;

    const existing = docFor(detail, docType);
    if (!existing) return;

    if (!viewedDocs.has(existing.id)) return;

    const updatedDoc: CustomerDocumentRecord = {
      ...existing,
      status: outcome,
      verifiedDate: outcome === "Verified" ? todayISO() : undefined,
      verifiedBy: outcome === "Verified" ? "CURRENT_USER" : undefined,
    };

    const nextDocs = detail.documents.map((d) =>
      d.type === docType ? updatedDoc : d,
    );

    updateCustomer(
      detail.id,
      { documents: nextDocs },
      `${docType} marked ${outcome}`,
    );
  }

  const allVerified = detail
    ? REQUIRED_DOC_TYPES.every(
        (type) => docFor(detail, type)?.status === "Verified",
      )
    : false;

  const hasRejected = detail
    ? REQUIRED_DOC_TYPES.some(
        (type) => docFor(detail, type)?.status === "Rejected",
      )
    : false;

  function approveKYC() {
    if (!detail || !allVerified) return;

    updateCustomer(
      detail.id,
      {
        kycStatus: "Verified",
        kycDetails: {
          ...detail.kycDetails,
          verificationDate: todayISO(),
          verificationSource: "Manual",
        },
      },
      "KYC approved — all documents verified",
    );
  }

  function rejectKYC() {
    if (!detail || !rejectReason.trim()) return;

    updateCustomer(
      detail.id,
      {
        kycStatus: "Rejected",
        kycDetails: {
          ...detail.kycDetails,
          remarks: rejectReason.trim(),
        },
      },
      `KYC rejected — ${rejectReason.trim()}`,
    );

    setRejectReason("");
    setShowRejectBox(false);
  }

  function saveNotes() {
    if (!detail || !notes.trim()) return;

    updateCustomer(
      detail.id,
      {
        kycDetails: {
          ...detail.kycDetails,
          remarks: notes.trim(),
        },
      },
      "Reviewer notes updated",
    );
  }

  // ---------------------------------------------------------------------------
  // eKYC: Aadhaar OTP demo
  // ---------------------------------------------------------------------------

  function sendAadhaarOtp() {
    setOtpError("");

    if (!/^\d{12}$/.test(aadhaarNumber)) {
      setOtpError("Enter a valid 12-digit Aadhaar number.");
      return;
    }

    setOtpStep("checking");

    window.setTimeout(() => {
      setOtpStep("sent");
    }, 800);
  }

  function verifyAadhaarOtp() {
    if (!detail) return;

    setOtpError("");

    if (!/^\d{6}$/.test(otpInput)) {
      setOtpError("Enter the 6-digit OTP.");
      return;
    }

    setOtpStep("checking");

    window.setTimeout(() => {
      // Demo only. Replace this internal check with the real backend eKYC API.
      if (otpInput !== "123456") {
        setOtpError("Incorrect OTP. Demo code is 123456.");
        setOtpStep("sent");
        return;
      }

      const existing = docFor(detail, "Aadhaar Card");

      const updatedDoc: CustomerDocumentRecord = {
        id: existing?.id ?? `DOC-${detail.id}-AadhaarCard`,
        type: "Aadhaar Card",
        reference: aadhaarNumber,
        status: "Verified",
        uploadedDate: existing?.uploadedDate ?? todayISO(),
        verifiedDate: todayISO(),
        verifiedBy: "Aadhaar eKYC (OTP)",
      };

      const nextDocs = existing
        ? detail.documents.map((d) =>
            d.type === "Aadhaar Card" ? updatedDoc : d,
          )
        : [...detail.documents, updatedDoc];

      updateCustomer(
        detail.id,
        { documents: nextDocs },
        "Aadhaar verified via OTP eKYC",
      );

      setOtpStep("idle");
      setAadhaarNumber("");
      setOtpInput("");
    }, 900);
  }

  // ---------------------------------------------------------------------------
  // eKYC: Face capture
  // ---------------------------------------------------------------------------

  async function startCamera() {
    setFaceError("");

    if (!navigator.mediaDevices?.getUserMedia) {
      setFaceError("Camera access is not supported by this browser.");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user" },
        audio: false,
      });

      cameraStreamRef.current = stream;

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }

      setFacePhoto(null);
      setCameraOpen(true);
    } catch {
      setFaceError(
        "Unable to access the camera. Please allow camera permission and try again.",
      );
    }
  }

  function stopCamera() {
    cameraStreamRef.current?.getTracks().forEach((track) => track.stop());
    cameraStreamRef.current = null;
    setCameraOpen(false);
  }

  function captureFacePhoto() {
    const video = videoRef.current;
    const canvas = canvasRef.current;

    if (!video || !canvas) return;

    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;

    const context = canvas.getContext("2d");
    if (!context) return;

    context.drawImage(video, 0, 0, canvas.width, canvas.height);
    const image = canvas.toDataURL("image/jpeg", 0.9);

    setFacePhoto(image);
    stopCamera();
  }

  function retakeFacePhoto() {
    setFacePhoto(null);
    setFaceError("");
    void startCamera();
  }

  function submitFaceVerification() {
    if (!detail || !facePhoto) return;

    setFaceError("");
    setFaceStep("checking");

    window.setTimeout(() => {
      // Demo response only. Replace this with the real face/video KYC API.
      const existing = docFor(detail, "Photo");

      const updatedDoc: CustomerDocumentRecord = {
        id: existing?.id ?? `DOC-${detail.id}-Photo`,
        type: "Photo",
        reference: "Face capture submitted",
        status: "Verified",
        uploadedDate: existing?.uploadedDate ?? todayISO(),
        verifiedDate: todayISO(),
        verifiedBy: "Face Verification",
      };

      const nextDocs = existing
        ? detail.documents.map((d) => (d.type === "Photo" ? updatedDoc : d))
        : [...detail.documents, updatedDoc];

      updateCustomer(
        detail.id,
        { documents: nextDocs },
        "Face photo captured and verified via eKYC",
      );

      setFaceStep("idle");
    }, 1200);
  }

  useEffect(() => {
    return () => {
      cameraStreamRef.current?.getTracks().forEach((track) => track.stop());
    };
  }, []);

  const visibleCustomers = queueFilter === "pending" ? pending : customers;

  return (
    <div className="flex h-full" style={{ minHeight: 0 }}>
      {/* ------------------------------------------------------------------ */}
      {/* LEFT: Customer list                                                */}
      {/* ------------------------------------------------------------------ */}
      <div
        style={{
          width: 260,
          borderRight: "1px solid #1a2030",
          background: "#0a0f1a",
          overflowY: "auto",
        }}
      >
        <div
          className="px-4 py-3"
          style={{ borderBottom: "1px solid #1a2030" }}
        >
          <div
            className="text-[9px] font-mono uppercase tracking-wider"
            style={{ color: "#3a5060" }}
          >
            KYC Customers
          </div>

          <div
            className="text-[11px] font-medium mt-0.5"
            style={{ color: "#c8d8e8" }}
          >
            {pending.length} pending review
          </div>

          <div
            className="flex mt-2 rounded overflow-hidden"
            style={{ border: "1px solid #1a2030", width: "fit-content" }}
          >
            <button
              onClick={() => setQueueFilter("pending")}
              className="px-2.5 py-1 text-[9px] font-mono"
              style={{
                background:
                  queueFilter === "pending" ? "#1a2030" : "transparent",
                color: queueFilter === "pending" ? "#c8d8e8" : "#698199",
              }}
            >
              Pending
            </button>

            <button
              onClick={() => setQueueFilter("all")}
              className="px-2.5 py-1 text-[9px] font-mono"
              style={{
                background: queueFilter === "all" ? "#1a2030" : "transparent",
                color: queueFilter === "all" ? "#c8d8e8" : "#698199",
              }}
            >
              All ({customers.length})
            </button>
          </div>
        </div>

        <div className="py-2">
          {visibleCustomers.length === 0 && (
            <div className="px-4 py-6 text-center">
              <span
                className="text-[10px] font-mono"
                style={{ color: "#3a5060" }}
              >
                No customers found.
              </span>
            </div>
          )}

          {visibleCustomers.map((customer) => {
            const statuses = REQUIRED_DOC_TYPES.map(
              (type) => docFor(customer, type)?.status ?? "Missing",
            );

            return (
              <button
                key={customer.id}
                onClick={() => startKYCReview(customer)}
                className="w-full px-4 py-2.5 text-left transition-all"
                style={{
                  background:
                    selected === customer.id ? "#1a2a3a" : "transparent",
                  borderLeft:
                    selected === customer.id
                      ? "2px solid #5ba3ff"
                      : "2px solid transparent",
                }}
              >
                <div className="flex items-start justify-between">
                  <div>
                    <div
                      className="text-[10px] font-medium"
                      style={{ color: "#c8d8e8" }}
                    >
                      {customer.name}
                    </div>
                    <div
                      className="text-[9px] font-mono mt-0.5"
                      style={{ color: "#3a5060" }}
                    >
                      {customer.id} · {customer.type}
                    </div>
                  </div>

                  <span
                    className="text-[8px] font-mono px-1 py-0.5 rounded mt-0.5"
                    style={{
                      color: KYC_STATUS_COLOR[customer.kycStatus],
                      background: KYC_STATUS_COLOR[customer.kycStatus] + "18",
                      border: `1px solid ${KYC_STATUS_COLOR[customer.kycStatus]}30`,
                    }}
                  >
                    {customer.kycStatus}
                  </span>
                </div>

                <div className="flex gap-1 mt-1.5">
                  {statuses.map((status, index) => (
                    <div
                      key={index}
                      className="w-3 h-1 rounded-full"
                      style={{ background: DOC_COLOR[status] + "88" }}
                    />
                  ))}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* ------------------------------------------------------------------ */}
      {/* RIGHT: Selected customer + KYC/eKYC tabs                           */}
      {/* ------------------------------------------------------------------ */}
      {detail ? (
        <div className="flex-1 overflow-y-auto">
          <div className="p-6 space-y-5">
            {/* Customer header */}
            <div className="flex items-start justify-between">
              <div>
                <h2
                  className="text-sm font-semibold"
                  style={{
                    color: "#c8d8e8",
                    fontFamily: "var(--font-display)",
                  }}
                >
                  {detail.name}
                </h2>

                <div
                  className="text-[10px] font-mono mt-0.5"
                  style={{ color: "#3a5060" }}
                >
                  {detail.id} · {detail.pan} · {detail.mobile}
                </div>
              </div>

              <span
                className="text-[9px] font-mono px-2 py-1 rounded"
                style={{
                  color: KYC_STATUS_COLOR[detail.kycStatus],
                  background: KYC_STATUS_COLOR[detail.kycStatus] + "18",
                  border: `1px solid ${KYC_STATUS_COLOR[detail.kycStatus]}44`,
                }}
              >
                KYC: {detail.kycStatus}
              </span>
            </div>

            {/* KYC / eKYC tabs */}
            <div
              className="flex rounded-lg overflow-hidden"
              style={{
                border: "1px solid #1a2030",
                background: "#0a0f1a",
              }}
            >
              <button
                onClick={() => setActiveTab("kyc")}
                className="flex-1 py-2.5 text-[10px] font-mono font-medium"
                style={{
                  background: activeTab === "kyc" ? "#1a2a3a" : "transparent",
                  color: activeTab === "kyc" ? "#c8d8e8" : "#698199",
                  borderBottom:
                    activeTab === "kyc"
                      ? "2px solid #5ba3ff"
                      : "2px solid transparent",
                }}
              >
                KYC
              </button>

              <button
                onClick={() => setActiveTab("ekyc")}
                className="flex-1 py-2.5 text-[10px] font-mono font-medium"
                style={{
                  background: activeTab === "ekyc" ? "#1a2a3a" : "transparent",
                  color: activeTab === "ekyc" ? "#c8d8e8" : "#698199",
                  borderBottom:
                    activeTab === "ekyc"
                      ? "2px solid #8b5cf6"
                      : "2px solid transparent",
                }}
              >
                eKYC
              </button>
            </div>

            {activeTab === "kyc" ? (
              <>
                {/* KYC workflow */}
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
                      done={detail.documents.length > 0}
                    />
                    <div
                      className="flex-1 h-px"
                      style={{ background: "#1a2030" }}
                    />

                    <WorkflowStep
                      label="Pending"
                      active={detail.kycStatus === "Pending"}
                      done={
                        detail.kycStatus === "In Review" ||
                        detail.kycStatus === "Verified" ||
                        detail.kycStatus === "Rejected"
                      }
                    />
                    <div
                      className="flex-1 h-px"
                      style={{ background: "#1a2030" }}
                    />

                    <WorkflowStep
                      label="In Review"
                      active={detail.kycStatus === "In Review"}
                      done={
                        detail.kycStatus === "Verified" ||
                        detail.kycStatus === "Rejected"
                      }
                    />
                    <div
                      className="flex-1 h-px"
                      style={{ background: "#1a2030" }}
                    />

                    <WorkflowStep
                      label="Verified"
                      done={detail.kycStatus === "Verified"}
                    />
                    <div
                      className="flex-1 h-px"
                      style={{ background: "#1a2030" }}
                    />

                    <WorkflowStep
                      label="Rejected"
                      done={detail.kycStatus === "Rejected"}
                    />
                  </div>
                </div>

                {/* Document checklist - NO upload here */}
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
                      Documents were uploaded during Customer Creation. Review
                      them here.
                    </div>
                  </div>

                  <div className="p-4 grid grid-cols-3 gap-3">
                    {REQUIRED_DOC_TYPES.map((docType) => {
                      const doc = docFor(detail, docType);
                      const status = doc?.status ?? "Missing";
                      const color = DOC_COLOR[status];
                      const hasBeenViewed = doc
                        ? viewedDocs.has(doc.id)
                        : false;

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
                              Not uploaded during Customer Creation.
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

                          {doc &&
                            (status === "Pending" || status === "Rejected") && (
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
                                  {hasBeenViewed
                                    ? "Document Viewed ✓"
                                    : "View Document"}
                                </button>

                                <div className="flex gap-1">
                                  <button
                                    onClick={() =>
                                      reviewDocument(docType, "Verified")
                                    }
                                    disabled={!hasBeenViewed}
                                    title={
                                      !hasBeenViewed
                                        ? "Open the document first"
                                        : ""
                                    }
                                    className="flex-1 py-1 text-[9px] font-mono rounded"
                                    style={{
                                      background: hasBeenViewed
                                        ? "#22c55e22"
                                        : "#1a2030",
                                      color: hasBeenViewed
                                        ? "#22c55e"
                                        : "#3a5060",
                                      border: `1px solid ${
                                        hasBeenViewed ? "#22c55e44" : "#1a2030"
                                      }`,
                                      cursor: hasBeenViewed
                                        ? "pointer"
                                        : "not-allowed",
                                    }}
                                  >
                                    Verify
                                  </button>

                                  <button
                                    onClick={() =>
                                      reviewDocument(docType, "Rejected")
                                    }
                                    disabled={!hasBeenViewed}
                                    title={
                                      !hasBeenViewed
                                        ? "Open the document first"
                                        : ""
                                    }
                                    className="flex-1 py-1 text-[9px] font-mono rounded"
                                    style={{
                                      background: hasBeenViewed
                                        ? "#f0455f22"
                                        : "#1a2030",
                                      color: hasBeenViewed
                                        ? "#f0455f"
                                        : "#3a5060",
                                      border: `1px solid ${
                                        hasBeenViewed ? "#f0455f44" : "#1a2030"
                                      }`,
                                      cursor: hasBeenViewed
                                        ? "pointer"
                                        : "not-allowed",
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

                {/* Overall KYC action */}
                <div
                  className="rounded-lg p-4"
                  style={{
                    background: "#0e1520",
                    border: "1px solid #1a2030",
                  }}
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <div
                        className="text-[9px] font-mono uppercase tracking-wider"
                        style={{ color: "#3a5060" }}
                      >
                        Overall KYC Decision
                      </div>

                      <div
                        className="text-[10px] font-mono mt-1"
                        style={{ color: "#698199" }}
                      >
                        {allVerified
                          ? "All required documents are verified."
                          : hasRejected
                            ? "One or more documents are rejected."
                            : "All required documents must be verified before approval."}
                      </div>
                    </div>

                    <div className="flex gap-2">
                      <button
                        onClick={() => setShowRejectBox((value) => !value)}
                        disabled={detail.kycStatus === "Verified"}
                        className="px-3 py-1.5 text-[10px] font-mono font-medium rounded"
                        style={{
                          background: "#f0455f22",
                          color: "#f0455f",
                          border: "1px solid #f0455f44",
                          opacity: detail.kycStatus === "Verified" ? 0.4 : 1,
                          cursor:
                            detail.kycStatus === "Verified"
                              ? "not-allowed"
                              : "pointer",
                        }}
                      >
                        Reject KYC
                      </button>

                      <button
                        disabled={
                          !allVerified || detail.kycStatus === "Verified"
                        }
                        onClick={approveKYC}
                        title={
                          !allVerified
                            ? "All required documents must be Verified first"
                            : ""
                        }
                        className="px-3 py-1.5 text-[10px] font-mono font-medium rounded"
                        style={{
                          background:
                            allVerified && detail.kycStatus !== "Verified"
                              ? "#22c55e"
                              : "#1a2030",
                          color:
                            allVerified && detail.kycStatus !== "Verified"
                              ? "#000"
                              : "#3a5060",
                          fontWeight: 600,
                          cursor:
                            allVerified && detail.kycStatus !== "Verified"
                              ? "pointer"
                              : "not-allowed",
                        }}
                      >
                        Approve KYC ✓
                      </button>
                    </div>
                  </div>

                  {showRejectBox && (
                    <div
                      className="rounded-lg p-4 mt-4"
                      style={{
                        background: "#f0455f11",
                        border: "1px solid #f0455f44",
                      }}
                    >
                      <div
                        className="text-[9px] font-mono uppercase tracking-wider mb-2"
                        style={{ color: "#f0455f" }}
                      >
                        Reason for rejection
                      </div>

                      <textarea
                        className="w-full h-14 text-[11px] p-2 rounded resize-none outline-none font-mono"
                        style={{
                          background: "#0a0f1a",
                          border: "1px solid #1a2030",
                          color: "#c8d8e8",
                        }}
                        placeholder="e.g. Aadhaar image unreadable, name mismatch on PAN..."
                        value={rejectReason}
                        onChange={(e) => setRejectReason(e.target.value)}
                      />

                      <button
                        onClick={rejectKYC}
                        disabled={!rejectReason.trim()}
                        className="mt-2 px-3 py-1.5 text-[10px] font-mono font-medium rounded"
                        style={{
                          background: rejectReason.trim()
                            ? "#f0455f"
                            : "#1a2030",
                          color: rejectReason.trim() ? "#fff" : "#3a5060",
                        }}
                      >
                        Confirm Rejection
                      </button>
                    </div>
                  )}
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
                    value={notes || detail.kycDetails.remarks || ""}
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
            ) : (
              /* ---------------------------------------------------------------- */
              /* eKYC TAB                                                         */
              /* ---------------------------------------------------------------- */
              <>
                <div
                  className="rounded-lg p-4"
                  style={{
                    background: "#0e1520",
                    border: "1px solid #1a2030",
                  }}
                >
                  <div
                    className="text-[9px] font-mono uppercase tracking-wider mb-1"
                    style={{ color: "#3a5060" }}
                  >
                    Electronic KYC
                  </div>
                  <div
                    className="text-[10px] font-mono"
                    style={{ color: "#698199" }}
                  >
                    Perform Aadhaar OTP verification and face verification for
                    the selected customer.
                  </div>
                </div>

                {/* Aadhaar OTP */}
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
                      Aadhaar OTP eKYC
                    </div>
                  </div>

                  <div className="p-4">
                    {otpStep === "idle" && (
                      <>
                        <div
                          className="text-[9px] font-mono mb-2"
                          style={{ color: "#698199" }}
                        >
                          Enter the customer's Aadhaar number to start
                          electronic verification.
                        </div>

                        <input
                          placeholder="12-digit Aadhaar number"
                          value={aadhaarNumber}
                          maxLength={12}
                          onChange={(e) =>
                            setAadhaarNumber(e.target.value.replace(/\D/g, ""))
                          }
                          className="w-full px-2 py-1.5 text-[10px] font-mono rounded mb-2 outline-none"
                          style={{
                            background: "#121620",
                            border: "1px solid #1a2030",
                            color: "#c8d8e8",
                          }}
                        />

                        <button
                          onClick={sendAadhaarOtp}
                          className="w-3/4 py-1.5 text-[9px] font-mono rounded"
                          style={{
                            background: "#5ba3ff22",
                            color: "#5ba3ff",
                            border: "1px solid #5ba3ff44",
                          }}
                        >
                          Send OTP
                        </button>
                      </>
                    )}

                    {otpStep === "checking" && (
                      <div
                        className="text-[9px] font-mono"
                        style={{ color: "#5ba3ff" }}
                      >
                        Processing…
                      </div>
                    )}

                    {otpStep === "sent" && (
                      <>
                        <div
                          className="text-[9px] font-mono mb-2"
                          style={{ color: "#22c55e" }}
                        >
                          OTP sent successfully. Enter the OTP to continue.
                        </div>

                        <input
                          placeholder="6-digit OTP"
                          value={otpInput}
                          maxLength={6}
                          onChange={(e) =>
                            setOtpInput(e.target.value.replace(/\D/g, ""))
                          }
                          className="w-full px-2 py-1.5 text-[10px] font-mono rounded mb-2 outline-none"
                          style={{
                            background: "#121620",
                            border: "1px solid #1a2030",
                            color: "#c8d8e8",
                          }}
                        />

                        <button
                          onClick={verifyAadhaarOtp}
                          className="w-full py-1.5 text-[9px] font-mono rounded"
                          style={{
                            background: "#22c55e22",
                            color: "#22c55e",
                            border: "1px solid #22c55e44",
                          }}
                        >
                          Verify OTP
                        </button>

                        <div
                          className="text-[8px] font-mono mt-1"
                          style={{ color: "#3a5060" }}
                        >
                          Demo code: 123456
                        </div>
                      </>
                    )}

                    {otpError && (
                      <div
                        className="text-[9px] font-mono mt-1.5"
                        style={{ color: "#f0455f" }}
                      >
                        {otpError}
                      </div>
                    )}
                  </div>
                </div>

                {/* Face capture */}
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
                      Face Verification
                    </div>
                  </div>

                  <div className="p-4">
                    <div
                      className="text-[9px] font-mono mb-3"
                      style={{ color: "#698199" }}
                    >
                      Capture a live customer photo. The captured image can
                      later be sent to the backend/AI face-verification service.
                    </div>

                    <canvas ref={canvasRef} className="hidden" />

                    {cameraOpen && (
                      <div
                        className="rounded-lg overflow-hidden mb-3"
                        style={{
                          border: "1px solid #1a2030",
                          background: "#05080d",
                        }}
                      >
                        <video
                          ref={videoRef}
                          autoPlay
                          playsInline
                          muted
                          className="w-full max-h-80 object-contain"
                        />
                      </div>
                    )}

                    {facePhoto && !cameraOpen && (
                      <div
                        className="rounded-lg overflow-hidden mb-3"
                        style={{
                          border: "1px solid #1a2030",
                          background: "#05080d",
                        }}
                      >
                        <img
                          src={facePhoto}
                          alt="Captured customer"
                          className="w-full max-h-80 object-contain"
                        />
                      </div>
                    )}

                    <div className="flex gap-2">
                      {!cameraOpen && !facePhoto && (
                        <button
                          onClick={() => void startCamera()}
                          className="flex-1 py-1.5 text-[9px] font-mono rounded"
                          style={{
                            background: "#8b5cf622",
                            color: "#8b5cf6",
                            border: "1px solid #8b5cf644",
                          }}
                        >
                          Open Camera
                        </button>
                      )}

                      {cameraOpen && (
                        <>
                          <button
                            onClick={captureFacePhoto}
                            className="flex-1 py-1.5 text-[9px] font-mono rounded"
                            style={{
                              background: "#8b5cf622",
                              color: "#8b5cf6",
                              border: "1px solid #8b5cf644",
                            }}
                          >
                            Capture Photo
                          </button>

                          <button
                            onClick={stopCamera}
                            className="px-3 py-1.5 text-[9px] font-mono rounded"
                            style={{
                              background: "#1a2030",
                              color: "#698199",
                              border: "1px solid #1a2030",
                            }}
                          >
                            Cancel
                          </button>
                        </>
                      )}

                      {facePhoto && !cameraOpen && (
                        <>
                          <button
                            onClick={retakeFacePhoto}
                            disabled={faceStep === "checking"}
                            className="flex-1 py-1.5 text-[9px] font-mono rounded"
                            style={{
                              background: "#1a2030",
                              color: "#c8d8e8",
                              border: "1px solid #1a2030",
                            }}
                          >
                            Retake
                          </button>

                          <button
                            onClick={submitFaceVerification}
                            disabled={faceStep === "checking"}
                            className="flex-1 py-1.5 text-[9px] font-mono rounded"
                            style={{
                              background:
                                faceStep === "checking"
                                  ? "#1a2030"
                                  : "#22c55e22",
                              color:
                                faceStep === "checking" ? "#3a5060" : "#22c55e",
                              border: "1px solid #22c55e44",
                            }}
                          >
                            {faceStep === "checking"
                              ? "Verifying…"
                              : "Submit for Verification"}
                          </button>
                        </>
                      )}
                    </div>

                    {faceError && (
                      <div
                        className="text-[9px] font-mono mt-2"
                        style={{ color: "#f0455f" }}
                      >
                        {faceError}
                      </div>
                    )}

                    {facePhoto && faceStep === "idle" && (
                      <div
                        className="text-[8px] font-mono mt-2"
                        style={{ color: "#3a5060" }}
                      >
                        Photo captured successfully. Submit it for the demo
                        verification response.
                      </div>
                    )}
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      ) : (
        <div className="flex-1 flex items-center justify-center">
          <span className="text-[11px] font-mono" style={{ color: "#3a5060" }}>
            Select a customer to review KYC
          </span>
        </div>
      )}
    </div>
  );
}
