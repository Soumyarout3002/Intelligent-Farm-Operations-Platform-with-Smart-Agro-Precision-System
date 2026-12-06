
import { request } from "./api";
import { getToken } from "./authService";

function getAuthToken() {
  const token = getToken();

  if (!token) {
    throw new Error("Please log in again.");
  }

  return token;
}

export async function getFarmPlots(farmId) {
  if (!farmId) {
    throw new Error("Please select a farm.");
  }

  return request(`/api/farms/${farmId}/plots`, {
    token: getAuthToken(),
  });
}
