
import { request } from "./api";
import { getToken } from "./authService";

const getBasePath = (farmId) =>
  `/api/farms/${farmId}/tasks`;

function getAuthToken() {
  const token = getToken();

  if (!token) {
    throw new Error("Please log in again.");
  }

  return token;
}

export async function getFarmTasks(farmId) {
  return request(getBasePath(farmId), {
    token: getAuthToken(),
  });
}

export async function createFarmTask(farmId, data) {
  return request(getBasePath(farmId), {
    method: "POST",
    body: data,
    token: getAuthToken(),
  });
}

export async function updateFarmTaskStatus(
  farmId,
  taskId,
  status
) {
  return request(
    `${getBasePath(farmId)}/${taskId}/status?status=${encodeURIComponent(status)}`,
    {
      method: "PATCH",
      token: getAuthToken(),
    }
  );
}
