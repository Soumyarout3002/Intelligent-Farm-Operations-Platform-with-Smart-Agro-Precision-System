import { request } from "./api";
import { getToken } from "./authService";

const getBasePath = (farmId) =>
  `/api/farms/${farmId}/equipment/bookings`;

export async function getEquipmentBookings(farmId) {
  return request(getBasePath(farmId), {
    token: getToken(),
  });
}

export async function createEquipmentBooking(farmId, data) {
  return request(getBasePath(farmId), {
    method: "POST",
    body: data,
    token: getToken(),
  });
}

export async function approveEquipmentBooking(farmId, bookingId) {
  return request(
    `${getBasePath(farmId)}/${bookingId}/approve`,
    {
      method: "PATCH",
      token: getToken(),
    }
  );
}

export async function rejectEquipmentBooking(farmId, bookingId) {
  return request(
    `${getBasePath(farmId)}/${bookingId}/reject`,
    {
      method: "PATCH",
      token: getToken(),
    }
  );
}