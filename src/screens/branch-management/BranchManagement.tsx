import { useEffect, useMemo, useState } from "react";
import {
  Building2,
  MapPin,
  Search,
  Plus,
  Pencil,
  Trash2,
  X,
  ChevronLeft,
  ChevronRight,
  Printer,
  Eye,
  EyeOff,
  Ban,
  CircleCheck,
  CheckCircle2,
} from "lucide-react";

import {
  getBranches,
  createBranch,
  updateBranch,
  deleteBranch,
  deactivateBranch,
  activateBranch,
} from "./branchApi";
import { PieChart } from "react-minimal-pie-chart";
import { createRoot } from "react-dom/client";
import BranchPrintReport from "./BranchPrintReport";
import BranchSinglePrintReport from "./BranchSinglePrintReport";

import type {
  Branch,
  BranchType,
  BranchStatus,
  BranchFormData,
} from "../../types";

const emptyForm: BranchFormData = {
  type: "Sub Branch",
  branchId: "",
  bankName: "NERALAKATTE CA BANK",
  branchName: "",
  ifscCode: "",
  location: "",
  branchContact: "",
  branchEmail: "",
  managerName: "",
  managerEmail: "",
  managerPassword: "",
  contactNumber: "",
  operatingHours: "10:00 AM - 05:00 PM",
  dateOpened: "",
  fullAddress: "",
  city: "",
  state: "",
  pincode: "",
  country: "India",
};

const indianStates = [
  "Andhra Pradesh",
  "Arunachal Pradesh",
  "Assam",
  "Bihar",
  "Chhattisgarh",
  "Goa",
  "Gujarat",
  "Haryana",
  "Himachal Pradesh",
  "Jharkhand",
  "Karnataka",
  "Kerala",
  "Madhya Pradesh",
  "Maharashtra",
  "Manipur",
  "Meghalaya",
  "Mizoram",
  "Nagaland",
  "Odisha",
  "Punjab",
  "Rajasthan",
  "Sikkim",
  "Tamil Nadu",
  "Telangana",
  "Tripura",
  "Uttar Pradesh",
  "Uttarakhand",
  "West Bengal",
  "Andaman and Nicobar Islands",
  "Chandigarh",
  "Dadra and Nagar Haveli and Daman and Diu",
  "Delhi",
  "Jammu and Kashmir",
  "Ladakh",
  "Lakshadweep",
  "Puducherry",
];

export default function BranchManagement() {
  const [branches, setBranches] = useState<Branch[]>([]);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState("");

  const [typeFilter, setTypeFilter] = useState<"All" | BranchType>("All");

  const [statusFilter, setStatusFilter] = useState<"All" | BranchStatus>("All");

  const [pageSize, setPageSize] = useState(5);

  const [currentPage, setCurrentPage] = useState(1);

  const [showModal, setShowModal] = useState(false);

  const [editingBranch, setEditingBranch] = useState<Branch | null>(null);

  const [viewingBranch, setViewingBranch] = useState<Branch | null>(null);

  const [formData, setFormData] = useState<BranchFormData>(emptyForm);

  const [saving, setSaving] = useState(false);
  const [touched, setTouched] = useState<Record<string, boolean>>({});

  const [deletingId, setDeletingId] = useState<number | null>(null);
  const today = new Date().toISOString().split("T")[0];
  const [showPassword, setShowPassword] = useState(false);
  const [originalManagerEmail, setOriginalManagerEmail] = useState("");

  const totalBranches = branches.length;

  const activeBranches = branches.filter(
    (branch) => branch.status === "Active",
  ).length;
  const headOffice = branches.find((branch) => branch.type === "Head Office");

  const minSubBranchDate = headOffice?.dateOpened
    ? new Date(new Date(headOffice.dateOpened).getTime() + 24 * 60 * 60 * 1000)
        .toISOString()
        .split("T")[0]
    : "";

  const headOfficeCount = branches.filter(
    (b) => b.type === "Head Office",
  ).length;

  const subBranchCount = branches.filter((b) => b.type === "Sub Branch").length;
  const hasHeadOffice = branches.some(
    (branch) => branch.type === "Head Office",
  );
  const [errors, setErrors] = useState({
    branchContact: "",
    branchEmail: "",
    managerName: "",
    managerEmail: "",
    managerPassword: "",
    contactNumber: "",
    ifscCode: "",
    location: "",
    fullAddress: "",
    city: "",
    state: "",
    pincode: "",
  });

  const headOfficePercentage =
    totalBranches > 0 ? Math.round((headOfficeCount / totalBranches) * 100) : 0;

  const subBranchPercentage =
    totalBranches > 0 ? Math.round((subBranchCount / totalBranches) * 100) : 0;

  const passwordRegex = /^(?=.*[A-Z])(?=.*\d)(?=.*[@#$%&*!]).{8,}$/;
  // ============================================================
  // LOAD BRANCHES
  // ============================================================

  useEffect(() => {
    loadBranches();
  }, []);

  async function loadBranches() {
    try {
      setLoading(true);
      setError(null);

      const response = await getBranches();

      setBranches(response);
    } catch (error) {
      console.error("Failed to load branches:", error);

      setError("Failed to load branch details.");
    } finally {
      setLoading(false);
    }
  }

  // ============================================================
  // FILTER
  // ============================================================
  const filteredBranches = useMemo(() => {
    const searchValue = search.toLowerCase().trim();

    return branches
      .filter((branch) => {
        const matchesSearch =
          searchValue === "" ||
          branch.branchId.toLowerCase().includes(searchValue) ||
          branch.bankName.toLowerCase().includes(searchValue) ||
          branch.ifscCode.toLowerCase().includes(searchValue) ||
          branch.location.toLowerCase().includes(searchValue) ||
          branch.managerName.toLowerCase().includes(searchValue) ||
          branch.managerEmail.toLowerCase().includes(searchValue) ||
          branch.contactNumber.includes(searchValue);

        const matchesType = typeFilter === "All" || branch.type === typeFilter;

        const matchesStatus =
          statusFilter === "All" || branch.status === statusFilter;

        return matchesSearch && matchesType && matchesStatus;
      })
      .sort((a, b) => {
        // Always keep Head Office on top
        if (a.type === "Head Office" && b.type !== "Head Office") return -1;
        if (a.type !== "Head Office" && b.type === "Head Office") return 1;

        // Then sort remaining branches by branch number
        const aNum = Number(a.branchId.replace(/\D/g, ""));
        const bNum = Number(b.branchId.replace(/\D/g, ""));

        return aNum - bNum;
      });
  }, [branches, search, typeFilter, statusFilter]);

  // ============================================================
  // PAGINATION
  // ============================================================

  const totalPages = Math.max(1, Math.ceil(filteredBranches.length / pageSize));

  const safeCurrentPage = Math.min(currentPage, totalPages);

  const paginatedBranches = filteredBranches.slice(
    (safeCurrentPage - 1) * pageSize,
    safeCurrentPage * pageSize,
  );

  const startIndex =
    filteredBranches.length === 0 ? 0 : (safeCurrentPage - 1) * pageSize + 1;

  const endIndex = Math.min(
    safeCurrentPage * pageSize,
    filteredBranches.length,
  );

  // ============================================================
  // FORM INPUT
  // ============================================================
  function handleInputChange(field: keyof BranchFormData, value: string) {
    setFormData((previous) => ({
      ...previous,
      [field]: value,
    }));

    if (field === "branchContact" || field === "contactNumber") {
      if (value && !/^[6-9]\d{0,9}$/.test(value)) {
        setErrors((prev) => ({
          ...prev,
          [field]: "Number must start with 6-9",
        }));
      } else {
        setErrors((prev) => ({
          ...prev,
          [field]: "",
        }));
      }
    }
    if (field === "branchEmail" || field === "managerEmail") {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

      if (value && !emailRegex.test(value)) {
        setErrors((prev) => ({
          ...prev,
          [field]: "Please enter a valid email address",
        }));
      } else {
        setErrors((prev) => ({
          ...prev,
          [field]: "",
        }));
      }
    }
    if (field === "ifscCode") {
      const ifscRegex = /^[A-Z]{4}0[A-Z0-9]{6}$/;

      setErrors((prev) => ({
        ...prev,
        ifscCode:
          value && !ifscRegex.test(value)
            ? "IFSC must be 11 characters (e.g. SBIN0001234)"
            : "",
      }));
    }
    if (field === "managerPassword") {
      const hasUpper = /[A-Z]/.test(value);
      const hasNumber = /\d/.test(value);
      const hasSpecial = /[@#$%&*!]/.test(value);
      let message = "";
      if (value.length > 0) {
        if (value.length < 8 || !hasUpper || !hasNumber || !hasSpecial) {
          message = `Password must include 8 characters (${value.length}/8 entered), 1 uppercase letter (A-Z), 1 number (1-9), 1 special character (@#$%&*!)`;
        }
      }
      setErrors((prev) => ({
        ...prev,
        managerPassword: message,
      }));
    }
    if (field === "pincode") {
      setErrors((prev) => ({
        ...prev,
        pincode:
          value && !/^\d{6}$/.test(value) ? "Pincode must be 6 digits" : "",
      }));
    }

    if (field === "city") {
      setErrors((prev) => ({
        ...prev,
        city: value.trim() ? "" : "City is required",
      }));
    }

    if (field === "state") {
      setErrors((prev) => ({
        ...prev,
        state: value ? "" : "State is required",
      }));
    }

    if (field === "fullAddress") {
      setErrors((prev) => ({
        ...prev,
        fullAddress: value.trim() ? "" : "Full Address is required",
      }));
    }
    if (
      (field === "branchEmail" || field === "managerEmail") &&
      formData.branchEmail &&
      formData.managerEmail
    ) {
      if (
        (field === "branchEmail" ? value : formData.branchEmail)
          .toLowerCase()
          .trim() ===
        (field === "managerEmail" ? value : formData.managerEmail)
          .toLowerCase()
          .trim()
      ) {
        setErrors((prev) => ({
          ...prev,
          managerEmail: "Manager Email cannot be same as Branch Email",
        }));
      } else {
        setErrors((prev) => ({
          ...prev,
          managerEmail: "",
        }));
      }
    }
  }

  // ============================================================
  // ADD BRANCH
  // ============================================================

  function handleAddBranch() {
    setEditingBranch(null);

    const branchType = hasHeadOffice ? "Sub Branch" : "Head Office";

    let branchId = "";

    if (branchType === "Head Office") {
      branchId = "HO-0001";
    } else {
      const maxSubBranchNumber = Math.max(
        0,
        ...branches
          .filter((b) => b.type === "Sub Branch")
          .map((b) => Number(b.branchId.replace(/\D/g, ""))),
      );

      branchId = `BRN-${String(maxSubBranchNumber + 1).padStart(4, "0")}`;
    }
    const bankName = headOffice?.bankName || "NERALAKATTE CA BANK";
    const bankPrefix = bankName
      .replace(/[^A-Za-z]/g, "")
      .substring(0, 4)
      .toUpperCase()
      .padEnd(4, "X");

    const nextIfscNumber =
      Math.max(
        0,
        ...branches.map((b) => {
          const match = b.ifscCode.match(/0(\d+)$/);
          return match ? Number(match[1]) : 0;
        }),
      ) + 1;

    const ifscCode = `${bankPrefix}0${String(nextIfscNumber).padStart(6, "0")}`;

    setFormData({
      ...emptyForm,
      type: branchType,
      branchId,
      bankName: headOffice?.bankName || "NERALAKATTE CA BANK",
      ifscCode,
    });

    setShowModal(true);
  }
  // ============================================================
  // VIEW BRANCH
  // ============================================================

  function handleViewBranch(branch: Branch) {
    setViewingBranch(branch);
  }

  // ============================================================
  // EDIT BRANCH
  // ============================================================

  function handleEditBranch(branch: Branch) {
    setEditingBranch(branch);

    setFormData({
      type: branch.type,
      branchId: branch.branchId,
      bankName: branch.bankName,
      branchName: branch.branchName ?? "",
      ifscCode: branch.ifscCode,
      location: branch.location,

      branchContact: branch.branchContact,
      branchEmail: branch.branchEmail,

      managerName: branch.managerName,
      managerEmail: branch.managerEmail,
      contactNumber: branch.contactNumber,
      managerPassword: "",

      operatingHours: branch.operatingHours,
      dateOpened: branch.dateOpened,

      fullAddress: branch.fullAddress,
      city: branch.city,
      state: branch.state,
      pincode: branch.pincode,
      country: "India",
    });

    setShowModal(true);
    setOriginalManagerEmail(branch.managerEmail);
  }

  // ============================================================
  // CLOSE MODAL
  // ============================================================

  function handleCloseModal() {
    if (saving) return;

    setShowModal(false);
    setEditingBranch(null);
    setFormData(emptyForm);

    setErrors({
      branchContact: "",
      branchEmail: "",
      managerName: "",
      managerEmail: "",
      managerPassword: "",
      contactNumber: "",
      ifscCode: "",
      location: "",
      fullAddress: "",
      city: "",
      state: "",
      pincode: "",
    });

    setTouched({});
    // setShowPassword(false);
  }

  function validateRequiredFields() {
    const requiredFields = [
      {
        field: "bankName",
        value: formData.bankName,
        message: "Bank Name is required",
      },
      {
        field: "branchId",
        value: formData.branchId,
        message: "BranchId is required",
      },
      {
        field: "location",
        value: formData.location,
        message: "Location is required",
      },
      {
        field: "fullAddress",
        value: formData.fullAddress,
        message: "Full Address is required",
      },
      {
        field: "city",
        value: formData.city,
        message: "City is required",
      },
      {
        field: "state",
        value: formData.state,
        message: "State is required",
      },
      {
        field: "pincode",
        value: formData.pincode,
        message: "Pincode is required",
      },
      {
        field: "branchContact",
        value: formData.branchContact,
        message: "Branch Contact Number is required",
      },
      {
        field: "branchEmail",
        value: formData.branchEmail,
        message: "Branch Email is required",
      },
      {
        field: "managerName",
        value: formData.managerName,
        message: "Manager Name is required",
      },
      {
        field: "managerEmail",
        value: formData.managerEmail,
        message: "Manager Email is required",
      },
      {
        field: "contactNumber",
        value: formData.contactNumber,
        message: "Manager Contact Number is required",
      },
      {
        field: "operatingHours",
        value: formData.operatingHours,
        message: "Operating Hours is required",
      },
      {
        field: "dateOpened",
        value: formData.dateOpened,
        message: "Date Opened is required",
      },
    ];

    if (formData.type === "Sub Branch") {
      requiredFields.splice(2, 0, {
        field: "branchName",
        value: formData.branchName,
        message: "Branch Name is required",
      });
    }

    if (!editingBranch) {
      requiredFields.push({
        field: "managerPassword",
        value: formData.managerPassword,
        message: "Manager Password is required",
      });
    }

    const missingField = requiredFields.find(
      (item) => !item.value?.toString().trim(),
    );

    if (missingField) {
      alert(missingField.message);

      setErrors((prev) => ({
        ...prev,
        [missingField.field]: missingField.message,
      }));

      const element = document.querySelector(
        `[name="${missingField.field}"]`,
      ) as HTMLElement;

      element?.focus();

      return false;
    }

    return true;
  }
  // ============================================================
  // SAVE / UPDATE
  // ============================================================

  async function handleSaveBranch() {
    if (!validateRequiredFields()) {
      return;
    }
    console.log("FORM DATA:", formData);
    const cleanedFormData = {
      ...formData,
      bankName: formData.bankName.trim(),
      location: formData.location.trim(),
    };
    if (
      formData.type === "Sub Branch" &&
      !branches.some((branch) => branch.type === "Head Office")
    ) {
      alert("Please create a Head Office before creating a Sub Branch.");
      return;
    }

    if (!validateRequiredFields()) {
      return;
    }

    const todayDate = new Date(
      Date.now() - new Date().getTimezoneOffset() * 60000,
    )
      .toISOString()
      .split("T")[0];

    if (formData.dateOpened > todayDate) {
      alert("Future dates are not allowed");
      return;
    }
    const ifscRegex = /^[A-Z]{4}0[A-Z0-9]{6}$/;

    if (!ifscRegex.test(formData.ifscCode)) {
      setErrors((prev) => ({
        ...prev,
        ifscCode: "Please enter a valid IFSC Code",
      }));
      return;
    }
    if (!/^[6-9]\d{9}$/.test(formData.branchContact)) {
      setErrors((prev) => ({
        ...prev,
        branchContact: "Branch contact must be 10 digits and start with 6-9",
      }));
      return;
    }

    if (!/^[6-9]\d{9}$/.test(formData.contactNumber)) {
      setErrors((prev) => ({
        ...prev,
        contactNumber: "Manager contact must be 10 digits and start with 6-9",
      }));
      return;
    }
    if (!formData.branchEmail.trim()) {
      alert("Branch Email is empty");
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailRegex.test(formData.branchEmail)) {
      setErrors((prev) => ({
        ...prev,
        branchEmail: "Please enter a valid email address",
      }));
      return;
    }

    if (!emailRegex.test(formData.managerEmail)) {
      setErrors((prev) => ({
        ...prev,
        managerEmail: "Please enter a valid email address",
      }));
      return;
    }
    if (
      formData.type === "Head Office" &&
      branches.some(
        (branch) =>
          branch.type === "Head Office" && branch.id !== editingBranch?.id,
      )
    ) {
      alert("Only one Head Office is allowed.");
      return;
    }
    if (
      branches.some(
        (b) =>
          b.branchId.toLowerCase() === formData.branchId.toLowerCase() &&
          b.id !== editingBranch?.id,
      )
    ) {
      alert("Branch ID already exists");
      return;
    }

    if (
      branches.some(
        (b) =>
          b.ifscCode.toLowerCase() === formData.ifscCode.toLowerCase() &&
          b.id !== editingBranch?.id,
      )
    ) {
      alert("IFSC Code already exists");
      return;
    }
    if (
      formData.type === "Sub Branch" &&
      branches.some(
        (b) =>
          b.type === "Sub Branch" &&
          b.branchName?.trim().toLowerCase() ===
            formData.branchName.trim().toLowerCase() &&
          b.id !== editingBranch?.id,
      )
    ) {
      alert("Branch Name already exists");
      return;
    }

    if (
      branches.some(
        (b) =>
          b.branchEmail.toLowerCase() === formData.branchEmail.toLowerCase() &&
          b.id !== editingBranch?.id,
      )
    ) {
      alert("Branch Email already exists");
      return;
    }

    if (
      branches.some(
        (b) =>
          b.managerEmail.toLowerCase() ===
            formData.managerEmail.toLowerCase() && b.id !== editingBranch?.id,
      )
    ) {
      alert("Manager Email already exists");
      return;
    }

    if (
      branches.some(
        (b) =>
          b.branchContact === formData.branchContact &&
          b.id !== editingBranch?.id,
      )
    ) {
      alert("Branch Contact Number already exists");
      return;
    }

    if (
      branches.some(
        (b) =>
          b.contactNumber === formData.contactNumber &&
          b.id !== editingBranch?.id,
      )
    ) {
      alert("Manager Contact Number already exists");
      return;
    }
    if (!cleanedFormData.bankName) {
      alert("Bank Name is required");
      return;
    }

    if (!cleanedFormData.location) {
      alert("Location is required");
      return;
    }
    if (!formData.operatingHours.trim()) {
      alert("Operating Hours is required");
      return;
    }
    if (!formData.fullAddress.trim()) {
      setErrors((prev) => ({
        ...prev,
        fullAddress: "Full Address is required",
      }));
      return;
    }

    if (!formData.city.trim()) {
      setErrors((prev) => ({
        ...prev,
        city: "City is required",
      }));
      return;
    }

    if (!formData.state) {
      setErrors((prev) => ({
        ...prev,
        state: "State is required",
      }));
      return;
    }

    if (!/^\d{6}$/.test(formData.pincode)) {
      setErrors((prev) => ({
        ...prev,
        pincode: "Pincode must be 6 digits",
      }));
      return;
    }
    if (!editingBranch) {
      if (!formData.managerPassword.trim()) {
        setErrors((prev) => ({
          ...prev,
          managerPassword: "Manager Password is required",
        }));
        return;
      }

      if (!passwordRegex.test(formData.managerPassword)) {
        setErrors((prev) => ({
          ...prev,
          managerPassword:
            "Password must contain 8 characters, 1 uppercase, 1 number and 1 special character",
        }));
        return;
      }
    }
    if (!editingBranch && !passwordRegex.test(formData.managerPassword)) {
      setErrors((prev) => ({
        ...prev,
        managerPassword: "Please enter a valid password",
      }));
      return;
    }

    if (formData.type === "Sub Branch" && !formData.branchName.trim()) {
      alert("Branch Name is required");
      return;
    }
    if (formData.type === "Sub Branch") {
      const headOffice = branches.find(
        (branch) => branch.type === "Head Office",
      );

      if (headOffice) {
        const headOfficeDate = new Date(headOffice.dateOpened);
        const subBranchDate = new Date(formData.dateOpened);

        if (subBranchDate < headOfficeDate) {
          alert(
            `Sub Branch opening date must be after Head Office opening date (${headOffice.dateOpened})`,
          );
          return;
        }
      }
    }
    if (
      formData.branchEmail.trim().toLowerCase() ===
      formData.managerEmail.trim().toLowerCase()
    ) {
      alert("Branch Email and Manager Email cannot be the same");
      return;
    }

    try {
      setSaving(true);

      // EDIT EXISTING BRANCH
      if (editingBranch) {
        const { managerPassword, ...updateData } = cleanedFormData;

        const updatedBranch = await updateBranch(editingBranch.id, updateData);

        setBranches((prev) =>
          prev.map((b) => (b.id === updatedBranch.id ? updatedBranch : b)),
        );

        const emailChanged = originalManagerEmail !== formData.managerEmail;

        alert(
          emailChanged
            ? "Branch updated successfully. A temporary password has been sent to the new manager email."
            : "Branch updated successfully.",
        );
      }

      // CREATE NEW BRANCH
      else {
        const newBranch = await createBranch(cleanedFormData);

        setBranches((previous) => [newBranch, ...previous]);

        alert("Branch created successfully");
      }

      // CLOSE MODAL
      setShowModal(false);
      setEditingBranch(null);
      setFormData(emptyForm);
    } catch (error) {
      console.error("Failed to save branch:", error);

      alert("Failed to save branch. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  // ============================================================
  // DELETE BRANCH
  // ============================================================

  async function handleDeleteBranch(id: number) {
    const branch = branches.find((item) => item.id === id);

    if (!branch) return;

    const confirmed = window.confirm(
      `Are you sure you want to delete ${branch.branchId}?`,
    );

    if (!confirmed) return;

    try {
      setDeletingId(id);

      await deleteBranch(id);

      setBranches((previous) => previous.filter((item) => item.id !== id));
    } catch (error) {
      console.error("Failed to delete branch:", error);

      alert("Failed to delete branch. Please try again.");
    } finally {
      setDeletingId(null);
    }
    if (branch.type === "Head Office") {
      const hasSubBranches = branches.some((b) => b.type === "Sub Branch");

      if (hasSubBranches) {
        alert("Cannot delete Head Office while Sub Branches exist.");
        return;
      }
    }
  }

  async function handleToggleBranchStatus(branch: Branch) {
    const isActive = branch.status === "Active";

    const confirmed = window.confirm(
      `Are you sure you want to ${
        isActive ? "deactivate" : "activate"
      } ${branch.branchId}?`,
    );

    if (!confirmed) return;

    try {
      setSaving(true);

      const updatedBranch = isActive
        ? await deactivateBranch(branch.id)
        : await activateBranch(branch.id);

      setBranches((previous) =>
        previous.map((item) => (item.id === branch.id ? updatedBranch : item)),
      );
    } catch (error) {
      console.error("Failed to update branch status:", error);

      alert("Failed to update branch status. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  const handlePrintBranch = (branch: Branch) => {
    const printWindow = window.open("", "_blank");

    if (!printWindow) return;

    printWindow.document.write(`
    <html>
      <head>
        <title>Branch Details</title>
      </head>
      <body>
        <div id="print-root"></div>
      </body>
    </html>
  `);

    printWindow.document.close();

    const root = createRoot(printWindow.document.getElementById("print-root")!);

    root.render(<BranchSinglePrintReport branch={branch} />);

    setTimeout(() => {
      printWindow.print();
      printWindow.close();
    }, 500);
  };
  // ============================================================
  // PRINT ALL BRANCHS
  // ============================================================
  const handlePrintAll = () => {
    const printWindow = window.open("", "_blank");

    if (!printWindow) {
      alert("Please allow pop-ups for this website.");
      return;
    }

    printWindow.document.write(`
    <!DOCTYPE html>
    <html>
      <head>
        <title>All Branches - Report</title>
      </head>

      <body>
        <div id="print-root"></div>
      </body>
    </html>
  `);

    printWindow.document.close();

    // Copy styles from the main application
    document
      .querySelectorAll('link[rel="stylesheet"], style')
      .forEach((style) => {
        printWindow.document.head.appendChild(style.cloneNode(true));
      });

    const rootElement = printWindow.document.getElementById("print-root");

    if (!rootElement) return;

    const root = createRoot(rootElement);

    root.render(<BranchPrintReport branches={branches} />);

    setTimeout(() => {
      printWindow.focus();
      printWindow.print();
    }, 500);
  };

  return (
    <div className="min-h-full border border-[#161b22] bg-[#161b22] p-4 text-white md:p-6">
      {/* ======================================================
          PAGE HEADER
      ======================================================= */}

      <div className="mb-6 rounded-2xl border border-[#1d2733] bg-[#10141c] p-6 shadow-lg">
        <div className="flex items-center gap-3">
          <div className=" flex items-center">
            <Building2 size={28} className="text-indigo-500" />
          </div>

          <h1 className="text-lg font-semibold text-slate-200">
            Branch Network Management{" "}
            <span className="text-sm font-semibold">
              - {activeBranches} active branches{" "}
            </span>
          </h1>
        </div>
      </div>

      {/* Branch Cards */}

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 mb-5">
        <div className="rounded-2xl border border-[#1d2733] bg-[#10141c] p-3 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-lg hover:shadow-indigo-500/20">
          <div className="mb-2 flex items-center">
            <Building2 size={28} className="text-indigo-500" />
          </div>

          <h3 className="text-center text-lg font-semibold text-slate-300">
            Total Branches
          </h3>

          <div className="mt-6 text-center text-4xl text-white font-bold">
            {totalBranches}
          </div>

          <p className="mt-4 text-center text-sm text-slate-400">
            {branches.filter((b) => b.type === "Head Office").length} Head
            Office, {branches.filter((b) => b.type === "Sub Branch").length} Sub
            Branches
          </p>
        </div>

        <div className="rounded-2xl border border-[#1d2733] bg-[#10141c] p-3 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-lg hover:shadow-indigo-500/20">
          <div className="mb-2 flex items-center">
            <CheckCircle2 size={28} className="text-green-500" />
          </div>

          <h3 className="text-center text-lg font-semibold text-slate-300">
            Active Branches
          </h3>

          <div className="mt-6 text-center text-4xl text-white font-bold text-slate-800">
            {activeBranches}
          </div>

          <p className="mt-4 text-center text-sm text-slate-400">
            {Math.round((activeBranches / Math.max(totalBranches, 1)) * 100)}%
            Operational
          </p>
        </div>
      </div>
      <div className="rounded-2xl border border-[#1d2733] bg-[#10141c] p-3 mb-5">
        <h3 className="mb-3 pb-3 text-xl font-semibold border-b border-slate-600 text-slate-200">
          Branch Types Distribution
        </h3>

        <div className="relative flex items-center justify-center h-[200px]">
          {/* Left Label */}
          <div className="absolute left-50 text-base text-[#10b981] font-medium">
            Sub Branches: {subBranchPercentage}%
          </div>

          {/* Chart */}
          <div className="w-[150px]">
            {totalBranches > 0 ? (
              <PieChart
                data={[
                  {
                    title: "Head Office",
                    value: headOfficeCount,
                    color: "#6366f1",
                  },
                  {
                    title: "Sub Branches",
                    value: subBranchCount,
                    color: "#10b981",
                  },
                ]}
                lineWidth={100}
              />
            ) : (
              <div className="text-slate-400 text-sm">
                No branch data available
              </div>
            )}
          </div>

          {/* Right Label */}
          <div className="absolute top-25 right-55 text-base text-[#6366f1] font-medium">
            Head Office: {headOfficePercentage}%
          </div>
        </div>
      </div>

      {/* Branch Management Information */}
      <div className="rounded-2xl border border-[#1d2733] bg-[#10141c] p-5">
        <div className="mb-6 rounded-2xl border border-[#1d2733] bg-[#161b22] p-6 shadow-lg">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-center gap-3">
              <div className=" flex items-center">
                <Building2 size={28} className="text-indigo-500" />
              </div>

              <h1 className="text-xl font-bold text-white">
                Branch Management
              </h1>
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={handleAddBranch}
                className="flex items-center gap-2 rounded-lg bg-gradient-to-r from-[#667eea] to-[#764ba2] px-2 py-1.5 font-semibold text-white shadow-lg transition hover:opacity-90"
              >
                <Plus size={19} />
                Add New Branch
              </button>

              <button
                type="button"
                onClick={handlePrintAll}
                className="flex items-center gap-2 rounded-lg bg-[#a7e8c9] px-2 py-1.5 font-medium text-[#245c47] transition hover:bg-[#91dfba]"
              >
                <Printer size={16} />
                Print All Branches
              </button>
            </div>
          </div>
        </div>

        {/* 
          SEARCH + FILTERS
      */}

        <div className="mb-6 rounded-2xl border border-[#1d2733] bg-[#161b22] p-3 shadow-lg">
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
                placeholder="Search by ID, name, IFSC, manager, location..."
                className="h-10 w-full rounded-xl border border-[#293545] bg-[#0b1017] pl-12 pr-4 text-sm text-white outline-none transition placeholder:text-[#536579] focus:border-[#667eea] focus:ring-1 focus:ring-[#667eea]"
              />
            </div>

            <select
              value={typeFilter}
              onChange={(event) => {
                setTypeFilter(event.target.value as "All" | BranchType);

                setCurrentPage(1);
              }}
              className="h-10 rounded-xl border border-[#293545] bg-[#0b1017] px-4 text-sm text-white outline-none focus:border-[#667eea]"
            >
              <option value="All">All Types</option>

              <option value="Head Office">Head Office</option>

              <option value="Sub Branch">Sub Branch</option>
            </select>

            <select
              value={statusFilter}
              onChange={(event) => {
                setStatusFilter(event.target.value as "All" | BranchStatus);

                setCurrentPage(1);
              }}
              className="h-10 rounded-xl border border-[#293545] bg-[#0b1017] px-4 text-sm text-white outline-none focus:border-[#667eea]"
            >
              <option value="All">All Status</option>

              <option value="Active">Active</option>

              <option value="Inactive">Inactive</option>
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

        <div className="overflow-hidden rounded-2xl border border-[#1d2733] bg-[##161b22] shadow-lg">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1350px] border-collapse">
              <thead>
                <tr className="border-b border-[#293545] bg-[#151c27] text-left">
                  <th className="px-4 py-3 text-[10px] font-bold uppercase tracking-wider text-[#9cafc3]">
                    Type
                  </th>

                  <th className="px-4 py-3 text-[10px] font-bold uppercase tracking-wider text-[#9cafc3]">
                    Branch ID
                  </th>

                  <th className="px-4 py-3 text-[10px] font-bold uppercase tracking-wider text-[#9cafc3]">
                    Bank Name
                  </th>
                  <th className="px-4 py-3 text-[10px] font-bold uppercase tracking-wider text-[#9cafc3]">
                    Branch Name
                  </th>

                  <th className="px-4 py-3 text-[10px] font-bold uppercase tracking-wider text-[#9cafc3]">
                    IFSC Code
                  </th>

                  <th className="px-4 py-3 text-[10px] font-bold uppercase tracking-wider text-[#9cafc3]">
                    Location
                  </th>

                  <th className="px-4 py-3 text-[10px] font-bold uppercase tracking-wider text-[#9cafc3]">
                    Manager Name
                  </th>

                  <th className="px-4 py-3 text-[10px] font-bold uppercase tracking-wider text-[#9cafc3]">
                    Contact Number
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
                      colSpan={9}
                      className="px-4 py-10 text-center text-xs text-[#71839a]"
                    >
                      Loading branches...
                    </td>
                  </tr>
                ) : error ? (
                  /* ERROR */

                  <tr>
                    <td
                      colSpan={9}
                      className="px-4 py-10 text-center text-xs text-red-400"
                    >
                      {error}
                    </td>
                  </tr>
                ) : paginatedBranches.length === 0 ? (
                  /* EMPTY */

                  <tr>
                    <td
                      colSpan={9}
                      className="px-4 py-8 text-center text-xs text-[#71839a]"
                    >
                      No branches found.
                    </td>
                  </tr>
                ) : (
                  paginatedBranches.map((branch) => (
                    <tr
                      key={branch.id}
                      className="border-b border-[#1d2733] transition hover:bg-[#151c27]"
                    >
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex items-center rounded-md border px-2 py-1 text-[10px] font-semibold ${
                            branch.type === "Head Office"
                              ? "border-yellow-700/40 bg-yellow-500/10 text-yellow-400"
                              : branch.type === "Sub Branch"
                                ? "border-blue-700/40 bg-blue-500/10 text-blue-400"
                                : "border-[#334155] bg-[#1b2531] text-[#a9b7c7]"
                          }`}
                        >
                          {branch.type === "Head Office" && "♛ "}

                          {branch.type}
                        </span>
                      </td>

                      <td className="px-4 py-3">
                        <span className="text-xs font-bold text-white">
                          {branch.branchId}
                        </span>
                      </td>

                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1.5">
                          <Building2
                            size={14}
                            className="shrink-0 text-[#6d8cff]"
                          />

                          <span className="text-xs font-semibold text-[#d9e2ec]">
                            {branch.bankName}
                          </span>
                        </div>
                      </td>

                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1.5">
                          <Building2
                            size={14}
                            className="shrink-0 text-[#6d8cff]"
                          />

                          <span className="text-xs font-semibold text-[#d9e2ec]">
                            {branch.type === "Head Office"
                              ? branch.bankName
                              : branch.branchName}
                          </span>
                        </div>
                      </td>

                      <td className="px-4 py-3">
                        <span className="rounded-md border border-[#34416a] bg-[#171d35] px-2 py-1 font-mono text-[10px] text-[#8ea5ff]">
                          {branch.ifscCode}
                        </span>
                      </td>

                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1.5 text-xs text-[#b7c4d2]">
                          <MapPin size={14} className="text-[#71839a]" />

                          {branch.location}
                        </div>
                      </td>

                      <td className="px-4 py-3">
                        <div>
                          <p className="text-xs font-semibold text-[#d9e2ec]">
                            {branch.managerName}
                          </p>

                          <p className="mt-0.5 text-[10px] text-[#71839a]">
                            {branch.managerEmail}
                          </p>
                        </div>
                      </td>

                      <td className="px-4 py-3 text-xs text-[#b7c4d2]">
                        {branch.contactNumber}
                      </td>

                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex items-center rounded-md border px-2 py-1 text-[10px] font-semibold ${
                            branch.status === "Active"
                              ? "border-green-700/40 bg-green-500/10 text-green-400"
                              : "border-red-700/40 bg-red-500/10 text-red-400"
                          }`}
                        >
                          <span
                            className={`mr-1.5 h-1.5 w-1.5 rounded-full ${
                              branch.status === "Active"
                                ? "bg-green-400"
                                : "bg-red-400"
                            }`}
                          />

                          {branch.status}
                        </span>
                      </td>

                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleViewBranch(branch)}
                            title="View Full Details"
                            className="rounded-md border border-blue-800/40 bg-blue-500/10 p-1.5 text-blue-400 transition hover:bg-blue-500/20"
                          >
                            <Eye size={14} />
                          </button>

                          {branch.type !== "Head Office" && (
                            <button
                              type="button"
                              onClick={() => handleDeleteBranch(branch.id)}
                              disabled={deletingId === branch.id}
                              title="Delete branch"
                              className="rounded-md border border-red-800/40 bg-red-500/10 p-1.5 text-red-400 transition hover:bg-red-500/20 disabled:cursor-not-allowed disabled:opacity-40"
                            >
                              <Trash2 size={14} />
                            </button>
                          )}
                          {branch.type !== "Head Office" && (
                            <button
                              type="button"
                              onClick={() => handleToggleBranchStatus(branch)}
                              title={
                                branch.status === "Active"
                                  ? "Deactivate branch"
                                  : "Activate branch"
                              }
                              className={
                                branch.status === "Active"
                                  ? "rounded-md border border-orange-800/40 bg-orange-500/10 p-1.5 text-orange-400 transition hover:bg-orange-500/20"
                                  : "rounded-md border border-green-800/40 bg-green-500/10 p-1.5 text-green-400 transition hover:bg-green-500/20"
                              }
                            >
                              {branch.status === "Active" ? (
                                <Ban size={15} />
                              ) : (
                                <CircleCheck size={15} />
                              )}
                            </button>
                          )}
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
              to{" "}
              <span className="font-semibold text-[#b7c4d2]">{endIndex}</span>{" "}
              of{" "}
              <span className="font-semibold text-[#b7c4d2]">
                {filteredBranches.length}
              </span>{" "}
              branches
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
      </div>

      {/* ======================================================
    VIEW BRANCH MODAL
======================================================= */}

      {viewingBranch && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <div className="max-h-[90vh] w-full max-w-5xl overflow-y-auto rounded-2xl border border-[#293545] bg-[#10141c] shadow-2xl">
            {/* ==================================================
          HEADER
      =================================================== */}

            <div className="flex items-center justify-between border-b border-[#293545] bg-gradient-to-r from-[#667eea] to-[#764ba2] px-5 py-2.5">
              <div className="flex items-center gap-3">
                <div className="rounded-lg bg-white/10 p-2">
                  <Building2 size={22} className="text-white" />
                </div>

                <div>
                  <h2 className="text-xl font-bold text-white">
                    Branch Details: {viewingBranch.bankName}
                  </h2>

                  <p className="mt-1 text-sm text-white/70">
                    Complete branch information
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setViewingBranch(null)}
                className="rounded-full bg-white p-2 text-[#1f2937] transition hover:bg-gray-200"
              >
                <X size={20} />
              </button>
            </div>

            {/* ==================================================
          CONTENT
      =================================================== */}

            <div className="space-y-6 p-6">
              {/* ==================================================
            BRANCH SUMMARY
        =================================================== */}

              <div className="rounded-2xl border border-[#293545] bg-[#151c27] p-6">
                <div className="flex flex-col gap-6 md:flex-row md:items-center">
                  {/* ICON */}

                  <div className="flex h-22 w-22 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#667eea] to-[#764ba2] shadow-lg">
                    <Building2 size={42} className="text-white" />
                  </div>

                  {/* BASIC INFO */}

                  <div className="flex-1">
                    <h3 className="text-2xl font-bold text-white">
                      {viewingBranch.bankName}
                    </h3>

                    <div className="mt-3">
                      <span className="inline-flex rounded-lg border border-blue-700/40 bg-blue-500/10 px-4 py-2 font-mono text-sm font-bold text-blue-400">
                        {viewingBranch.branchId}
                      </span>
                    </div>

                    {/* STATUS + TYPE */}

                    <div className="mt-4 flex flex-wrap gap-3">
                      <span
                        className={`inline-flex items-center rounded-full border px-4 py-2 text-sm font-bold ${
                          viewingBranch.status === "Active"
                            ? "border-green-700/40 bg-green-500/10 text-green-400"
                            : "border-red-700/40 bg-red-500/10 text-red-400"
                        }`}
                      >
                        <span
                          className={`mr-2 h-2 w-2 rounded-full ${
                            viewingBranch.status === "Active"
                              ? "bg-green-400"
                              : "bg-red-400"
                          }`}
                        />

                        {viewingBranch.status}
                      </span>

                      <span className="inline-flex items-center rounded-full border border-purple-700/40 bg-purple-500/10 px-4 py-2 text-sm font-bold text-purple-400">
                        {viewingBranch.type === "Head Office" ? "♛ " : ""}

                        {viewingBranch.type.toUpperCase()}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* ==================================================
            BRANCH PROFILE + MANAGER DETAILS
        =================================================== */}

              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                <div className="overflow-hidden rounded-2xl border border-[#293545] bg-[#0d121a]">
                  <div className="flex items-center gap-3 border-b border-[#293545] bg-[#151c27] px-5 py-4">
                    <Building2 size={22} className="text-[#667eea]" />

                    <h3 className="text-lg font-bold text-white">
                      Branch Profile
                    </h3>
                  </div>

                  <div className="divide-y divide-[#293545]">
                    {/* BRANCH TYPE */}

                    <div className="flex items-center justify-between gap-4 px-5 py-4">
                      <span className="text-sm text-[#71839a]">
                        Branch Type:
                      </span>

                      <span className="text-sm font-bold text-white">
                        {viewingBranch.type.toUpperCase()}
                      </span>
                    </div>
                    {viewingBranch.type === "Sub Branch" && (
                      <div className="flex items-center justify-between gap-4 px-5 py-4">
                        <span className="text-sm text-[#71839a]">
                          Branch Name:
                        </span>

                        <span className="text-sm font-bold text-white">
                          {viewingBranch.branchName}
                        </span>
                      </div>
                    )}

                    <div className="flex items-center justify-between gap-4 px-5 py-4">
                      <span className="text-sm text-[#71839a]">Branch ID:</span>

                      <span className="rounded-md bg-blue-500/10 px-3 py-1.5 font-mono text-sm font-bold text-blue-400">
                        {viewingBranch.branchId}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-4 px-5 py-4">
                      <span className="text-sm text-[#71839a]">IFSC Code:</span>

                      <span className="rounded-md bg-[#171d35] px-3 py-1.5 font-mono text-sm font-bold text-[#8ea5ff]">
                        {viewingBranch.ifscCode}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-4 px-5 py-4">
                      <span className="text-sm text-[#71839a]">Location:</span>

                      <span className="flex items-center gap-1.5 text-sm font-bold text-white">
                        <MapPin size={15} className="text-[#71839a]" />

                        {viewingBranch.location}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-4 px-5 py-4">
                      <span className="text-sm text-[#71839a]">
                        Date Opened:
                      </span>

                      <span className="text-sm font-bold text-white">
                        {viewingBranch.dateOpened}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-4 px-5 py-4">
                      <span className="text-sm text-[#71839a]">
                        Operating Hours:
                      </span>

                      <span className="text-sm font-bold text-white">
                        {viewingBranch.operatingHours}
                      </span>
                    </div>
                  </div>
                </div>

                {/* ==================================================
              MANAGER DETAILS
          =================================================== */}

                <div className="overflow-hidden rounded-2xl border border-[#293545] bg-[#0d121a]">
                  <div className="flex items-center gap-3 border-b border-[#293545] bg-[#151c27] px-5 py-4">
                    <div className="text-xl">👤</div>

                    <h3 className="text-lg font-bold text-white">
                      Manager Details
                    </h3>
                  </div>

                  <div className="divide-y divide-[#293545]">
                    <div className="flex items-center justify-between gap-4 px-5 py-5">
                      <span className="text-sm text-[#71839a]">
                        Manager Name:
                      </span>

                      <span className="text-sm font-bold text-white">
                        {viewingBranch.managerName}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-4 px-5 py-5">
                      <span className="text-sm text-[#71839a]">
                        Manager Email:
                      </span>

                      <span className="max-w-[60%] break-all text-right text-sm font-bold text-white">
                        {viewingBranch.managerEmail}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-4 px-5 py-5">
                      <span className="text-sm text-[#71839a]">
                        Manager Phone:
                      </span>

                      <span className="text-sm font-bold text-white">
                        {viewingBranch.contactNumber}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* ==================================================
            BRANCH CONTACT DETAILS
        =================================================== */}
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                <div className="overflow-hidden rounded-2xl border border-[#293545] bg-[#0d121a]">
                  <div className="flex items-center gap-3 border-b border-[#293545] bg-[#151c27] px-5 py-4">
                    <div className="text-xl">📞</div>

                    <h3 className="text-lg font-bold text-white">
                      Branch Contact Details
                    </h3>
                  </div>

                  <div className="grid grid-cols-1 divide-y divide-[#293545]">
                    {/* BRANCH CONTACT */}

                    <div className="flex items-center justify-between gap-4 px-5 py-5">
                      <span className="text-sm text-[#71839a]">
                        Branch Contact:
                      </span>

                      <span className="text-sm font-bold text-white">
                        {viewingBranch.branchContact}
                      </span>
                    </div>

                    {/* BRANCH EMAIL */}

                    <div className="flex items-center justify-between gap-4 px-5 py-5">
                      <span className="text-sm text-[#71839a]">
                        Branch Email:
                      </span>

                      <span className="max-w-[60%] break-all text-right text-sm font-bold text-white">
                        {viewingBranch.branchEmail}
                      </span>
                    </div>
                  </div>
                </div>
                <div className="overflow-hidden rounded-2xl border border-[#293545] bg-[#0d121a]">
                  <div className="flex items-center gap-3 border-b border-[#293545] bg-[#151c27] px-5 py-4">
                    <div className="text-xl">
                      <MapPin />
                    </div>

                    <h3 className="text-lg font-bold text-white">Address</h3>
                  </div>

                  <div className="divide-y divide-[#293545]">
                    <div className="flex items-center justify-between gap-4 px-5 py-5">
                      <span className="text-sm text-[#71839a]">Address:</span>

                      <span className="text-sm font-bold text-white">
                        {viewingBranch.location}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-4 px-5 py-5">
                      <span className="text-sm text-[#71839a]">City:</span>

                      <span className="max-w-[60%] break-all text-right text-sm font-bold text-white">
                        {viewingBranch.city}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-4 px-5 py-5">
                      <span className="text-sm text-[#71839a]">State:</span>

                      <span className="text-sm font-bold text-white">
                        {viewingBranch.state}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-4 px-5 py-5">
                      <span className="text-sm text-[#71839a]">Pincode:</span>

                      <span className="text-sm font-bold text-white">
                        {viewingBranch.pincode}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-4 px-5 py-5">
                      <span className="text-sm text-[#71839a]">Country:</span>

                      <span className="text-sm font-bold text-white">
                        {viewingBranch.country}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex justify-center gap-3 border-t border-[#293545] bg-[#0d121a] px-6 py-5">
              <button
                type="button"
                onClick={() => handlePrintBranch(viewingBranch)}
                className="flex items-center gap-2 rounded-lg bg-green-600 px-5 py-2.5 font-semibold text-white hover:bg-green-700"
              >
                <Printer size={17} />
                Print Branch
              </button>

              <button
                type="button"
                onClick={() => {
                  handleEditBranch(viewingBranch);
                  setViewingBranch(null);
                }}
                className="flex items-center gap-2 rounded-lg bg-gradient-to-r from-[#667eea] to-[#764ba2] px-5 py-2.5 font-semibold text-white shadow-lg transition hover:opacity-90"
              >
                <Pencil size={17} />
                Edit Branch
              </button>

              <button
                type="button"
                onClick={() => setViewingBranch(null)}
                className="flex items-center gap-2 rounded-lg border border-[#334155] bg-[#151c27] px-5 py-2.5 font-semibold text-[#b7c4d2] transition hover:bg-[#1d2733] hover:text-white"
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
                  {editingBranch ? "Edit Branch" : "Add New Branch"}
                </h2>

                <p className="mt-1 text-sm text-[#71839a]">
                  Enter branch details
                </p>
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

                  <p className="mt-1 text-xs text-[#71839a]">
                    Enter the basic branch details
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                  {!(editingBranch && editingBranch.type === "Head Office") && (
                    <div>
                      <label className="mb-2 block text-sm font-semibold text-[#b7c4d2]">
                        Branch Type
                      </label>

                      <select
                        value={formData.type}
                        onChange={(e) =>
                          handleInputChange("type", e.target.value)
                        }
                        className="h-12 w-full rounded-lg border border-[#293545] bg-[#0b1017] px-3 text-sm text-white outline-none focus:border-[#667eea]"
                      >
                        {!hasHeadOffice && (
                          <option value="Head Office">Head Office</option>
                        )}
                        <option value="Sub Branch">Sub Branch</option>
                      </select>
                    </div>
                  )}

                  <div>
                    <label className="mb-2 block text-sm font-semibold text-[#b7c4d2]">
                      Branch ID
                    </label>

                    <input
                      name="branchId"
                      value={formData.branchId}
                      onChange={(event) =>
                        handleInputChange("branchId", event.target.value)
                      }
                      placeholder="BRN-0001"
                      className="h-12 w-full rounded-lg border border-[#293545] bg-[#0b1017] px-3 text-sm text-white outline-none placeholder:text-[#536579] focus:border-[#667eea]"
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-semibold text-[#b7c4d2]">
                      Bank Name
                    </label>

                    <input
                      name="bankName"
                      value={formData.bankName}
                      onChange={(event) =>
                        handleInputChange("bankName", event.target.value)
                      }
                      onBlur={() =>
                        setTouched((prev) => ({
                          ...prev,
                          bankName: true,
                        }))
                      }
                      readOnly={!!headOffice}
                      className={`h-12 w-full rounded-lg border px-3 text-sm text-white
    ${
      headOffice
        ? "border-[#293545] bg-[#1a2330] cursor-not-allowed"
        : "border-[#293545] bg-[#0b1017]"
    }`}
                      placeholder="Bank Name"
                    />
                    {touched.bankName && !formData.bankName.trim() && (
                      <p className="mt-1 text-xs text-red-400">
                        Bank Name is required
                      </p>
                    )}
                  </div>
                  {formData.type === "Sub Branch" && (
                    <div>
                      <label className="mb-2 block text-sm font-semibold text-[#b7c4d2]">
                        Branch Name
                      </label>

                      <input
                        name="branchName"
                        value={formData.branchName}
                        onChange={(event) =>
                          handleInputChange("branchName", event.target.value)
                        }
                        placeholder="Enter Branch Name"
                        className="h-12 w-full rounded-lg border border-[#293545] bg-[#0b1017] px-3 text-sm text-white outline-none placeholder:text-[#536579] focus:border-[#667eea]"
                      />

                      {touched.branchName && !formData.branchName.trim() && (
                        <p className="mt-1 text-xs text-red-400">
                          Branch Name is required
                        </p>
                      )}
                    </div>
                  )}

                  <div>
                    <label className="mb-2 block text-sm font-semibold text-[#b7c4d2]">
                      IFSC Code
                    </label>

                    <input
                      name="ifscCode"
                      value={formData.ifscCode}
                      onChange={(event) =>
                        handleInputChange(
                          "ifscCode",
                          event.target.value.toUpperCase(),
                        )
                      }
                      placeholder="BANK0000001"
                      className="h-12 w-full rounded-lg border border-[#293545] bg-[#0b1017] px-3 font-mono text-sm uppercase text-white outline-none placeholder:text-[#536579] focus:border-[#667eea]"
                    />
                    {errors.ifscCode && (
                      <p className="mt-1 text-xs text-red-400">
                        {errors.ifscCode}
                      </p>
                    )}
                  </div>

                  <div className="">
                    <label className="mb-2 block text-sm font-semibold text-[#b7c4d2]">
                      Location
                    </label>

                    <input
                      name="location"
                      value={formData.location}
                      onChange={(event) =>
                        handleInputChange("location", event.target.value)
                      }
                      onBlur={() =>
                        setTouched((prev) => ({
                          ...prev,
                          location: true,
                        }))
                      }
                      placeholder="Enter Location"
                      className="h-12 w-full rounded-lg border border-[#293545] bg-[#0b1017] px-3 text-sm text-white outline-none placeholder:text-[#536579] focus:border-[#667eea]"
                    />
                    {touched.location && !formData.location.trim() && (
                      <p className="mt-1 text-xs text-red-400">
                        Location is required
                      </p>
                    )}
                  </div>
                </div>
              </div>

              <div className="md:col-span-2 rounded-xl border border-[#293545] bg-[#0d121a] p-5">
                <h3 className="mb-4 border-b border-[#293545] pb-2 text-base font-bold text-[#8ea5ff]">
                  Address Details
                </h3>

                <div className="grid grid-cols-1 gap-5">
                  {/* Full Address */}

                  <div>
                    <label className="mb-2 block text-sm font-semibold text-[#b7c4d2]">
                      Full Address
                    </label>

                    <textarea
                      rows={3}
                      name="fullAddress"
                      value={formData.fullAddress}
                      onChange={(e) =>
                        handleInputChange("fullAddress", e.target.value)
                      }
                      placeholder="Enter complete address"
                      className="w-full rounded-lg border border-[#293545] bg-[#0b1017] p-3 text-sm text-white outline-none"
                    />

                    {errors.fullAddress && (
                      <p className="mt-1 text-xs text-red-400">
                        {errors.fullAddress}
                      </p>
                    )}
                  </div>

                  {/* City + State */}

                  <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                    <div>
                      <label className="mb-2 block text-sm font-semibold text-[#b7c4d2]">
                        City
                      </label>

                      <input
                        value={formData.city}
                        name="city"
                        onChange={(e) =>
                          handleInputChange("city", e.target.value)
                        }
                        placeholder="City"
                        className="h-12 w-full rounded-lg border border-[#293545] bg-[#0b1017] px-3 text-white outline-none"
                      />

                      {errors.city && (
                        <p className="mt-1 text-xs text-red-400">
                          {errors.city}
                        </p>
                      )}
                    </div>

                    <div>
                      <label className="mb-2 block text-sm font-semibold text-[#b7c4d2]">
                        State
                      </label>

                      <select
                        value={formData.state}
                        name="state"
                        onChange={(e) =>
                          handleInputChange("state", e.target.value)
                        }
                        className="h-12 w-full rounded-lg border border-[#293545] bg-[#0b1017] px-3 text-white outline-none"
                      >
                        <option value="">Select State</option>
                        {indianStates.map((state) => (
                          <option key={state} value={state}>
                            {state}
                          </option>
                        ))}
                      </select>

                      {errors.state && (
                        <p className="mt-1 text-xs text-red-400">
                          {errors.state}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Pincode + Country */}

                  <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                    <div>
                      <label className="mb-2 block text-sm font-semibold text-[#b7c4d2]">
                        Pincode
                      </label>

                      <input
                        maxLength={6}
                        name="pincode"
                        value={formData.pincode}
                        onChange={(e) =>
                          handleInputChange(
                            "pincode",
                            e.target.value.replace(/\D/g, ""),
                          )
                        }
                        placeholder="500001"
                        className="h-12 w-full rounded-lg border border-[#293545] bg-[#0b1017] px-3 text-white outline-none"
                      />

                      {errors.pincode && (
                        <p className="mt-1 text-xs text-red-400">
                          {errors.pincode}
                        </p>
                      )}
                    </div>

                    <div>
                      <label className="mb-2 block text-sm font-semibold text-[#b7c4d2]">
                        Country
                      </label>

                      <input
                        value={formData.country}
                        readOnly
                        className="h-12 w-full rounded-lg border border-[#293545] bg-[#1a2330] px-3 text-white"
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-[#293545] bg-[#0d121a] p-5">
                <div className="mb-5 border-b border-[#293545] pb-3">
                  <h3 className="text-base font-bold text-[#8ea5ff]">
                    Contact Information
                  </h3>

                  <p className="mt-1 text-xs text-[#71839a]">
                    Enter branch contact details
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                  <div>
                    <label className="mb-2 block text-sm font-semibold text-[#b7c4d2]">
                      Branch Contact Number
                    </label>

                    <input
                      type="tel"
                      name="branchContact"
                      value={formData.branchContact}
                      onChange={(event) =>
                        handleInputChange(
                          "branchContact",
                          event.target.value.replace(/\D/g, ""),
                        )
                      }
                      onBlur={() => {
                        if (!formData.branchContact.trim()) {
                          setErrors((prev) => ({
                            ...prev,
                            branchContact: "Branch Contact Number is required",
                          }));
                        } else if (
                          !/^[6-9]\d{9}$/.test(formData.branchContact)
                        ) {
                          setErrors((prev) => ({
                            ...prev,
                            branchContact:
                              "Branch Contact Number must be 10 digits and start with 6-9",
                          }));
                        } else {
                          setErrors((prev) => ({
                            ...prev,
                            branchContact: "",
                          }));
                        }
                      }}
                      placeholder="9089097123"
                      maxLength={10}
                      className="h-12 w-full rounded-lg border border-[#293545] bg-[#0b1017] px-3 text-sm text-white outline-none placeholder:text-[#536579] focus:border-[#667eea]"
                    />
                    {errors.branchContact && (
                      <p className="mt-1 text-xs text-red-400">
                        {errors.branchContact}
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-semibold text-[#b7c4d2]">
                      Branch Email
                    </label>

                    <input
                      type="email"
                      name="branchEmail"
                      value={formData.branchEmail}
                      onChange={(event) =>
                        handleInputChange("branchEmail", event.target.value)
                      }
                      onBlur={() => {
                        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

                        if (!formData.branchEmail.trim()) {
                          setErrors((prev) => ({
                            ...prev,
                            branchEmail: "Branch Email is required",
                          }));
                        } else if (!emailRegex.test(formData.branchEmail)) {
                          setErrors((prev) => ({
                            ...prev,
                            branchEmail: "Please enter a valid Branch Email",
                          }));
                        } else {
                          setErrors((prev) => ({
                            ...prev,
                            branchEmail: "",
                          }));
                        }
                      }}
                      placeholder="branch@gmail.com"
                      className="h-12 w-full rounded-lg border border-[#293545] bg-[#0b1017] px-3 text-sm text-white outline-none placeholder:text-[#536579] focus:border-[#667eea]"
                    />
                    {errors.branchEmail && (
                      <p className="mt-1 text-xs text-red-400">
                        {errors.branchEmail}
                      </p>
                    )}
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-[#293545] bg-[#0d121a] p-5">
                <div className="mb-5 border-b border-[#293545] pb-3">
                  <h3 className="text-base font-bold text-[#8ea5ff]">
                    Additional Details
                  </h3>

                  <p className="mt-1 text-xs text-[#71839a]">
                    Enter additional branch information
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                  <div>
                    <label className="mb-2 block text-sm font-semibold text-[#b7c4d2]">
                      Operating Hours
                    </label>

                    <input
                      type="text"
                      name="operatingHours"
                      value={formData.operatingHours}
                      onChange={(event) =>
                        handleInputChange("operatingHours", event.target.value)
                      }
                      placeholder="10:00 AM - 05:00 PM"
                      className="h-12 w-full rounded-lg border border-[#293545] bg-[#0b1017] px-3 text-sm text-white outline-none placeholder:text-[#536579] focus:border-[#667eea]"
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-semibold text-[#b7c4d2]">
                      Date Opened
                    </label>

                    <input
                      type="date"
                      name="dateOpened"
                      value={formData.dateOpened}
                      min={
                        formData.type === "Sub Branch" ? minSubBranchDate : ""
                      }
                      max={today}
                      onChange={(e) => {
                        const value = e.target.value;
                        const today = new Date().toISOString().split("T")[0];

                        if (value > today) {
                          alert("Future dates are not allowed");
                          return;
                        }

                        handleInputChange("dateOpened", value);
                      }}
                      className="h-12 w-full rounded-lg border border-[#293545] bg-[#0b1017] px-3 text-sm text-white outline-none focus:border-[#667eea]"
                    />
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-[#293545] bg-[#0d121a] p-5">
                <div className="mb-5 border-b border-[#293545] pb-3">
                  <h3 className="text-base font-bold text-[#8ea5ff]">
                    Manager for this Branch
                  </h3>

                  <p className="mt-1 text-xs text-[#71839a]">
                    Enter the branch manager details
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                  <div>
                    <label className="mb-2 block text-sm font-semibold text-[#b7c4d2]">
                      Manager Name
                    </label>

                    <input
                      name="managerName"
                      value={formData.managerName}
                      onChange={(event) =>
                        handleInputChange("managerName", event.target.value)
                      }
                      onBlur={() => {
                        if (!formData.managerName.trim()) {
                          setErrors((prev) => ({
                            ...prev,
                            managerName: "Manager Name is required",
                          }));
                        } else {
                          setErrors((prev) => ({
                            ...prev,
                            managerName: "",
                          }));
                        }
                      }}
                      placeholder="Manager Name"
                      className="h-12 w-full rounded-lg border border-[#293545] bg-[#0b1017] px-3 text-sm text-white outline-none placeholder:text-[#536579] focus:border-[#667eea]"
                    />
                    {errors.managerName && (
                      <p className="mt-1 text-xs text-red-400">
                        {errors.managerName}
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-semibold text-[#b7c4d2]">
                      Manager Email
                    </label>

                    <input
                      type="email"
                      name="managerEmail"
                      value={formData.managerEmail}
                      onChange={(event) =>
                        handleInputChange("managerEmail", event.target.value)
                      }
                      onBlur={() => {
                        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

                        if (!formData.managerEmail.trim()) {
                          setErrors((prev) => ({
                            ...prev,
                            managerEmail: "Manager Email is required",
                          }));
                        } else if (!emailRegex.test(formData.managerEmail)) {
                          setErrors((prev) => ({
                            ...prev,
                            managerEmail: "Please enter a valid Manager Email",
                          }));
                        } else {
                          setErrors((prev) => ({
                            ...prev,
                            managerEmail: "",
                          }));
                        }
                      }}
                      placeholder="manager@gmail.com"
                      className="h-12 w-full rounded-lg border border-[#293545] bg-[#0b1017] px-3 text-sm text-white outline-none placeholder:text-[#536579] focus:border-[#667eea]"
                    />
                    {errors.managerEmail && (
                      <p className="mt-1 text-xs text-red-400">
                        {errors.managerEmail}
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-semibold text-[#b7c4d2]">
                      Manager Contact Number
                    </label>

                    <input
                      type="tel"
                      name="contactNumber"
                      value={formData.contactNumber}
                      onChange={(event) =>
                        handleInputChange(
                          "contactNumber",
                          event.target.value.replace(/\D/g, ""),
                        )
                      }
                      onBlur={() => {
                        if (!formData.contactNumber.trim()) {
                          setErrors((prev) => ({
                            ...prev,
                            contactNumber: "Manager Contact Number is required",
                          }));
                        } else if (
                          !/^[6-9]\d{9}$/.test(formData.contactNumber)
                        ) {
                          setErrors((prev) => ({
                            ...prev,
                            contactNumber:
                              "Manager Contact Number must be 10 digits and start with 6-9",
                          }));
                        } else {
                          setErrors((prev) => ({
                            ...prev,
                            contactNumber: "",
                          }));
                        }
                      }}
                      placeholder="9089097123"
                      maxLength={10}
                      className="h-12 w-full rounded-lg border border-[#293545] bg-[#0b1017] px-3 text-sm text-white outline-none placeholder:text-[#536579] focus:border-[#667eea]"
                    />
                    {errors.contactNumber && (
                      <p className="mt-1 text-xs text-red-400">
                        {errors.contactNumber}
                      </p>
                    )}
                  </div>
                  <div>
                    <label className="mb-2 block text-sm font-semibold text-[#b7c4d2]">
                      Manager Password
                    </label>

                    <div className="relative">
                      <input
                        type={
                          editingBranch
                            ? "password"
                            : showPassword
                              ? "text"
                              : "password"
                        }
                        name="managerPassword"
                        value={
                          editingBranch
                            ? "********"
                            : (formData.managerPassword ?? "")
                        }
                        disabled={!!editingBranch}
                        onChange={(e) =>
                          !editingBranch &&
                          handleInputChange("managerPassword", e.target.value)
                        }
                        onBlur={() => {
                          if (editingBranch) return;

                          if (!(formData.managerPassword ?? "").trim()) {
                            setErrors((prev) => ({
                              ...prev,
                              managerPassword: "Manager Password is required",
                            }));
                          } else if (
                            !passwordRegex.test(formData.managerPassword ?? "")
                          ) {
                            setErrors((prev) => ({
                              ...prev,
                              managerPassword:
                                "Password must contain 8 characters, 1 uppercase, 1 number and 1 special character",
                            }));
                          } else {
                            setErrors((prev) => ({
                              ...prev,
                              managerPassword: "",
                            }));
                          }
                        }}
                        placeholder={
                          editingBranch ? "********" : "Enter Password"
                        }
                        className={`h-12 w-full rounded-lg border bg-[#0b1017] px-3 pr-10 text-sm text-white outline-none
                          ${
                            editingBranch
                              ? "cursor-not-allowed border-[#293545] opacity-70"
                              : errors.managerPassword
                                ? "border-red-500"
                                : "border-[#293545] focus:border-[#667eea]"
                          }`}
                      />

                      <button
                        type="button"
                        disabled={!!editingBranch}
                        onClick={() => setShowPassword(!showPassword)}
                        className={`absolute right-3 top-1/2 -translate-y-1/2 ${
                          editingBranch
                            ? "cursor-not-allowed text-[#536579]"
                            : "text-[#71839a] hover:text-white"
                        }`}
                      >
                        {showPassword ? (
                          <EyeOff size={18} />
                        ) : (
                          <Eye size={18} />
                        )}
                      </button>
                    </div>

                    {editingBranch && (
                      <p className="mt-1 text-xs text-[#71839a]">
                        If manager email changes, a new temporary password will
                        be sent to that email.
                      </p>
                    )}

                    {!editingBranch && errors.managerPassword && (
                      <p className="mt-1 text-xs text-red-400">
                        {errors.managerPassword}
                      </p>
                    )}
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
                onClick={handleSaveBranch}
                disabled={saving}
                className="rounded-lg bg-gradient-to-r from-[#667eea] to-[#764ba2] px-6 py-2.5 font-semibold text-white shadow-lg transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {saving
                  ? "Saving..."
                  : editingBranch
                    ? "Update Branch"
                    : "Save Branch"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
