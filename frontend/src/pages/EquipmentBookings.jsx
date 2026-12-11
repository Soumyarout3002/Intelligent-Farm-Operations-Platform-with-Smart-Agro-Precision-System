
import { useEffect, useState } from "react";
import { CalendarDays, Plus, Check, X } from "lucide-react";

import "../styles/equipment.css";
import { useAuth } from "../context/AuthContext";
import { listFarms } from "../services/farmService";
import { getEquipment } from "../services/equipmentService";

import {
  getEquipmentBookings,
  createEquipmentBooking,
  approveEquipmentBooking,
  rejectEquipmentBooking,
} from "../services/equipmentBookingService";

function getToday() {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

export default function EquipmentBookings() {
  const { user } = useAuth();

  const role = user?.role?.toLowerCase().replace(/-/g, "_");
  const isAdmin = role === "admin";
  const isFieldWorker = role === "field_worker";

  const [farms, setFarms] = useState([]);
  const [farmId, setFarmId] = useState("");

  const [equipment, setEquipment] = useState([]);
  const [bookings, setBookings] = useState([]);

  const [selectedEquipment, setSelectedEquipment] = useState("");
  const [bookingDate, setBookingDate] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  // Load accessible farms
  useEffect(() => {
    let active = true;

    async function loadFarms() {
      try {
        setLoading(true);
        setError("");

        const rows = await listFarms();
        const farmRows = Array.isArray(rows) ? rows : [];

        if (!active) return;

        setFarms(farmRows);

        if (farmRows.length > 0) {
          setFarmId(String(farmRows[0].id));
        }
      } catch (err) {
        if (active) {
          setError(err.message || "Could not load farms.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadFarms();

    return () => {
      active = false;
    };
  }, []);

  // Load equipment and bookings for selected farm
  useEffect(() => {
    if (!farmId) {
      setEquipment([]);
      setBookings([]);
      return;
    }

    let active = true;

    async function loadFarmData() {
      try {
        setLoading(true);
        setError("");
        setMessage("");

        const [equipmentRows, bookingRows] = await Promise.all([
          getEquipment(farmId),
          getEquipmentBookings(farmId),
        ]);

        if (!active) return;

        setEquipment(
          Array.isArray(equipmentRows) ? equipmentRows : []
        );

        setBookings(
          Array.isArray(bookingRows) ? bookingRows : []
        );
      } catch (err) {
        if (active) {
          setError(err.message || "Could not load booking details.");
          setEquipment([]);
          setBookings([]);
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadFarmData();

    return () => {
      active = false;
    };
  }, [farmId]);

  async function refreshBookings() {
    const rows = await getEquipmentBookings(farmId);
    setBookings(Array.isArray(rows) ? rows : []);
  }

  // Create booking
  async function handleCreateBooking(e) {
    e.preventDefault();

    if (!farmId || !selectedEquipment || !bookingDate) {
      setError("Please select equipment and booking date.");
      return;
    }

    try {
      setSaving(true);
      setError("");
      setMessage("");

      await createEquipmentBooking(farmId, {
        equipmentId: Number(selectedEquipment),
        bookingDate,
      });

      await refreshBookings();

      setSelectedEquipment("");
      setBookingDate("");

      setMessage("Equipment booking created successfully.");
    } catch (err) {
      setError(err.message || "Could not create booking.");
    } finally {
      setSaving(false);
    }
  }

  // Approve or reject booking
  async function handleReview(bookingId, action) {
    try {
      setError("");
      setMessage("");
      setSaving(true);

      if (action === "approve") {
        await approveEquipmentBooking(farmId, bookingId);
        setMessage("Booking approved successfully.");
      } else {
        await rejectEquipmentBooking(farmId, bookingId);
        setMessage("Booking rejected successfully.");
      }

      await refreshBookings();
    } catch (err) {
      setError(err.message || "Could not update booking.");
    } finally {
      setSaving(false);
    }
  }

  const availableEquipment = equipment.filter(
    (item) => item.status?.toLowerCase() === "available"
  );

  return (
    <div className="equipment-page">
      <div className="equipment-heading">
        <div>
          <h1>Equipment Bookings</h1>
          <p>
            {isFieldWorker
              ? "View booking requests and their approval status for assigned farms."
              : isAdmin
                ? "Review equipment booking requests and manage approvals."
                : "Book farm equipment and track your booking requests."}
          </p>
        </div>

        <CalendarDays size={30} color="#268a52" />
      </div>

      {error && (
        <div className="alert error" role="alert">
          {error}
        </div>
      )}

      {message && (
        <div className="alert success" role="status">
          {message}
        </div>
      )}

      {/* Farm selection */}
      <div className="field">
        <label htmlFor="booking-farm">Select Farm</label>

        <select
          id="booking-farm"
          value={farmId}
          onChange={(e) => {
            setFarmId(e.target.value);
            setSelectedEquipment("");
          }}
        >
          <option value="">Select farm</option>

          {farms.map((farm) => (
            <option key={farm.id} value={farm.id}>
              {farm.name}
            </option>
          ))}
        </select>
      </div>

      {/* Farmer booking form */}
      {!isAdmin && !isFieldWorker && farmId && (
        <form
          className="equipment-booking-form"
          onSubmit={handleCreateBooking}
        >
          <h2>New Equipment Booking</h2>

          <div className="equipment-booking-fields">
            <select
              required
              value={selectedEquipment}
              onChange={(e) => setSelectedEquipment(e.target.value)}
            >
              <option value="">Select Available Equipment</option>

              {availableEquipment.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name} ({item.type})
                </option>
              ))}
            </select>

            <input
              required
              type="date"
              min={getToday()}
              value={bookingDate}
              onChange={(e) => setBookingDate(e.target.value)}
            />

            <button
              className="equipment-add"
              type="submit"
              disabled={saving || loading}
            >
              <Plus size={18} />
              {saving ? "Booking..." : "Book Equipment"}
            </button>
          </div>

          {availableEquipment.length === 0 && !loading && (
            <p>No available equipment found for this farm.</p>
          )}
        </form>
      )}

      {/* Booking records */}
      <div className="equipment-table-wrap">
        <h2>Booking Records</h2>

        {loading ? (
          <div className="card">Loading bookings...</div>
        ) : !farmId ? (
          <div className="card">No farms available.</div>
        ) : bookings.length === 0 ? (
          <div className="card">No booking records found.</div>
        ) : (
          <table className="equipment-table">
            <thead>
              <tr>
                <th>Equipment</th>
                <th>Farmer</th>
                <th>Booking Date</th>
                <th>Status</th>
                {isAdmin && <th>Actions</th>}
              </tr>
            </thead>

            <tbody>
              {bookings.map((booking) => (
                <tr key={booking.id}>
                  <td>
                    {booking.equipment || booking.equipmentName || "—"}
                  </td>

                  <td>
                    {booking.farmer || booking.farmerName || "—"}
                  </td>

                  <td>
                    {booking.date || booking.bookingDate || "—"}
                  </td>

                  <td>
                    <span>{booking.status || "Unknown"}</span>
                  </td>

                  {isAdmin && (
                    <td>
                      {booking.status?.toLowerCase() === "pending" ? (
                        <div className="booking-actions">
                          <button
                            type="button"
                            disabled={saving}
                            onClick={() =>
                              handleReview(booking.id, "approve")
                            }
                          >
                            <Check size={16} />
                            Approve
                          </button>

                          <button
                            type="button"
                            disabled={saving}
                            onClick={() =>
                              handleReview(booking.id, "reject")
                            }
                          >
                            <X size={16} />
                            Reject
                          </button>
                        </div>
                      ) : (
                        <span>Reviewed</span>
                      )}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
