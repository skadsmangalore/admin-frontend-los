import { useState } from "react";
import type { Customer } from "../../types";
import { useAppSelector, useAppDispatch } from "../../store/hooks";
import {
  customerUpdated,
  customerActivityAdded,
} from "../../store/customersSlice";
import { CUSTOMERS } from "../../data";
import { KYC_STATUS_COLOR } from "./../customer/customerConstants";
import { REQUIRED_DOC_TYPES, DOC_COLOR, docFor, todayISO } from "./KycApi";
import KYCTab from "./KycTab";
import EKYCTab from "./EkycTab";

export default function KYCScreen() {
  const dispatch = useAppDispatch();
  const customers = useAppSelector((s) => s.customers.items);

  const pending = customers.filter((c) => c.kycStatus !== "Verified");
  const [statusFilter, setStatusFilter] = useState<
    "all" | "Pending" | "In Review" | "Verified" | "Rejected"
  >("all");
  const [typeFilter, setTypeFilter] = useState<
    "all" | "Individual" | "Organisation"
  >("all");

  const [selected, setSelected] = useState<string | null>(
    pending[0]?.id ?? customers[0]?.id ?? null,
  );
  const [showCustomerList, setShowCustomerList] = useState(false);
  const [rejectReason, setRejectReason] = useState("");
  const [showRejectBox, setShowRejectBox] = useState(false);
  const [activeTab, setActiveTab] = useState<"kyc" | "ekyc">("kyc");

  const detail = customers.find((c) => c.id === selected) ?? null;

  // ── Overall Approve / Reject KYC
  const allDocumentsVerified = detail
    ? detail.documents.length > 0 &&
      detail.documents.every((doc) => doc.status === "Verified")
    : false;

  const ekycCompleted = detail
    ? docFor(detail, "Aadhaar")?.status === "Verified" &&
      docFor(detail, "Photo")?.status === "Verified"
    : false;

  const canApproveKyc = allDocumentsVerified || ekycCompleted;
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
        : "KYC approved — all available documents verified",
    );
  }

  function rejectKYC() {
    if (!detail || !rejectReason.trim()) return;
    updateCustomer(
      detail.id,
      {
        kycStatus: "Rejected",
        kycDetails: { ...detail.kycDetails, remarks: rejectReason.trim() },
      },
      `KYC rejected — ${rejectReason.trim()}`,
    );
    setRejectReason("");
    setShowRejectBox(false);
  }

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

  function startKYCReview(customer: Customer) {
    setSelected(customer.id);
    setActiveTab("kyc");

    setShowCustomerList(false);

    if (customer.kycStatus === "Pending") {
      updateCustomer(
        customer.id,
        { kycStatus: "In Review" },
        "KYC review started",
      );
    }
  }

  const baseList =
    statusFilter === "all"
      ? customers
      : customers.filter((c) => c.kycStatus === statusFilter);

  const visibleCustomers =
    typeFilter === "all"
      ? baseList
      : baseList.filter((c) => c.type === typeFilter);

  return (
    <div className="flex h-full" style={{ minHeight: 0 }}>
      {/* ------------------------------------------------------------------ */}
      {/* LEFT: Customer list                                                */}
      {/* ------------------------------------------------------------------ */}

      {/* Mobile Backdrop */}
      {showCustomerList && (
        <div
          className="fixed inset-0 bg-black/50 z-40 md:hidden"
          onClick={() => setShowCustomerList(false)}
        />
      )}

      {/* Customer List */}
      <div
        className={`
      fixed md:relative
      top-0 left-0
      h-full
      z-50 md:z-auto
      transition-transform duration-300
      ${showCustomerList ? "translate-x-0" : "-translate-x-full"}
      md:translate-x-0
    `}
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
          <div className="flex justify-end items-end md:hidden mb-2">
            <button
              onClick={() => setShowCustomerList(false)}
              style={{ color: "#c8d8e8" }}
            >
              ✕
            </button>
          </div>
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
              onClick={() => setTypeFilter("all")}
              className="px-2.5 py-1 text-[9px] font-mono"
              style={{
                background: typeFilter === "all" ? "#1a2030" : "transparent",
                color: typeFilter === "all" ? "#c8d8e8" : "#698199",
              }}
            >
              All
            </button>

            <button
              onClick={() => setTypeFilter("Individual")}
              className="px-2.5 py-1 text-[9px] font-mono"
              style={{
                background:
                  typeFilter === "Individual" ? "#1a2030" : "transparent",
                color: typeFilter === "Individual" ? "#c8d8e8" : "#698199",
              }}
            >
              Individual
            </button>

            <button
              onClick={() => setTypeFilter("Organisation")}
              className="px-2.5 py-1 text-[9px] font-mono"
              style={{
                background:
                  typeFilter === "Organisation" ? "#1a2030" : "transparent",
                color: typeFilter === "Organisation" ? "#c8d8e8" : "#698199",
              }}
            >
              Organisation
            </button>
          </div>

          <select
            value={statusFilter}
            onChange={(e) =>
              setStatusFilter(e.target.value as typeof statusFilter)
            }
            className="mt-2 px-2 py-1 text-[9px] font-mono rounded outline-none"
            style={{
              background: "#0a0f1a",
              border: "1px solid #1a2030",
              color: "#c8d8e8",
              width: "fit-content",
            }}
          >
            <option value="all">All ({customers.length})</option>
            <option value="Pending">Pending</option>
            <option value="In Review">In Review</option>
            <option value="Verified">Verified</option>
            <option value="Rejected">Rejected</option>
          </select>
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
          <div className="p-5 space-y-5">
            <div className="md:hidden mb-4 text-[10px]">
              <button onClick={() => setShowCustomerList(true)}>
                ☰ Customers
              </button>
            </div>
            {/* Customer header */}
            <div className="flex items-start justify-between">
              <div>
                <h2
                  className="text-sm font-semibold pl-2"
                  style={{
                    color: "#c8d8e8",
                    fontFamily: "var(--font-display)",
                  }}
                >
                  {detail.name}
                </h2>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => setShowRejectBox((v) => !v)}
                  className="px-3 py-1.5 text-[10px] font-mono font-medium rounded"
                  style={{
                    background: "#f0455f22",
                    color: "#f0455f",
                    border: "1px solid #f0455f44",
                  }}
                >
                  Reject KYC
                </button>
                <button
                  disabled={!canApproveKyc}
                  onClick={approveKYC}
                  title={
                    !canApproveKyc
                      ? "Verify all available documents or complete Aadhaar OTP and Face verification"
                      : ""
                  }
                  className="px-3 py-1.5 text-[10px] font-mono font-medium rounded"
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
            <div
              className="grid grid-cols-2 md:grid-cols-3 gap-4 p-2 rounded-lg"
              style={{
                background: "#0a0f1a",
                border: "1px solid #1a2030",
              }}
            >
              <div>
                <div
                  className="text-[9px] font-mono uppercase"
                  style={{ color: "#3a5060" }}
                >
                  Customer ID
                </div>
                <div className="text-[11px] mt-1" style={{ color: "#c8d8e8" }}>
                  {detail.id}
                </div>
              </div>

              <div>
                <div
                  className="text-[9px] font-mono uppercase"
                  style={{ color: "#3a5060" }}
                >
                  Mobile Number
                </div>
                <div className="text-[11px] mt-1" style={{ color: "#c8d8e8" }}>
                  {detail.mobile}
                </div>
              </div>

              <div>
                <div
                  className="text-[9px] font-mono uppercase"
                  style={{ color: "#3a5060" }}
                >
                  CKYC Number
                </div>
                <div className="text-[11px] mt-1" style={{ color: "#c8d8e8" }}>
                  {detail.kycDetails?.referenceNumber || "-"}
                </div>
              </div>

              <div>
                <div
                  className="text-[9px] font-mono uppercase"
                  style={{ color: "#3a5060" }}
                >
                  PAN Number
                </div>
                <div className="text-[11px] mt-1" style={{ color: "#c8d8e8" }}>
                  {detail.pan}
                </div>
              </div>

              <div>
                <div
                  className="text-[9px] font-mono uppercase"
                  style={{ color: "#3a5060" }}
                >
                  Aadhaar Number
                </div>
                <div className="text-[11px] mt-1" style={{ color: "#c8d8e8" }}>
                  {detail.aadhaar}
                </div>
              </div>

              <div>
                <div
                  className="text-[9px] font-mono uppercase"
                  style={{ color: "#3a5060" }}
                >
                  KYC Status
                </div>
                <div
                  className="text-[11px] mt-1"
                  style={{
                    color: KYC_STATUS_COLOR[detail.kycStatus],
                  }}
                >
                  {detail.kycStatus}
                </div>
              </div>
            </div>

            {showRejectBox && (
              <div
                className="rounded-lg p-4"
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
                    background: rejectReason.trim() ? "#f0455f" : "#1a2030",
                    color: rejectReason.trim() ? "#fff" : "#3a5060",
                  }}
                >
                  Confirm Rejection
                </button>
              </div>
            )}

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
              <KYCTab
                customer={detail}
                onUpdateCustomer={(patch, description) =>
                  updateCustomer(detail.id, patch, description)
                }
              />
            ) : (
              <EKYCTab
                customer={detail}
                onUpdateCustomer={(patch, description) =>
                  updateCustomer(detail.id, patch, description)
                }
              />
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
