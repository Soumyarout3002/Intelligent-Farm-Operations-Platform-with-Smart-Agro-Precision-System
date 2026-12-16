
import { request } from "./api";
import { getToken } from "./authService";

const getBasePath = (farmId) =>
  `/api/farms/${farmId}/equipment`;

export async function getEquipment(farmId) {
  return request(getBasePath(farmId), {
    token: getToken(),
  });
}

export async function addEquipment(farmId, data) {
  return request(getBasePath(farmId), {
    method: "POST",
    body: {
      ...data,
      farmId: Number(farmId),
    },
    token: getToken(),
  });
}

export async function updateEquipment(farmId, equipmentId, data) {
  return request(`${getBasePath(farmId)}/${equipmentId}`, {
    method: "PUT",
    body: {
      ...data,
      farmId: Number(farmId),
    },
    token: getToken(),
  });
}

export async function deleteEquipment(farmId, equipmentId) {
  return request(`${getBasePath(farmId)}/${equipmentId}`, {
    method: "DELETE",
    token: getToken(),
  });
}
