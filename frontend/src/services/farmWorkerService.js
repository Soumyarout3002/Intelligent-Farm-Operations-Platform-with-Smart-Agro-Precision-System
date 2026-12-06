
import { request } from "./api";
import { getToken } from "./authService";

const getBasePath = (farmId) =>
  `/api/farms/${farmId}/workers`;

function getAuthToken() {
  const token = getToken();

  if (!token) {
    throw new Error("Please log in again.");
  }

  return token;
}

// Get workers already assigned to a farm
export async function getFarmWorkers(farmId) {
  return request(getBasePath(farmId), {
    token: getAuthToken(),
  });
}

// Get available active Field Workers
export async function getAvailableFarmWorkers(farmId) {
  return request(`${getBasePath(farmId)}/available-workers`, {
    token: getAuthToken(),
  });
}

// Assign a worker to a farm
export async function assignFarmWorker(farmId, data) {
  return request(getBasePath(farmId), {
    method: "POST",
    body: data,
    token: getAuthToken(),
  });
}

// Update worker assignment
export async function updateFarmWorker(
  farmId,
  assignmentId,
  data
) {
  return request(`${getBasePath(farmId)}/${assignmentId}`, {
    method: "PUT",
    body: data,
    token: getAuthToken(),
  });
}

// Remove worker assignment
export async function removeFarmWorker(
  farmId,
  assignmentId
) {
  return request(`${getBasePath(farmId)}/${assignmentId}`, {
    method: "DELETE",
    token: getAuthToken(),
  });
}
