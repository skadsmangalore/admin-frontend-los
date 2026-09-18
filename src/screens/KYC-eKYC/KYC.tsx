import { useEffect, useState } from "react";
import type { Customer } from "../../types";
import { useAppDispatch } from "../../store/hooks";
import {
  customerUpdated,
  customerActivityAdded,
} from "../../store/customersSlice";
import { CUSTOMERS } from "../../data";
import { KYC_STATUS_COLOR } from "../customer/customerConstants";
import {
  REQUIRED_DOC_TYPES,
  DOC_COLOR,
  docFor,
  todayISO,
} from "./KycApi";
import KYCTab from "./KycTab";
import EKYCTab from "./EkycTab";

interface KYCScreenProps {
  /**
   * Customer ID passed when navigating from another module,
   * for example:
   *
   * Onboarding -> Verify -> KYC/eKYC
   */
  initialCustomerId?: string | null;

  /**
   * Called after the initial customer ID has been consumed.
   * This prevents the same customer from being selected repeatedly.
   */
  onConsumeInitialCustomerId?: () => void;
}

type StatusFilter =
  | "all"
  | "Pending"
  | "In Review"
  | "Verified"
  | "Rejected";

type TypeFilter = "all" | "Individual" | "Organisation";

export default function KYCScreen({
  initialCustomerId,
  onConsumeInitialCustomerId,
}: KYCScreenProps) {
  const dispatch = useAppDispatch();
  const customers = CUSTOMERS;

  const [statusFilter, setStatusFilter] = useState<
    "all" | "Pending" | "In Review" | "Verified" | "Rejected"
  >("all");
  const [typeFilter, setTypeFilter] = useState<
    "all" | "Individual" | "Organisation"
  >("all");

  const [selected, setSelected] = useState<string | null>(null);

  const [initialConsumed, setInitialConsumed] = useState(false);

  // ---------------------------------------------------------------------------
  // Responsive customer list
  // ---------------------------------------------------------------------------

  const [showCustomerList, setShowCustomerList] = useState(false);

  // ---------------------------------------------------------------------------
  // KYC actions
  // ---------------------------------------------------------------------------

  const [rejectReason, setRejectReason] = useState("");
  const [showRejectBox, setShowRejectBox] = useState(false);
  const [activeTab, setActiveTab] = useState<"kyc" | "ekyc">("kyc");

  const detail = customers.find((c) => c.id === selected) ?? null;

  const visibleCustomers = customers.filter((customer) => {
    const matchesStatus =
      statusFilter === "all" || customer.kycStatus === statusFilter;
    const matchesType =
      typeFilter === "all" || customer.type === typeFilter;

    return matchesStatus && matchesType;
  });

  const pendingCount = customers.filter(
    (customer) => customer.kycStatus !== "Verified",
  ).length;

  useEffect(() => {
    if (!initialCustomerId) return;

    const customer = customers.find(
      (candidate) => candidate.id === initialCustomerId,
    );

    if (customer) {
      setSelected(customer.id);
      setActiveTab("kyc");
      setShowCustomerList(false);
    }

    onConsumeInitialCustomerId?.();
  }, [initialCustomerId, onConsumeInitialCustomerId, customers]);

  // ---------------------------------------------------------------------------
  // KYC state and actions
  // ---------------------------------------------------------------------------

  const allDocumentsVerified = detail
    ? detail.documents.length > 0 &&
      detail.documents.every((doc) => doc.status === "Verified")
    : false;

  const ekycCompleted = detail
    ? docFor(detail, "Aadhaar")?.status === "Verified" &&
      docFor(detail, "Photo")?.status === "Verified"
    : false;

  // Approval is allowed only after a rejected case has been re-verified.
  // Either all documents or the eKYC verification path must be complete.
  const canApproveKyc =
    detail?.kycStatus === "Rejected" &&
    (allDocumentsVerified || ekycCompleted);

  function approveKYC() {
    if (!detail || !canApproveKyc) return;

    updateCustomer(
      detail.id,
      {
        kycStatus: "Verified",
        kycDetails: {
          ...detail.kycDetails,
          verificationDate: todayISO(),
          verificationSource: ekycCompleted ? "eKYC" : "Manual",
        },
      },
      ekycCompleted
        ? "KYC approved — eKYC completed"
        : "KYC approved — all documents verified",
    );
  }

  function rejectKYC() {
    if (!detail) return;

    const reason = rejectReason.trim();
    if (!reason) return;

    updateCustomer(
      detail.id,
      {
        kycStatus: "Rejected",
        kycDetails: {
          ...detail.kycDetails,
          remarks: reason,
        },
      },
      `KYC rejected — ${reason}`,
    );

    setRejectReason("");
    setShowRejectBox(false);
  }

  function updateCustomer(
    id: string,
    patch: Partial<Customer>,
    activityDescription: string,
  ) {
    dispatch(
      customerUpdated({
        id,
        patch,
      }),
    );

    // Keep current mock frontend data synchronized
    // until the backend is implemented.
    const customerIndex = CUSTOMERS.findIndex(
      (customer) => customer.id === id,
    );

    if (customerIndex !== -1) {
      CUSTOMERS[customerIndex] = {
        ...CUSTOMERS[customerIndex],
        ...patch,
      };
    }

    // Create activity entry.
    const entry = {
      id: `AC-${id}-${Date.now()}`,
      date: todayISO(),
      description: activityDescription,
      actor: "CURRENT_USER",
    };

    dispatch(
      customerActivityAdded({
        id,
        entry,
      }),
    );

    // Keep mock activity data synchronized.
    const activityCustomerIndex = CUSTOMERS.findIndex(
      (customer) => customer.id === id,
    );

    if (activityCustomerIndex !== -1) {
      CUSTOMERS[activityCustomerIndex] = {
        ...CUSTOMERS[activityCustomerIndex],
        activity: [
          ...CUSTOMERS[activityCustomerIndex].activity,
          entry,
        ],
      };
    }
  }

  // ---------------------------------------------------------------------------
  // Start KYC review
  //
  // Pending -> In Review
  //
  // IMPORTANT:
  // This does NOT approve KYC.
  // ---------------------------------------------------------------------------

  function startKYCReview(customer: Customer) {
    setSelected(customer.id);
    setActiveTab("kyc");

    // Close mobile drawer after selection.
    setShowCustomerList(false);

    if (customer.kycStatus === "Pending") {
      updateCustomer(
        customer.id,
        {
          kycStatus: "In Review",
        },
        "KYC review started",
      );
    }
  }

  // ---------------------------------------------------------------------------
  // Status color helper
  // ---------------------------------------------------------------------------

  function getStatusColor(
    status: Customer["kycStatus"],
  ): string {
    return KYC_STATUS_COLOR[status];
  }

  // ---------------------------------------------------------------------------
  // Render
  // ---------------------------------------------------------------------------

  return (
    <div
      className="flex h-full"
      style={{ minHeight: 0 }}
    >
      {/* ================================================================== */}
      {/* MOBILE BACKDROP                                                     */}
      {/* ================================================================== */}

      {showCustomerList && (
        <div
          className="fixed inset-0 bg-black/50 z-40 md:hidden"
          onClick={() => setShowCustomerList(false)}
          aria-hidden="true"
        />
      )}

      {/* ================================================================== */}
      {/* LEFT — CUSTOMER LIST                                                */}
      {/* ================================================================== */}

      <div
        className={`
          fixed md:relative
          top-0 left-0
          h-full
          z-50 md:z-auto
          transition-transform duration-300
          ${
            showCustomerList
              ? "translate-x-0"
              : "-translate-x-full"
          }
          md:translate-x-0
        `}
        style={{
          width: 260,
          borderRight: "1px solid #1a2030",
          background: "#0a0f1a",
          overflowY: "auto",
        }}
      >
        {/* Customer list header */}

        <div
          className="px-4 py-3"
          style={{
            borderBottom: "1px solid #1a2030",
          }}
        >
          {/* Mobile close */}

          <div className="flex justify-end md:hidden mb-2">
            <button
              type="button"
              onClick={() =>
                setShowCustomerList(false)
              }
              className="text-[12px]"
              style={{ color: "#c8d8e8" }}
              aria-label="Close customer list"
            >
              ✕
            </button>
          </div>

          <div
            className="text-[11px] text-slate-500 font-mono uppercase tracking-wider"
            
          >
            KYC Customers
          </div>

          <div
            className="text-[11px] font-medium mt-0.5"
            style={{ color: "#c8d8e8" }}
          >
            {pendingCount} pending review
          </div>

          {/* Customer type filter */}

          <div
            className="flex mt-2 rounded overflow-hidden"
            style={{
              border: "1px solid #1a2030",
              width: "fit-content",
            }}
          >
            <button
              onClick={() => setTypeFilter("all")}
              className="px-2.5 py-1 text-[11px] font-mono"
              style={{
                background:
                  typeFilter === "all"
                    ? "#1a2030"
                    : "transparent",
                color:
                  typeFilter === "all"
                    ? "#c8d8e8"
                    : "#698199",
              }}
            >
              All
            </button>

            <button
              onClick={() => setTypeFilter("Individual")}
              className="px-2.5 py-1 text-[11px] font-mono"
              style={{
                background:
                  typeFilter === "Individual"
                    ? "#1a2030"
                    : "transparent",
                color:
                  typeFilter === "Individual"
                    ? "#c8d8e8"
                    : "#698199",
              }}
            >
              Individual
            </button>

            <button
              onClick={() => setTypeFilter("Organisation")}
              className="px-2.5 py-1 text-[11px] font-mono"
              style={{
                background:
                  typeFilter === "Organisation"
                    ? "#1a2030"
                    : "transparent",
                color:
                  typeFilter === "Organisation"
                    ? "#c8d8e8"
                    : "#698199",
              }}
            >
              Organisation
            </button>
          </div>

          {/* KYC status filter */}

          <select
            value={statusFilter}
            onChange={(event) =>
              setStatusFilter(
                event.target.value as StatusFilter,
              )
            }
            className="mt-2 px-2 py-1 text-[11px] font-mono rounded outline-none"
            style={{
              background: "#0a0f1a",
              border: "1px solid #1a2030",
              color: "#c8d8e8",
              width: "fit-content",
            }}
          >
            <option value="all">
              All ({customers.length})
            </option>

            <option value="Pending">
              Pending
            </option>

            <option value="In Review">
              In Review
            </option>

            <option value="Verified">
              Verified
            </option>

            <option value="Rejected">
              Rejected
            </option>
          </select>
        </div>

        {/* Customer list */}

        <div className="py-2">
          {visibleCustomers.length === 0 && (
            <div className="px-4 py-6 text-center">
              <span
                className="text-[14px] font-mono"
                style={{ color: "#3a5060" }}
              >
                No customers found.
              </span>
            </div>
          )}

          {visibleCustomers.map((customer) => {
            const statuses =
              REQUIRED_DOC_TYPES.map(
                (type) =>
                  docFor(customer, type)?.status ??
                  "Missing",
              );

            const statusColor = getStatusColor(
              customer.kycStatus,
            );

            return (
              <button
                type="button"
                key={customer.id}
                onClick={() =>
                  startKYCReview(customer)
                }
                className="w-full px-4 py-2.5 text-left transition-all"
                style={{
                  background:
                    selected === customer.id
                      ? "#1a2a3a"
                      : "transparent",

                  borderLeft:
                    selected === customer.id
                      ? "2px solid #5ba3ff"
                      : "2px solid transparent",
                }}
              >
                <div className="flex items-start justify-between">
                  <div>
                    <div
                      className="text-[11px] font-medium"
                      style={{ color: "#c8d8e8" }}
                    >
                      {customer.name}
                    </div>

                    <div
                      className="text-[10px] font-mono mt-0.5"
                      style={{ color: "#3a5060" }}
                    >
                      {customer.id} ·{" "}
                      {customer.type}
                    </div>
                  </div>

                  <span
                    className="text-[9px] font-mono px-1 py-0.5 rounded mt-0.5"
                    style={{
                      color: statusColor,
                      background:
                        statusColor + "18",
                      border:
                        `1px solid ${statusColor}30`,
                    }}
                  >
                    {customer.kycStatus}
                  </span>
                </div>

                {/* Required document status indicators */}

                <div className="flex gap-1 mt-1.5">
                  {statuses.map(
                    (status, index) => (
                      <div
                        key={`${customer.id}-doc-${index}`}
                        className="w-3 h-1 rounded-full"
                        style={{
                          background:
                            DOC_COLOR[status] +
                            "88",
                        }}
                      />
                    ),
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* ================================================================== */}
      {/* RIGHT — CUSTOMER DETAILS                                            */}
      {/* ================================================================== */}

      {detail ? (
        <div className="flex-1 overflow-y-auto">
          <div className="p-5 space-y-5">
            <div className="md:hidden mb-4 text-[11px]">
              <button onClick={() => setShowCustomerList(true)}>
                ☰ Customers
              </button>
            </div>

            {/* ------------------------------------------------------------ */}
            {/* Customer header                                               */}
            {/* ------------------------------------------------------------ */}

            <div className="flex items-start justify-between gap-3">
              <div>
                <h2
                  className="text-sm font-semibold pl-2"
                  style={{
                    color: "#c8d8e8",
                    fontFamily:
                      "var(--font-display)",
                  }}
                >
                  {detail.name}
                </h2>

                <div
                  className="text-[9px] font-mono mt-1 pl-2"
                  style={{
                    color: "#3a5060",
                  }}
                >
                  {detail.id}
                </div>
              </div>

              <div className="flex gap-2 flex-shrink-0">
                {/* Reject */}

                <button
                  onClick={() => setShowRejectBox((v) => !v)}
                  className="px-3 py-1.5 text-[11px] font-mono font-medium rounded"
                  style={{
                    background:
                      detail.kycStatus ===
                      "Verified"
                        ? "#1a2030"
                        : "#f0455f22",

                    color:
                      detail.kycStatus ===
                      "Verified"
                        ? "#3a5060"
                        : "#f0455f",

                    border:
                      detail.kycStatus ===
                      "Verified"
                        ? "1px solid #1a2030"
                        : "1px solid #f0455f44",

                    cursor:
                      detail.kycStatus ===
                      "Verified"
                        ? "not-allowed"
                        : "pointer",
                  }}
                >
                  Reject KYC
                </button>

                {/* Approve */}

                <button
                  disabled={!canApproveKyc}
                  onClick={approveKYC}
                  title={
                    !canApproveKyc
                      ? "Verify all available documents or complete Aadhaar OTP and Face verification"
                      : ""
                  }
                  className="px-3 py-1.5 text-[11px] font-mono font-medium rounded"
                  style={{
                    background: canApproveKyc ? "#22c55e" : "#1a2030",
                    color: canApproveKyc ? "#000" : "#3a5060",
                    cursor: canApproveKyc ? "pointer" : "not-allowed",
                  }}
                >
                  Approve KYC ✓
                </button>
              </div>
            </div>

            {/* ------------------------------------------------------------ */}
            {/* Customer summary                                              */}
            {/* ------------------------------------------------------------ */}

            <div
              className="grid grid-cols-2 md:grid-cols-3 gap-4 p-3 rounded-lg"
              style={{
                background: "#0a0f1a",
                border: "1px solid #1a2030",
              }}
            >
              {/* Customer ID */}

              <div>
                <div
                  className="text-[12px] text-slate-500 font-mono uppercase"  
                >
                  Customer ID
                </div>

                <div
                  className="text-[11px] mt-1"
                  style={{
                    color: "#c8d8e8",
                  }}
                >
                  {detail.id}
                </div>
              </div>

              {/* Mobile */}

              <div>
                <div
                  className="text-[12px] text-slate-500  font-mono uppercase"
                >
                  Mobile Number
                </div>

                <div
                  className="text-[11px] mt-1"
                  style={{
                    color: "#c8d8e8",
                  }}
                >
                  {detail.mobile}
                </div>
              </div>

              {/* CKYC */}

              <div>
                <div
                  className="text-[12px] text-slate-500  font-mono uppercase"
                >
                  CKYC Number
                </div>

                <div
                  className="text-[11px] mt-1"
                  style={{
                    color: "#c8d8e8",
                  }}
                >
                  {detail.kycDetails
                    ?.referenceNumber || "-"}
                </div>
              </div>

              {/* PAN */}

              <div>
                <div
                  className="text-[12px] text-slate-500  font-mono uppercase"
                >
                  PAN Number
                </div>

                <div
                  className="text-[11px] mt-1"
                  style={{
                    color: "#c8d8e8",
                  }}
                >
                  {detail.pan}
                </div>
              </div>

              {/* Aadhaar */}

              <div>
                <div
                  className="text-[12px] text-slate-500  font-mono uppercase"
                >
                  Aadhaar Number
                </div>

                <div
                  className="text-[11px] mt-1"
                  style={{
                    color: "#c8d8e8",
                  }}
                >
                  {detail.aadhaar}
                </div>
              </div>

              {/* KYC status */}

              <div>
                <div
                  className="text-[12px] text-slate-500  font-mono uppercase"
                >
                  KYC Status
                </div>

                <div
                  className="text-[11px] mt-1"
                  style={{
                    color: getStatusColor(
                      detail.kycStatus,
                    ),
                  }}
                >
                  {detail.kycStatus}
                </div>
              </div>
            </div>

            {/* ------------------------------------------------------------ */}
            {/* Rejection box                                                 */}
            {/* ------------------------------------------------------------ */}

            {showRejectBox && (
              <div
                className="rounded-lg p-4"
                style={{
                  background: "#f0455f11",
                  border:
                    "1px solid #f0455f44",
                }}
              >
                <div
                  className="text-[11px] font-mono uppercase tracking-wider mb-2"
                  style={{ color: "#f0455f" }}
                >
                  Reason for rejection
                </div>

                <textarea
                  className="w-full h-14 text-[11px] p-2 rounded resize-none outline-none font-mono"
                  style={{
                    background: "#0a0f1a",
                    border:
                      "1px solid #1a2030",
                    color: "#c8d8e8",
                  }}
                  placeholder="e.g. Aadhaar image unreadable, name mismatch on PAN..."
                  value={rejectReason}
                  onChange={(event) =>
                    setRejectReason(
                      event.target.value,
                    )
                  }
                />

                <button
                  type="button"
                  onClick={rejectKYC}
                  disabled={!rejectReason.trim()}
                  className="mt-2 px-3 py-1.5 text-[11px] font-mono font-medium rounded"
                  style={{
                    background:
                      rejectReason.trim()
                        ? "#f0455f"
                        : "#1a2030",

                    color:
                      rejectReason.trim()
                        ? "#fff"
                        : "#3a5060",

                    cursor:
                      rejectReason.trim()
                        ? "pointer"
                        : "not-allowed",
                  }}
                >
                  Confirm Rejection
                </button>
              </div>
            )}

            {/* ------------------------------------------------------------ */}
            {/* KYC / eKYC tabs                                               */}
            {/* ------------------------------------------------------------ */}

            <div
              className="flex rounded-lg overflow-hidden"
              style={{
                border:
                  "1px solid #1a2030",
                background: "#0a0f1a",
              }}
            >
              <button
                onClick={() => setActiveTab("kyc")}
                className="flex-1 py-2.5 text-sm font-mono font-medium"
                style={{
                  background:
                    activeTab === "kyc"
                      ? "#1a2a3a"
                      : "transparent",

                  color:
                    activeTab === "kyc"
                      ? "#c8d8e8"
                      : "#698199",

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
                className="flex-1 py-2.5 text-sm font-mono font-medium"
                style={{
                  background:
                    activeTab === "ekyc"
                      ? "#1a2a3a"
                      : "transparent",

                  color:
                    activeTab === "ekyc"
                      ? "#c8d8e8"
                      : "#698199",

                  borderBottom:
                    activeTab === "ekyc"
                      ? "2px solid #8b5cf6"
                      : "2px solid transparent",
                }}
              >
                eKYC
              </button>
            </div>

            {/* ------------------------------------------------------------ */}
            {/* Tab content                                                    */}
            {/* ------------------------------------------------------------ */}

            {activeTab === "kyc" ? (
              <KYCTab
                customer={detail}
                onUpdateCustomer={(
                  patch,
                  description,
                ) =>
                  updateCustomer(
                    detail.id,
                    patch,
                    description,
                  )
                }
              />
            ) : (
              <EKYCTab
                customer={detail}
                onUpdateCustomer={(
                  patch,
                  description,
                ) =>
                  updateCustomer(
                    detail.id,
                    patch,
                    description,
                  )
                }
              />
            )}
          </div>
        </div>
      ) : (
        /* ================================================================== */
        /* NO CUSTOMER SELECTED                                               */
        /* ================================================================== */

        <div className="flex-1 flex items-center justify-center">
          <span className="text-sm font-mono" style={{ color: "#3a5060" }}>
            Select a customer to review KYC
          </span>
        </div>
      )}
    </div>
  );
}