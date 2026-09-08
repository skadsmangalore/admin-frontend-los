import { apiRequest } from "../customer/api/apiClient";
import type { Branch, BranchFormData } from "../../types";

interface BranchPageResponse {
  items: Branch[];
  page: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
}

const BRANCHES_PATH = "/api/branches";

/** Fetches all branches from the database-backed Branch Management API. */
export async function getBranches(): Promise<Branch[]> {
  const response = await apiRequest<BranchPageResponse>(BRANCHES_PATH, {
    query: { page: 1, pageSize: 100 },
  });
  return response.items;
}

/** Creates a branch in the database. The backend assigns its id and status. */
export function createBranch(data: BranchFormData): Promise<Branch> {
  return apiRequest<Branch>(BRANCHES_PATH, {
    method: "POST",
    body: data,
  });
}

/** Updates an existing database branch. */
export function updateBranch(
  id: number,
  data: Partial<BranchFormData>,
): Promise<Branch> {
  return apiRequest<Branch>(`${BRANCHES_PATH}/${id}`, {
    method: "PATCH",
    body: data,
  });
}

/** Permanently removes a database branch. */
export async function deleteBranch(id: number): Promise<void> {
  await apiRequest<null>(`${BRANCHES_PATH}/${id}`, { method: "DELETE" });
}

export function deactivateBranch(id: number): Promise<Branch> {
  return apiRequest<Branch>(`${BRANCHES_PATH}/${id}/deactivate`, {
    method: "POST",
  });
}

export function activateBranch(id: number): Promise<Branch> {
  return apiRequest<Branch>(`${BRANCHES_PATH}/${id}/activate`, {
    method: "POST",
  });
}
