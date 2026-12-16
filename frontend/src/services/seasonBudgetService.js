
import { request } from "./api";
import { getToken } from "./authService";

function getAuthToken() {
  const token = getToken();

  if (!token) {
    throw new Error("Please log in again.");
  }

  return token;
}

function getBasePath(farmId) {
  if (!farmId) {
    throw new Error("Please select a farm.");
  }

  return `/api/farms/${farmId}/budgets`;
}

// Get all budgets for a farm
export async function getFarmBudgets(farmId) {
  return request(getBasePath(farmId), {
    token: getAuthToken(),
  });
}

// Create a season budget
export async function createFarmBudget(farmId, data) {
  return request(getBasePath(farmId), {
    method: "POST",
    body: data,
    token: getAuthToken(),
  });
}

// Add category-wise allocation
export async function addBudgetAllocation(
  farmId,
  budgetId,
  data
) {
  if (!budgetId) {
    throw new Error("Please select a budget.");
  }

  return request(
    `${getBasePath(farmId)}/${budgetId}/allocations`,
    {
      method: "POST",
      body: data,
      token: getAuthToken(),
    }
  );
}
