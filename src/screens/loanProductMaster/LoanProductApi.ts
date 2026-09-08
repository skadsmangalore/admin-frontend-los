import type { LoanProduct, LoanProductFormData } from "../../types";


// MOCK DATA 
let mockProducts: LoanProduct[] = [
  {
    id: "PROD-001",
    code: "PROD-0001",
    category: "Retail",
    name: "Premium Home Loan",
    type: "Home",
    minAmount: 1000000,
    maxAmount: 50000000,
    minTenure: 12,
    maxTenure: 360,
    rateType: "Floating",
    rate: 8.5,
    processingFee: 0.5,
    glAccount: "GL-4001",
    status: "Pending",
  },
  {
    id: "PROD-002",
    code: "PROD-0002",
    category: "Retail",
    name: "Express Auto Loan",
    type: "Auto",
    minAmount: 100000,
    maxAmount: 5000000,
    minTenure: 6,
    maxTenure: 84,
    rateType: "Fixed",
    rate: 10.5,
    processingFee: 1.0,
    glAccount: "GL-4002",
    status: "Approved",
  },
  {
    id: "PROD-003",
    code: "PROD-0003",
    category: "Retail",
    name: "Personal Flexi",
    type: "Personal",
    minAmount: 50000,
    maxAmount: 2000000,
    minTenure: 6,
    maxTenure: 60,
    rateType: "Fixed",
    rate: 14.0,
    processingFee: 2.0,
    glAccount: "GL-4003",
    status: "Approved",
  },
  {
    id: "PROD-004",
    code: "PROD-0004",
    category: "MSME",
    name: "SME Growth Loan",
    type: "Business",
    minAmount: 500000,
    maxAmount: 100000000,
    minTenure: 12,
    maxTenure: 120,
    rateType: "Floating",
    rate: 11.5,
    processingFee: 1.5,
    glAccount: "GL-4004",
    status: "Pending",
  },
];

let nextNumber = mockProducts.length + 1;

function delay<T>(value: T, ms = 400): Promise<T> {
  return new Promise((resolve) => setTimeout(() => resolve(value), ms));
}

function mapFormToProduct(id: string, data: LoanProductFormData): LoanProduct {
  return {
    id,
    code: data.code,
    category: data.category,
    name: data.name,
    type: data.type,
    minAmount: Number(data.minAmount),
    maxAmount: Number(data.maxAmount),
    minTenure: Number(data.minTenure),
    maxTenure: Number(data.maxTenure),
    rateType: data.rateType,
    rate: Number(data.rate),
    processingFee: Number(data.processingFee),
    prepaymentCharge: data.prepaymentCharge,
    minCreditScore: data.minCreditScore,
    collateralRequired: data.collateralRequired,
    eligibilityCriteria: data.eligibilityCriteria,
    glAccount: data.glAccount,
    description: data.description,
    status: data.status,
  };
}

// ============================================================
// GET ALL LOAN PRODUCTS
// ============================================================

export async function getLoanProducts(): Promise<LoanProduct[]> {
  return delay([...mockProducts]);
}

// ============================================================
// CREATE LOAN PRODUCT
// ============================================================

export async function createLoanProduct(
  data: LoanProductFormData,
): Promise<LoanProduct> {
  const id = `PROD-${String(nextNumber).padStart(3, "0")}`;

  const newProduct = mapFormToProduct(id, data);

  nextNumber += 1;
  mockProducts = [newProduct, ...mockProducts];

  return delay(newProduct);
}

// ============================================================
// UPDATE LOAN PRODUCT
// ============================================================

export async function updateLoanProduct(
  id: string,
  data: LoanProductFormData,
): Promise<LoanProduct> {
  const updatedProduct = mapFormToProduct(id, data);

  mockProducts = mockProducts.map((product) =>
    product.id === id ? updatedProduct : product,
  );

  return delay(updatedProduct);
}