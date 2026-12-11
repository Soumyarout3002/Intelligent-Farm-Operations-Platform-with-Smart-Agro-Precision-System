
import { request } from './api';
import { getToken } from './authService';

// Get authentication token
function token() {
  const value = getToken();

  if (!value) {
    throw new Error('Please log in to manage irrigation.');
  }

  return value;
}

// Base API URL for a farm
const base = (farmId) => {
  if (!farmId) {
    throw new Error('Please select a farm.');
  }

  return `/api/farms/${farmId}/irrigation`;
};

// Get all irrigation schedules
export const listSchedules = (farmId) =>
  request(`${base(farmId)}/schedules`, {
    token: token(),
  });

// Create a new irrigation schedule
export const createSchedule = (farmId, body) =>
  request(`${base(farmId)}/schedules`, {
    method: 'POST',
    body,
    token: token(),
  });

// Update an existing irrigation schedule
export const updateSchedule = (farmId, scheduleId, body) =>
  request(`${base(farmId)}/schedules/${scheduleId}`, {
    method: 'PUT',
    body,
    token: token(),
  });

// Delete an irrigation schedule
export const deleteSchedule = (farmId, scheduleId) =>
  request(`${base(farmId)}/schedules/${scheduleId}`, {
    method: 'DELETE',
    token: token(),
  });

// Record irrigation as COMPLETED or SKIPPED
export const recordIrrigation = (farmId, scheduleId, body) =>
  request(`${base(farmId)}/schedules/${scheduleId}/record`, {
    method: 'POST',
    body,
    token: token(),
  });

// Get weather-based irrigation suggestions
export const listSuggestions = (farmId) =>
  request(`${base(farmId)}/suggestions`, {
    token: token(),
  });
