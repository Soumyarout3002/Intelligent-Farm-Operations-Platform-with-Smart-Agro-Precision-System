
import { request } from "./api";
import { getToken } from "./authService";

const getBasePath = (farmId) =>
  `/api/farms/${farmId}/inventory/items`;

export async function getInventoryItems(farmId) {
  return request(getBasePath(farmId), {
    token: getToken(),
  });
}

export async function addInventoryItem(farmId, data) {
  return request(getBasePath(farmId), {
    method: "POST",
    body: data,
    token: getToken(),
  });
}

export async function updateInventoryItem(farmId, itemId, data) {
  return request(`${getBasePath(farmId)}/${itemId}`, {
    method: "PUT",
    body: data,
    token: getToken(),
  });
}

export async function deleteInventoryItem(farmId, itemId) {
  return request(`${getBasePath(farmId)}/${itemId}`, {
    method: "DELETE",
    token: getToken(),
  });
}
