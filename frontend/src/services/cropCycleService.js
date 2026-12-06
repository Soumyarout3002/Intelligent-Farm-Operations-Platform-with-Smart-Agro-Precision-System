
import { request } from "./api";
import { getToken } from "./authService";

function getAuthToken() {
  const token = getToken();

  if (!token) {
    throw new Error("Please log in again.");
  }

  return token;
}

export async function getPlotCropCycles(farmId, plotId) {
  if (!farmId || !plotId) {
    throw new Error("Farm and plot selection are required.");
  }

  return request(
    `/api/farms/${farmId}/plots/${plotId}/crop-cycles`,
    {
      token: getAuthToken(),
    }
  );
}
