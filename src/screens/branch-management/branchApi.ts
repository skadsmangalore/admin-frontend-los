import type { Branch, BranchFormData } from "../../types";

import { branchMockData } from "../../data";

/**
 * Get all branches
 */
export async function getBranches(): Promise<Branch[]> {
  await new Promise((resolve) => setTimeout(resolve, 500));

  return [...branchMockData];
}

/**
 * Create a new branch
 */
export async function createBranch(
  branchData: BranchFormData,
): Promise<Branch> {
  await new Promise((resolve) => setTimeout(resolve, 300));

  const newBranch: Branch = {
    id: Date.now(),
    ...branchData,
    status: "Active",
  };

  branchMockData.unshift(newBranch);

  return newBranch;
}

/**
 * Update an existing branch
 */
export async function updateBranch(
  id: number,
  branchData: BranchFormData,
): Promise<Branch> {
  await new Promise((resolve) => setTimeout(resolve, 300));

  const index = branchMockData.findIndex((branch) => branch.id === id);

  if (index === -1) {
    throw new Error("Branch not found");
  }

  const updatedBranch: Branch = {
    ...branchMockData[index],
    ...branchData,
  };

  branchMockData[index] = updatedBranch;

  return updatedBranch;
}

/**
 * Delete a branch
 */
export async function deleteBranch(id: number): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, 300));

  const index = branchMockData.findIndex((branch) => branch.id === id);

  if (index === -1) {
    throw new Error("Branch not found");
  }

  branchMockData.splice(index, 1);
}

/**
 * Deactivate a branch
 */
export async function deactivateBranch(id: number): Promise<Branch> {
  await new Promise((resolve) => setTimeout(resolve, 300));

  const index = branchMockData.findIndex((branch) => branch.id === id);

  if (index === -1) {
    throw new Error("Branch not found");
  }

  branchMockData[index].status = "Inactive";

  return branchMockData[index];
}

/**
 * Activate a branch
 */
export async function activateBranch(id: number): Promise<Branch> {
  await new Promise((resolve) => setTimeout(resolve, 300));

  const index = branchMockData.findIndex((branch) => branch.id === id);

  if (index === -1) {
    throw new Error("Branch not found");
  }

  branchMockData[index].status = "Active";

  return branchMockData[index];
}
