import { useEffect, useMemo, useState } from "react";
import {
  Percent,
  Search,
  Plus,
  Pencil,
  X,
  ChevronLeft,
  ChevronRight,
  Eye,
  Box,
} from "lucide-react";
import {
  getLoanProducts,
  createLoanProduct,
  updateLoanProduct,
} from "./LoanProductApi";
import type {
  LoanProduct,
  LoanType,
  LoanStatus,
  LoanProductFormData,
} from "../../types";

const LOAN_TYPES: LoanType[] = [
  "Home",
  "Auto",
  "Personal",
  "Business",
  "Education",
  "Gold",
  "Mortgage",
  "Agricultural",
  "Two-Wheeler",
  "Consumer Durable",
];

const LOAN_CATEGORIES = [
  "Retail",
  "Corporate",
  "MSME",
  "Agriculture",
  "Institutional",
];

const emptyForm: LoanProductFormData = {
  code: "",
  category: "Retail",
  name: "",
  type: "Home",
  minAmount: "",
  maxAmount: "",
  minTenure: "",
  maxTenure: "",
  rateType: "Floating",
  rate: "",
  processingFee: "",
  prepaymentCharge: "",
  minCreditScore: "",
  collateralRequired: "Yes",
  eligibilityCriteria: "",
  glAccount: "",
  description: "",
  status: "Approved",
};

export default function LoanProducts() {
  const [products, setProducts] = useState<LoanProduct[]>([]);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState("");

  const [typeFilter, setTypeFilter] = useState<"All" | LoanType>("All");

  const [statusFilter, setStatusFilter] = useState<"All" | LoanStatus>("All");

  const [pageSize, setPageSize] = useState(5);

  const [currentPage, setCurrentPage] = useState(1);

  const [showModal, setShowModal] = useState(false);

  const [editingProduct, setEditingProduct] = useState<LoanProduct | null>(
    null,
  );

  const [viewingProduct, setViewingProduct] = useState<LoanProduct | null>(
    null,
  );

  const [formData, setFormData] = useState<LoanProductFormData>(emptyForm);

  const [saving, setSaving] = useState(false);

  // ============================================================
  // LOAD LOAN PRODUCTS
  // ============================================================

  useEffect(() => {
    loadLoanProducts();
  }, []);

  async function loadLoanProducts() {
    try {
      setLoading(true);
      setError(null);

      const response = await getLoanProducts();

      setProducts(response);
    } catch (error) {
      console.error("Failed to load loan products:", error);

      setError("Failed to load loan product details.");
    } finally {
      setLoading(false);
    }
  }

  // ============================================================
  // FILTER
  // ============================================================

  const filteredProducts = useMemo(() => {
    const searchValue = search.toLowerCase().trim();

    return products.filter((product) => {
      const matchesSearch =
        searchValue === "" ||
        product.name.toLowerCase().includes(searchValue) ||
        product.code.toLowerCase().includes(searchValue) ||
        product.category.toLowerCase().includes(searchValue) ||
        product.type.toLowerCase().includes(searchValue);

      const matchesType = typeFilter === "All" || product.type === typeFilter;

      const matchesStatus =
        statusFilter === "All" || product.status === statusFilter;

      return matchesSearch && matchesType && matchesStatus;
    });
  }, [products, search, typeFilter, statusFilter]);

  // ============================================================
  // PAGINATION
  // ============================================================

  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / pageSize));

  const safeCurrentPage = Math.min(currentPage, totalPages);

  const paginatedProducts = filteredProducts.slice(
    (safeCurrentPage - 1) * pageSize,
    safeCurrentPage * pageSize,
  );

  const startIndex =
    filteredProducts.length === 0 ? 0 : (safeCurrentPage - 1) * pageSize + 1;

  const endIndex = Math.min(
    safeCurrentPage * pageSize,
    filteredProducts.length,
  );

  // ============================================================
  // FORM INPUT
  // ============================================================

  function handleInputChange(field: keyof LoanProductFormData, value: string) {
    setFormData((previous) => ({
      ...previous,
      [field]: value,
    }));
  }

  // ============================================================
  // ADD PRODUCT
  // ============================================================

  function handleAddProduct() {
    setEditingProduct(null);

    const nextNumber = products.length + 1;

    setFormData({
      ...emptyForm,
      code: `PR-${String(nextNumber).padStart(4, "0")}`,
    });

    setShowModal(true);
  }

  // ============================================================
  // VIEW PRODUCT
  // ============================================================

  function handleViewProduct(product: LoanProduct) {
    setViewingProduct(product);
  }

  // ============================================================
  // EDIT PRODUCT
  // ============================================================

  function handleEditProduct(product: LoanProduct) {
    setEditingProduct(product);

    setFormData({
      code: product.code,
      category: product.category,
      name: product.name,
      type: product.type,

      minAmount: String(product.minAmount),
      maxAmount: String(product.maxAmount),
      minTenure: String(product.minTenure),
      maxTenure: String(product.maxTenure),

      rateType: product.rateType,
      rate: String(product.rate),
      processingFee: String(product.processingFee),
      prepaymentCharge: product.prepaymentCharge || "",

      minCreditScore: product.minCreditScore || "",
      collateralRequired: product.collateralRequired || "Yes",
      eligibilityCriteria: product.eligibilityCriteria || "",

      glAccount: product.glAccount,
      description: product.description || "",
      status: product.status,
    });

    setShowModal(true);
  }

  // CLOSE MODAL
  function handleCloseModal() {
    if (saving) return;

    setShowModal(false);
    setEditingProduct(null);
    setFormData(emptyForm);
  }

  async function handleSaveProduct() {
    // VALIDATION
    if (!formData.name.trim()) {
      alert("Product Name is empty");
      return;
    }

    if (!formData.code.trim()) {
      alert("Product Code is empty");
      return;
    }

    if (!formData.minAmount.trim() || !formData.maxAmount.trim()) {
      alert("Minimum and Maximum Loan Amount are required");
      return;
    }

    if (!formData.minTenure.trim() || !formData.maxTenure.trim()) {
      alert("Minimum and Maximum Tenure are required");
      return;
    }

    if (!formData.rate.trim()) {
      alert("Interest Rate is empty");
      return;
    }

    if (!formData.processingFee.trim()) {
      alert("Processing Fee is empty");
      return;
    }

    if (!formData.glAccount.trim()) {
      alert("Loan Account GL is empty");
      return;
    }

    // ============================================================
    // SAVE / UPDATE
    // ============================================================

    try {
      setSaving(true);

      // EDIT EXISTING PRODUCT
      if (editingProduct) {
        const updatedProduct = await updateLoanProduct(
          editingProduct.id,
          formData,
        );

        setProducts((previous) =>
          previous.map((product) =>
            product.id === updatedProduct.id ? updatedProduct : product,
          ),
        );

        alert("Loan product updated successfully");
      }

      // CREATE NEW PRODUCT
      else {
        const newProduct = await createLoanProduct(formData);

        setProducts((previous) => [newProduct, ...previous]);

        alert("Loan product created successfully");
      }

      // CLOSE MODAL
      setShowModal(false);
      setEditingProduct(null);
      setFormData(emptyForm);
    } catch (error) {
      console.error("Failed to save loan product:", error);

      alert("Failed to save loan product. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="min-h-full bg-[#08090d] p-4 text-white md:p-6">
      <div className="mb-6 rounded-2xl border border-[#1d2733] bg-[#10141c] p-6 shadow-lg">
        <div className="flex items-center gap-3">
          <div className=" flex items-center">
            <Box size={28} className="text-indigo-500" />
          </div>
          <h1 className="text-lg font-semibold text-slate-200">
            System Settings - Loan Product Code Management
          </h1>
        </div>
      </div>
      {/* ======================================================
          PAGE HEADER
      ======================================================= */}

      <div className="mb-6 rounded-2xl border border-[#1d2733] bg-[#10141c] p-6 shadow-lg">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-3">
            <div>
              <h1 className="text-xl font-bold text-white">Loan Products</h1>

              <p className="mt-1 text-sm text-[#71839a]">
                Manage loan product codes and eligibility criteria
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            {/* <button
              type="button"
              className="flex items-center gap-1.5 bg-[#1c9be8] px-4 py-2.5 rounded hover:bg-[#1580c4] text-sm font-medium"
            >
              Benchmark Settings
            </button> */}
            <button
              type="button"
              onClick={handleAddProduct}
              className="flex items-center gap-1.5 bg-[#1c9be8] px-4 py-2.5 rounded hover:bg-[#1580c4] text-sm font-medium"
            >
              <Plus size={19} />
              Add Loan Product
            </button>
          </div>
        </div>
      </div>

      {/* SEARCH + FILTERS */}

      <div className="mb-6 rounded-2xl border border-[#1d2733] bg-[#10141c] p-3 shadow-lg">
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1.6fr_1fr_1fr]">
          <div className="relative">
            <Search
              size={20}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-[#71839a]"
            />

            <input
              type="text"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setCurrentPage(1);
              }}
              placeholder="Search by product name, code, or loan type..."
              className="h-10 w-full rounded-xl border border-[#293545] bg-[#0b1017] pl-12 pr-4 text-sm text-white outline-none transition placeholder:text-[#536579] focus:border-[#667eea] focus:ring-1 focus:ring-[#667eea]"
            />
          </div>

          <select
            value={typeFilter}
            onChange={(event) => {
              setTypeFilter(event.target.value as "All" | LoanType);

              setCurrentPage(1);
            }}
            className="h-10 rounded-xl border border-[#293545] bg-[#0b1017] px-2 text-sm text-white outline-none focus:border-[#667eea]"
          >
            <option value="All">All Loan Types</option>

            {LOAN_TYPES.map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(event) => {
              setStatusFilter(event.target.value as "All" | LoanStatus);

              setCurrentPage(1);
            }}
            className="h-10 rounded-xl border border-[#293545] bg-[#0b1017] px-2 text-sm text-white outline-none focus:border-[#667eea]"
          >
            <option value="All">All Status</option>
            <option value="Approved">Approved</option>
            <option value="Rejected">Rejected</option>
            <option value="Pending">Pending</option>
          </select>
        </div>
        <div className="mt-4 flex items-center gap-3">
          <select
            value={pageSize}
            onChange={(event) => {
              setPageSize(Number(event.target.value));

              setCurrentPage(1);
            }}
            className="h-10 w-32 rounded-lg border border-[#293545] bg-[#0b1017] px-3 text-sm text-white outline-none focus:border-[#667eea]"
          >
            <option value={5}>5</option>
            <option value={10}>10</option>
            <option value={20}>20</option>
            <option value={50}>50</option>
          </select>
        </div>
      </div>

      {/* ======================================================
          TABLE
      ======================================================= */}

      <div className="overflow-hidden rounded-2xl border border-[#1d2733] bg-[#10141c] shadow-lg">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1350px] border-collapse">
            <thead>
              <tr className="border-b border-[#293545] bg-[#151c27] text-left">
                <th className="px-4 py-3 text-[10px] font-bold uppercase tracking-wider text-[#9cafc3]">
                  S.No
                </th>

                <th className="px-4 py-3 text-[10px] font-bold uppercase tracking-wider text-[#9cafc3]">
                  Product Name
                </th>

                <th className="px-4 py-3 text-[10px] font-bold uppercase tracking-wider text-[#9cafc3]">
                  Code
                </th>

                <th className="px-4 py-3 text-[10px] font-bold uppercase tracking-wider text-[#9cafc3]">
                  Loan Category
                </th>

                <th className="px-4 py-3 text-[10px] font-bold uppercase tracking-wider text-[#9cafc3]">
                  Loan Type
                </th>

                <th className="px-4 py-3 text-[10px] font-bold uppercase tracking-wider text-[#9cafc3]">
                  Interest Rate
                </th>

                <th className="px-4 py-3 text-[10px] font-bold uppercase tracking-wider text-[#9cafc3]">
                  Amount Range
                </th>

                <th className="px-4 py-3 text-[10px] font-bold uppercase tracking-wider text-[#9cafc3]">
                  Loan Account GL
                </th>

                <th className="px-4 py-3 text-[10px] font-bold uppercase tracking-wider text-[#9cafc3]">
                  Status
                </th>

                <th className="px-8 py-3 text-[10px] font-bold uppercase tracking-wider text-[#9cafc3]">
                  Actions
                </th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td
                    colSpan={10}
                    className="px-4 py-10 text-center text-xs text-[#71839a]"
                  >
                    Loading loan products...
                  </td>
                </tr>
              ) : error ? (
                /* ERROR */

                <tr>
                  <td
                    colSpan={10}
                    className="px-4 py-10 text-center text-xs text-red-400"
                  >
                    {error}
                  </td>
                </tr>
              ) : paginatedProducts.length === 0 ? (
                /* EMPTY */

                <tr>
                  <td
                    colSpan={10}
                    className="px-4 py-8 text-center text-xs text-[#71839a]"
                  >
                    No loan products found.
                  </td>
                </tr>
              ) : (
                paginatedProducts.map((product, index) => (
                  <tr
                    key={product.id}
                    className="border-b border-[#1d2733] transition hover:bg-[#151c27]"
                  >
                    <td className="px-4 py-3 text-xs text-[#71839a]">
                      {startIndex + index}
                    </td>

                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-semibold text-[#d9e2ec]">
                          {product.name}
                        </span>
                      </div>
                    </td>

                    <td className="px-4 py-3">
                      <span className="rounded-md border border-[#34416a] bg-[#171d35] px-2 py-1 font-mono text-[10px] text-[#8ea5ff]">
                        {product.code}
                      </span>
                    </td>

                    <td className="px-4 py-3 text-xs text-[#b7c4d2]">
                      {product.category}
                    </td>

                    <td className="px-4 py-3">
                      <span className="inline-flex items-center rounded-md border border-blue-700/40 bg-blue-500/10 px-2 py-1 text-[10px] font-semibold text-blue-400">
                        {product.type}
                      </span>
                    </td>

                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1 text-xs text-[#b7c4d2]">
                        {product.rate}%
                      </div>
                    </td>

                    <td className="px-4 py-3 text-xs text-[#b7c4d2]">
                      ₹{(product.minAmount / 100000).toFixed(0)}L – ₹
                      {(product.maxAmount / 100000).toFixed(0)}L
                    </td>

                    <td className="px-4 py-3 text-xs text-[#b7c4d2]">
                      {product.glAccount}
                    </td>

                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex items-center rounded-md border px-2 py-1 text-[10px] font-semibold ${
                          product.status === "Approved"
                            ? "border-green-700/40 bg-green-500/10 text-green-400"
                            : product.status === "Pending"
                              ? "border-yellow-700/40 bg-yellow-500/10 text-yellow-400"
                              : "border-red-700/40 bg-red-500/10 text-red-400"
                        }`}
                      >
                        <span />
                        {product.status}
                      </span>
                    </td>

                    <td className="px-10 py-3">
                      <div className="">
                        <button
                          type="button"
                          onClick={() => handleViewProduct(product)}
                          title="View Full Details"
                          className="rounded-md border border-blue-800/40 bg-blue-500/10 p-1.5 text-blue-400 transition hover:bg-blue-500/20"
                        >
                          <Eye size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* ====================================================
            PAGINATION
        ===================================================== */}

        <div className="flex flex-col gap-4 border-t border-[#1d2733] px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-[#71839a]">
            Showing{" "}
            <span className="font-semibold text-[#b7c4d2]">{startIndex}</span>{" "}
            to <span className="font-semibold text-[#b7c4d2]">{endIndex}</span>{" "}
            of{" "}
            <span className="font-semibold text-[#b7c4d2]">
              {filteredProducts.length}
            </span>{" "}
            products
          </p>

          <div className="flex items-center gap-2">
            {/* PREVIOUS */}

            <button
              type="button"
              disabled={safeCurrentPage === 1}
              onClick={() => setCurrentPage((page) => Math.max(1, page - 1))}
              className="rounded-lg border border-[#293545] bg-[#0d121a] p-2 text-[#9cafc3] transition hover:bg-[#1a2330] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronLeft size={18} />
            </button>

            <span className="px-3 text-sm font-medium text-[#b7c4d2]">
              Page {safeCurrentPage} of {totalPages}
            </span>

            {/* NEXT */}

            <button
              type="button"
              disabled={safeCurrentPage === totalPages}
              onClick={() =>
                setCurrentPage((page) => Math.min(totalPages, page + 1))
              }
              className="rounded-lg border border-[#293545] bg-[#0d121a] p-2 text-[#9cafc3] transition hover:bg-[#1a2330] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronRight size={18} />
            </button>
          </div>
        </div>
      </div>

      {/* ======================================================
    VIEW PRODUCT MODAL
======================================================= */}

      {viewingProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <div className="max-h-[90vh] w-full max-w-5xl overflow-y-auto rounded-2xl border border-[#293545] bg-[#10141c] shadow-2xl">
            <div className="space-y-6 p-6">
              <div className="flex justify-between items-center border-b border-[#293545] p-2">
                <h3 className="text-lg font-bold text-white">
                  Loan Product Details
                </h3>

                <button
                  type="button"
                  onClick={() => setViewingProduct(null)}
                  className="rounded-full bg-white p-2 text-[#1f2937] transition hover:bg-gray-200"
                >
                  <X size={20} />
                </button>
              </div>

              {/* PRODUCT PROFILE + RATE & FEES */}
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                <div className="overflow-hidden rounded-2xl border border-[#293545] bg-[#0d121a]">
                  <div className="flex items-center gap-3 border-b border-[#293545] bg-[#151c27] px-5 py-4">
                    <h3 className="text-lg font-bold text-white">
                      Product Profile
                    </h3>
                  </div>

                  <div className="divide-y divide-[#293545]">
                    <div className="flex items-center justify-between gap-4 px-5 py-4">
                      <span className="text-sm text-[#71839a]">
                        Loan Category:
                      </span>

                      <span className="text-sm font-bold text-white">
                        {viewingProduct.category}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-4 px-5 py-4">
                      <span className="text-sm text-[#71839a]">Loan Type:</span>

                      <span className="text-sm font-bold text-white">
                        {viewingProduct.type}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-4 px-5 py-4">
                      <span className="text-sm text-[#71839a]">
                        Loan Account GL:
                      </span>

                      <span className="rounded-md bg-[#171d35] px-3 py-1.5 font-mono text-sm font-bold text-[#8ea5ff]">
                        {viewingProduct.glAccount}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-4 px-5 py-4">
                      <span className="text-sm text-[#71839a]">
                        Amount Range:
                      </span>

                      <span className="text-sm font-bold text-white">
                        ₹{viewingProduct.minAmount.toLocaleString()} – ₹
                        {viewingProduct.maxAmount.toLocaleString()}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-4 px-5 py-4">
                      <span className="text-sm text-[#71839a]">
                        Tenure Range:
                      </span>

                      <span className="text-sm font-bold text-white">
                        {viewingProduct.minTenure} – {viewingProduct.maxTenure}{" "}
                        months
                      </span>
                    </div>
                  </div>
                </div>

                {/* RATE & FEES */}
                <div className="overflow-hidden rounded-2xl border border-[#293545] bg-[#0d121a]">
                  <div className="flex items-center gap-3 border-b border-[#293545] bg-[#151c27] px-5 py-4">
                    <Percent size={20} className="text-[#667eea]" />

                    <h3 className="text-lg font-bold text-white">
                      Rate &amp; Fees
                    </h3>
                  </div>

                  <div className="divide-y divide-[#293545]">
                    <div className="flex items-center justify-between gap-4 px-5 py-5">
                      <span className="text-sm text-[#71839a]">
                        Interest Rate:
                      </span>

                      <span className="text-sm font-bold text-white">
                        {viewingProduct.rate}% ({viewingProduct.rateType})
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-4 px-5 py-5">
                      <span className="text-sm text-[#71839a]">
                        Processing Fee:
                      </span>

                      <span className="text-sm font-bold text-white">
                        {viewingProduct.processingFee}% of loan amount
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-4 px-5 py-5">
                      <span className="text-sm text-[#71839a]">
                        Prepayment Charge:
                      </span>

                      <span className="text-sm font-bold text-white">
                        {viewingProduct.prepaymentCharge || "—"}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* ELIGIBILITY */}
              <div className="overflow-hidden rounded-2xl border border-[#293545] bg-[#0d121a]">
                <div className="flex items-center gap-3 border-b border-[#293545] bg-[#151c27] px-5 py-4">
                  <div className="text-xl">✅</div>

                  <h3 className="text-lg font-bold text-white">
                    Eligibility Criteria
                  </h3>
                </div>

                <div className="grid grid-cols-1 divide-y divide-[#293545] md:grid-cols-2 md:divide-x md:divide-y-0">
                  <div className="flex items-center justify-between gap-4 px-5 py-5">
                    <span className="text-sm text-[#71839a]">
                      Minimum CIBIL Score:
                    </span>

                    <span className="text-sm font-bold text-white">
                      {viewingProduct.minCreditScore || "—"}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-4 px-5 py-5">
                    <span className="text-sm text-[#71839a]">
                      Collateral Required:
                    </span>

                    <span className="text-sm font-bold text-white">
                      {viewingProduct.collateralRequired || "—"}
                    </span>
                  </div>
                </div>

                <div className="border-t border-[#293545] px-5 py-5">
                  <span className="text-sm text-[#71839a]">
                    Additional Criteria:
                  </span>

                  <p className="mt-1 text-sm font-semibold text-white">
                    {viewingProduct.eligibilityCriteria || "—"}
                  </p>
                </div>

                {viewingProduct.description && (
                  <div className="border-t border-[#293545] px-5 py-5">
                    <span className="text-sm text-[#71839a]">Description:</span>

                    <p className="mt-1 text-sm font-semibold text-white">
                      {viewingProduct.description}
                    </p>
                  </div>
                )}
              </div>
            </div>

            <div className="flex justify-center gap-3 border-t border-[#293545] bg-[#0d121a] px-6 py-5">
              <button
                type="button"
                onClick={() => {
                  handleEditProduct(viewingProduct);
                  setViewingProduct(null);
                }}
                className="flex items-center gap-2 rounded-lg bg-gradient-to-r from-[#667eea] to-[#764ba2] px-3 py-1.5 font-semibold text-white shadow-lg transition hover:opacity-90"
              >
                <Pencil size={15} />
                Edit Product
              </button>

              <button
                type="button"
                onClick={() => setViewingProduct(null)}
                className="flex items-center gap-2 rounded-lg border border-[#334155] bg-[#151c27] px-3 py-1.5 font-semibold text-[#b7c4d2] transition hover:bg-[#1d2733] hover:text-white"
              >
                <X size={17} />
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================
          ADD / EDIT MODAL
      ======================================================= */}

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#293545] bg-[#10141c] shadow-2xl">
            {/* MODAL HEADER */}

            <div className="flex items-center justify-between border-b border-[#293545] px-6 py-5">
              <div>
                <h2 className="text-xl font-bold text-white">
                  {editingProduct ? "Edit Loan Product" : "Add Loan Product"}
                </h2>
              </div>

              <button
                type="button"
                onClick={handleCloseModal}
                disabled={saving}
                className="rounded-lg p-2 text-[#71839a] transition hover:bg-[#1a2330] hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
              >
                <X size={21} />
              </button>
            </div>

            {/* FORM */}

            <div className="space-y-6 p-6">
              <div className="rounded-xl border border-[#293545] bg-[#0d121a] p-5">
                <div className="mb-5 border-b border-[#293545] pb-3">
                  <h3 className="text-base font-bold text-[#8ea5ff]">
                    Basic Information
                  </h3>
                </div>

                <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                  <div>
                    <label className="mb-2 block text-sm font-semibold text-[#b7c4d2]">
                      Loan Category
                    </label>

                    <select
                      value={formData.category}
                      onChange={(event) =>
                        handleInputChange("category", event.target.value)
                      }
                      className="h-12 w-full rounded-lg border border-[#293545] bg-[#0b1017] px-3 text-sm text-white outline-none focus:border-[#667eea]"
                    >
                      {LOAN_CATEGORIES.map((category) => (
                        <option key={category} value={category}>
                          {category}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-2 block text-sm font-semibold text-[#b7c4d2]">
                      Sub Product Type
                    </label>

                    <select
                      value={formData.category}
                      onChange={(event) =>
                        handleInputChange("category", event.target.value)
                      }
                      className="h-12 w-full rounded-lg border border-[#293545] bg-[#0b1017] px-3 text-sm text-white outline-none focus:border-[#667eea]"
                    >
                      {LOAN_CATEGORIES.map((category) => (
                        <option key={category} value={category}>
                          {category}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-semibold text-[#b7c4d2]">
                      Product Name
                    </label>

                    <input
                      value={formData.name}
                      onChange={(event) =>
                        handleInputChange("name", event.target.value)
                      }
                      placeholder="e.g. Home Loan"
                      className="h-12 w-full rounded-lg border border-[#293545] bg-[#0b1017] px-3 text-sm text-white outline-none placeholder:text-[#536579] focus:border-[#667eea]"
                    />
                  </div>
                  <div>
                    <label className="mb-2 block text-sm font-semibold text-[#b7c4d2]">
                      Product Code
                    </label>

                    <input
                      value={formData.code}
                      onChange={(event) =>
                        handleInputChange("code", event.target.value)
                      }
                      placeholder="PRD-0001"
                      className="h-12 w-full rounded-lg border border-[#293545] bg-[#0b1017] px-3 font-mono text-sm text-white outline-none placeholder:text-[#536579] focus:border-[#667eea]"
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-semibold text-[#b7c4d2]">
                      Loan Type
                    </label>

                    <select
                      value={formData.type}
                      onChange={(event) =>
                        handleInputChange("type", event.target.value)
                      }
                      className="h-12 w-full rounded-lg border border-[#293545] bg-[#0b1017] px-3 text-sm text-white outline-none focus:border-[#667eea]"
                    >
                      {LOAN_TYPES.map((type) => (
                        <option key={type} value={type}>
                          {type}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-semibold text-[#b7c4d2]">
                      Status
                    </label>

                    <select
                      value={formData.status}
                      onChange={(event) =>
                        handleInputChange("status", event.target.value)
                      }
                      className="h-12 w-full rounded-lg border border-[#293545] bg-[#0b1017] px-3 text-sm text-white outline-none focus:border-[#667eea]"
                    >
                      <option value="Approved">Approved</option>
                      <option value="Rejected">Rejected</option>
                      <option value="Pending">Pending</option>
                    </select>
                  </div>

                  <div className="md:col-span-2">
                    <label className="mb-2 block text-sm font-semibold text-[#b7c4d2]">
                      Product Description
                    </label>

                    <textarea
                      rows={2}
                      value={formData.description}
                      onChange={(event) =>
                        handleInputChange("description", event.target.value)
                      }
                      placeholder="Brief description of this loan product..."
                      className="w-full resize-none rounded-lg border border-[#293545] bg-[#0b1017] p-3 text-sm text-white outline-none placeholder:text-[#536579] focus:border-[#667eea]"
                    />
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-[#293545] bg-[#0d121a] p-5">
                <div className="mb-5 border-b border-[#293545] pb-3">
                  <h3 className="text-base font-bold text-[#8ea5ff]">
                    Loan Amount &amp; Tenure
                  </h3>
                </div>

                <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                  <div className="md:col-span-2">
                    <label className="mb-2 block text-sm font-semibold text-[#b7c4d2]">
                      Currency
                    </label>

                    <select className="h-12 w-full rounded-lg border border-[#293545] bg-[#0b1017] px-3 text-sm text-white outline-none focus:border-[#667eea]">
                      <option value="">INR</option>
                      <option value="">USD</option>
                      <option value="">EUR</option>
                      <option value="">GBP</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-2 block text-sm font-semibold text-[#b7c4d2]">
                      Minimum Loan Amount (₹)
                    </label>

                    <input
                      type="number"
                      value={formData.minAmount}
                      onChange={(event) =>
                        handleInputChange("minAmount", event.target.value)
                      }
                      placeholder="50000"
                      className="h-12 w-full rounded-lg border border-[#293545] bg-[#0b1017] px-3 text-sm text-white outline-none placeholder:text-[#536579] focus:border-[#667eea]"
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-semibold text-[#b7c4d2]">
                      Maximum Loan Amount (₹)
                    </label>

                    <input
                      type="number"
                      value={formData.maxAmount}
                      onChange={(event) =>
                        handleInputChange("maxAmount", event.target.value)
                      }
                      placeholder="50000000"
                      className="h-12 w-full rounded-lg border border-[#293545] bg-[#0b1017] px-3 text-sm text-white outline-none placeholder:text-[#536579] focus:border-[#667eea]"
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-semibold text-[#b7c4d2]">
                      Minimum Tenure (Months)
                    </label>

                    <input
                      type="number"
                      value={formData.minTenure}
                      onChange={(event) =>
                        handleInputChange("minTenure", event.target.value)
                      }
                      placeholder="6"
                      className="h-12 w-full rounded-lg border border-[#293545] bg-[#0b1017] px-3 text-sm text-white outline-none placeholder:text-[#536579] focus:border-[#667eea]"
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-semibold text-[#b7c4d2]">
                      Maximum Tenure (Months)
                    </label>

                    <input
                      type="number"
                      value={formData.maxTenure}
                      onChange={(event) =>
                        handleInputChange("maxTenure", event.target.value)
                      }
                      placeholder="360"
                      className="h-12 w-full rounded-lg border border-[#293545] bg-[#0b1017] px-3 text-sm text-white outline-none placeholder:text-[#536579] focus:border-[#667eea]"
                    />
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-[#293545] bg-[#0d121a] p-5">
                <div className="mb-5 border-b border-[#293545] pb-3">
                  <h3 className="text-base font-bold text-[#8ea5ff]">
                    Interest Rate &amp; Fees
                  </h3>

                  <p className="mt-1 text-xs text-[#71839a]">
                    Enter pricing details for this product
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                  <div>
                    <label className="mb-2 block text-sm font-semibold text-[#b7c4d2]">
                      Rate Type
                    </label>

                    <select
                      value={formData.rateType}
                      onChange={(event) =>
                        handleInputChange("rateType", event.target.value)
                      }
                      className="h-12 w-full rounded-lg border border-[#293545] bg-[#0b1017] px-3 text-sm text-white outline-none focus:border-[#667eea]"
                    >
                      <option value="Fixed">Fixed</option>
                      <option value="Floating">Floating</option>
                      <option value="Hybrid">Hybrid</option>
                    </select>
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-semibold text-[#b7c4d2]">
                      Interest Rate (% p.a.)
                    </label>

                    <input
                      type="number"
                      step="0.05"
                      value={formData.rate}
                      onChange={(event) =>
                        handleInputChange("rate", event.target.value)
                      }
                      placeholder="8.75"
                      className="h-12 w-full rounded-lg border border-[#293545] bg-[#0b1017] px-3 text-sm text-white outline-none placeholder:text-[#536579] focus:border-[#667eea]"
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-semibold text-[#b7c4d2]">
                      Processing Fee (%)
                    </label>

                    <input
                      type="number"
                      step="0.1"
                      value={formData.processingFee}
                      onChange={(event) =>
                        handleInputChange("processingFee", event.target.value)
                      }
                      placeholder="0.5"
                      className="h-12 w-full rounded-lg border border-[#293545] bg-[#0b1017] px-3 text-sm text-white outline-none placeholder:text-[#536579] focus:border-[#667eea]"
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-semibold text-[#b7c4d2]">
                      Prepayment Charge
                    </label>

                    <input
                      type="text"
                      value={formData.prepaymentCharge}
                      onChange={(event) =>
                        handleInputChange(
                          "prepaymentCharge",
                          event.target.value,
                        )
                      }
                      placeholder="2% after 12 months / Nil"
                      className="h-12 w-full rounded-lg border border-[#293545] bg-[#0b1017] px-3 text-sm text-white outline-none placeholder:text-[#536579] focus:border-[#667eea]"
                    />
                  </div>

                  <div className="md:col-span-2">
                    <label className="mb-2 block text-sm font-semibold text-[#b7c4d2]">
                      Loan Account GL
                    </label>

                    <input
                      type="text"
                      value={formData.glAccount}
                      onChange={(event) =>
                        handleInputChange("glAccount", event.target.value)
                      }
                      placeholder="GL-4005"
                      className="h-12 w-full rounded-lg border border-[#293545] bg-[#0b1017] px-3 text-sm text-white outline-none placeholder:text-[#536579] focus:border-[#667eea]"
                    />
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-[#293545] bg-[#0d121a] p-5">
                <div className="mb-5 border-b border-[#293545] pb-3">
                  <h3 className="text-base font-bold text-[#8ea5ff]">
                    Eligibility Criteria
                  </h3>

                  <p className="mt-1 text-xs text-[#71839a]">
                    Who can apply for this product
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                  <div>
                    <label className="mb-2 block text-sm font-semibold text-[#b7c4d2]">
                      Minimum CIBIL Score
                    </label>

                    <input
                      type="number"
                      value={formData.minCreditScore}
                      onChange={(event) =>
                        handleInputChange("minCreditScore", event.target.value)
                      }
                      placeholder="700"
                      className="h-12 w-full rounded-lg border border-[#293545] bg-[#0b1017] px-3 text-sm text-white outline-none placeholder:text-[#536579] focus:border-[#667eea]"
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-semibold text-[#b7c4d2]">
                      Collateral Required
                    </label>

                    <select
                      value={formData.collateralRequired}
                      onChange={(event) =>
                        handleInputChange(
                          "collateralRequired",
                          event.target.value,
                        )
                      }
                      className="h-12 w-full rounded-lg border border-[#293545] bg-[#0b1017] px-3 text-sm text-white outline-none focus:border-[#667eea]"
                    >
                      <option value="Yes">Yes</option>
                      <option value="No">No</option>
                      <option value="Optional">Optional</option>
                    </select>
                  </div>

                  <div className="md:col-span-2">
                    <label className="mb-2 block text-sm font-semibold text-[#b7c4d2]">
                      Additional Eligibility Criteria
                    </label>

                    <textarea
                      rows={3}
                      value={formData.eligibilityCriteria}
                      onChange={(event) =>
                        handleInputChange(
                          "eligibilityCriteria",
                          event.target.value,
                        )
                      }
                      placeholder="Minimum age 21, salaried/self-employed, minimum income ₹25,000/month..."
                      className="w-full resize-none rounded-lg border border-[#293545] bg-[#0b1017] p-3 text-sm text-white outline-none placeholder:text-[#536579] focus:border-[#667eea]"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* MODAL FOOTER */}

            <div className="flex justify-end gap-3 border-t border-[#293545] px-6 py-5">
              <button
                type="button"
                onClick={handleCloseModal}
                disabled={saving}
                className="rounded-lg border border-[#334155] bg-[#151c27] px-5 py-2.5 font-medium text-[#b7c4d2] transition hover:bg-[#1d2733] hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={handleSaveProduct}
                disabled={saving}
                className="rounded-lg bg-gradient-to-r from-[#667eea] to-[#764ba2] px-6 py-2.5 font-semibold text-white shadow-lg transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {saving
                  ? "Saving..."
                  : editingProduct
                    ? "Update Product"
                    : "Save Product"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
