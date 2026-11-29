import React, { useState, useEffect, useMemo } from "react";
import axios from "axios";
import { getAdminHeaders } from "../adminSession";
import { apiUrl } from "../api";

const EMPTY_FORM = {
  name: "",
  location: "",
  difficulty: "Moderate",
  baseGuideFee: "",
  image: "",
  description: "",
  distance: "",
  participants: "0",
  guideName: "",
  guideContact: "",
  lat: "",
  lng: "",
  elevation: "",
  warningsText: "",
  instructionsText: ""
};

export default function AdminPanel({ onExitAdmin }) {
  const [treks, setTreks] = useState([]);
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);
  const [status, setStatus] = useState("");
  const [imageSource, setImageSource] = useState("url");
  const [bookings, setBookings] = useState([]);
  const [bookingsError, setBookingsError] = useState("");
  const [selectedBookingIds, setSelectedBookingIds] = useState(() => new Set());
  const [batchDates, setBatchDates] = useState({ finalStartDate: "", finalEndDate: "" });
  const [batchStatus, setBatchStatus] = useState("");
  const [activeTab, setActiveTab] = useState(() => {
    return sessionStorage.getItem("adminActiveTab") || "treks";
  });
  const [filterTrekId, setFilterTrekId] = useState("");
  const [createdBatches, setCreatedBatches] = useState([]);
  const [batchesError, setBatchesError] = useState("");

  useEffect(() => {
    sessionStorage.setItem("adminActiveTab", activeTab);
  }, [activeTab]);

  const bookingsByTrek = useMemo(() => {
    const grouped = {};
    const filteredBookings = filterTrekId 
      ? bookings.filter((b) => String(b?.trekId?._id || b?.trekId || "") === filterTrekId)
      : bookings;

    filteredBookings.forEach((b) => {
      const trekName = b?.trekId?.name || "Deleted/Unknown Trek";
      if (!grouped[trekName]) grouped[trekName] = [];
      grouped[trekName].push(b);
    });
    return grouped;
  }, [bookings, filterTrekId]);


  const fetchTreks = () => {
    axios.get(apiUrl("/api/lobbies/treks"))
      .then(res => setTreks(res.data));
  };

  const fetchBatches = () => {
    axios
      .get(apiUrl("/api/admin/batches"), { headers: getAdminHeaders() })
      .then((res) => {
        setBatchesError("");
        setCreatedBatches(res.data || []);
      })
      .catch((err) => {
        setCreatedBatches([]);
        setBatchesError("Unable to load batches.");
      });
  };

  const fetchBookings = () => {
    axios
      .get(apiUrl("/api/admin/bookings"), { headers: getAdminHeaders() })
      .then((res) => {
        setBookingsError("");
        setBookings(res.data || []);
      })
      .catch((err) => {
        setBookings([]);
        if (err?.response?.status === 401) {
          setBookingsError("Admin session invalid. Log in again with the admin code.");
        } else {
          const detail = err?.response?.data?.error || err?.message || "";
          setBookingsError(
            detail
              ? `Unable to load bookings: ${detail}`
              : "Unable to load bookings. Is the backend running?"
          );
        }
      });
  };

  const removeBooking = async (id) => {
    if (!window.confirm("Are you sure you want to permanently remove this user's booking?")) return;
    try {
      await axios.delete(apiUrl(`/api/admin/bookings/${id}`), { headers: getAdminHeaders() });
      setBatchStatus("Booking removed successfully.");
      fetchBookings();
    } catch (err) {
      setBatchStatus(err?.response?.data?.error || "Unable to remove booking.");
    }
  };

  useEffect(() => {
    fetchTreks();
    fetchBookings();
    fetchBatches();
  }, []);

  const toList = (value) =>
    value
      .split("\n")
      .map((entry) => entry.trim())
      .filter(Boolean);

  const buildPayload = () => {
    const coordinate = {
      lat: Number(form.lat),
      lng: Number(form.lng)
    };
    if (form.elevation.trim() !== "") {
      coordinate.elevation = Number(form.elevation);
    }

    return {
      name: form.name.trim(),
      location: form.location.trim(),
      difficulty: form.difficulty,
      baseGuideFee: Number(form.baseGuideFee),
      image: form.image.trim(),
      description: form.description.trim(),
      distance: Number(form.distance),
      participants: Number(form.participants),
      guideName: form.guideName.trim(),
      guideContact: form.guideContact.trim(),
      warnings: toList(form.warningsText),
      instructions: toList(form.instructionsText),
      coordinates: [coordinate]
    };
  };

  const resetForm = () => {
    setForm(EMPTY_FORM);
    setEditingId(null);
    setImageSource("url");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setStatus("");
    try {
      const payload = buildPayload();

      const headers = getAdminHeaders();

      if (editingId) {
        await axios.put(apiUrl(`/api/admin/trek/${editingId}`), payload, { headers });
        setStatus("Trek updated successfully.");
      } else {
        await axios.post(apiUrl("/api/admin/trek"), payload, { headers });
        setStatus("Trek created successfully.");
      }

      resetForm();
      fetchTreks();
    } catch (err) {
      if (err?.response?.status === 401) {
        setStatus("Admin session invalid. Log in again with the admin code.");
      } else {
        setStatus("Unable to save trek. Please check all fields.");
      }
    }
  };

  const startEdit = (trek) => {
    const primaryCoordinate = trek.coordinates?.[0] || {};
    setEditingId(trek._id);
    setForm({
      name: trek.name || "",
      location: trek.location || "",
      difficulty: trek.difficulty || "Moderate",
      baseGuideFee: trek.baseGuideFee?.toString() || "",
      image: trek.image || "",
      description: trek.description || "",
      distance: trek.distance?.toString() || "",
      participants: trek.participants?.toString() || "0",
      guideName: trek.guideName || "",
      guideContact: trek.guideContact || "",
      lat: primaryCoordinate.lat?.toString() || "",
      lng: primaryCoordinate.lng?.toString() || "",
      elevation: primaryCoordinate.elevation?.toString() || "",
      warningsText: (trek.warnings || []).join("\n"),
      instructionsText: (trek.instructions || []).join("\n")
    });
    setImageSource((trek.image || "").startsWith("data:image/") ? "device" : "url");
  };

  const handleImageFileChange = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setStatus("Please choose a valid image file.");
      return;
    }

    const maxSizeInBytes = 2 * 1024 * 1024;
    if (file.size > maxSizeInBytes) {
      setStatus("Image must be smaller than 2MB.");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      setForm((prev) => ({ ...prev, image: reader.result }));
      setStatus("Image imported from device.");
    };
    reader.readAsDataURL(file);
    event.target.value = "";
  };

  const deleteTrek = (id) => {
    axios.delete(apiUrl(`/api/admin/trek/${id}`), { headers: getAdminHeaders() })
      .then(() => {
        if (editingId === id) {
          resetForm();
        }
        setStatus("Trek deleted successfully.");
        fetchTreks();
        fetchBookings();
      })
      .catch((err) => {
        if (err?.response?.status === 401) {
          setStatus("Admin session invalid. Log in again with the admin code.");
        }
      });
  };

  const toggleBooking = (id) => {
    setSelectedBookingIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const clearSelection = () => {
    setSelectedBookingIds(new Set());
  };

  const selectedBookings = useMemo(() => {
    if (!selectedBookingIds.size) return [];
    const map = new Set(selectedBookingIds);
    return bookings.filter((b) => map.has(b._id));
  }, [bookings, selectedBookingIds]);

  const selectedTotalParticipants = useMemo(() => {
    return selectedBookings.reduce((sum, b) => sum + Number(b?.totalParticipants || 0), 0);
  }, [selectedBookings]);

  const selectedTrekIds = useMemo(() => {
    return [
      ...new Set(
        selectedBookings
          .map((b) => String(b?.trekId?._id || b?.trekId || ""))
          .filter(Boolean)
      )
    ];
  }, [selectedBookings]);

  const selectionHasMultipleTreks = selectedTrekIds.length > 1;
  const selectedTrekId = selectedTrekIds.length === 1 ? selectedTrekIds[0] : null;

  const selectedTrekName = useMemo(() => {
    if (selectedTrekIds.length === 0) return "None";
    if (selectedTrekIds.length > 1) return "Multiple Treks (Invalid)";
    const b = selectedBookings.find(bk => String(bk?.trekId?._id || bk?.trekId || "") === selectedTrekIds[0]);
    return b?.trekId?.name || "Unknown";
  }, [selectedTrekIds, selectedBookings]);

  const createBatch = async () => {
    setBatchStatus("");

    if (!selectedBookings.length) {
      setBatchStatus("Select bookings to create a batch.");
      return;
    }
    if (!selectedTrekId || selectionHasMultipleTreks) {
      setBatchStatus("Please select bookings for only one trek.");
      return;
    }

    if (selectedTotalParticipants < 10) {
      setBatchStatus("Batch cannot be created. Total participants are less than 10.");
      return;
    }
    if (selectedTotalParticipants > 15) {
      setBatchStatus("Batch cannot be created. Total participants exceed 15.");
      return;
    }

    if (!batchDates.finalStartDate || !batchDates.finalEndDate) {
      setBatchStatus("Please select final start and end date.");
      return;
    }

    // Validate dates exactly as today or later
    const today = new Date().toISOString().split("T")[0];
    if (batchDates.finalStartDate < today || batchDates.finalEndDate < today) {
      setBatchStatus("Batch dates cannot be in the past.");
      return;
    }

    try {
      setBatchStatus("Creating batch...");
      const res = await axios.post(
        apiUrl("/api/admin/batches"),
        {
          trekId: selectedTrekId,
          selectedBookings: selectedBookings.map((b) => b._id),
          finalStartDate: batchDates.finalStartDate,
          finalEndDate: batchDates.finalEndDate
        },
        { headers: getAdminHeaders() }
      );
      
      const newBatchId = res?.data?.batch?._id;
      if (newBatchId) {
        setBatchStatus("Batch created successfully! Sending emails...");
        try {
          const emailRes = await axios.post(
            apiUrl(`/api/admin/batches/${encodeURIComponent(newBatchId)}/send-emails`),
            {},
            { headers: getAdminHeaders() }
          );
          const sent = emailRes?.data?.sent ?? 0;
          setBatchStatus(`Batch created successfully! Confirmation emails sent to ${sent} users.`);
        } catch (emailErr) {
          setBatchStatus("Batch created successfully, but there was an error sending the emails.");
        }
      } else {
        setBatchStatus(res?.data?.message || "Batch created successfully.");
      }
      
      clearSelection();
      fetchBookings();
      fetchBatches();
    } catch (err) {
      setBatchStatus(err?.response?.data?.error || "Unable to create batch.");
    }
  };

  return (
    <div className="ui-layer">
      <div className="content-container">
        <div className="admin-header admin-header-row">
          <div>
            <h1>WanderShield Admin</h1>
            <p>Create, update, and manage trek information shown on trek details page.</p>
          </div>
          {typeof onExitAdmin === "function" && (
            <button
              type="button"
              className="admin-btn secondary admin-exit-btn"
              onClick={onExitAdmin}
            >
              Exit admin mode
            </button>
          )}
        </div>

        <div className="admin-tabs" style={{ display: 'flex', gap: '1rem', marginBottom: '2rem', justifyContent: 'center' }}>
          <button 
            type="button"
            className={`admin-btn ${activeTab === 'treks' ? '' : 'secondary'}`} 
            onClick={() => setActiveTab('treks')}
          >
            Manage Treks
          </button>
          <button 
            type="button"
            className={`admin-btn ${activeTab === 'bookings' ? '' : 'secondary'}`} 
            onClick={() => setActiveTab('bookings')}
          >
            Manage Bookings
          </button>
        </div>

        {activeTab === "treks" && (
        <div className="admin-grid">
          <div className="admin-card">
            <h2>{editingId ? "Update Trek" : "Create Trek"}</h2>
            <form className="admin-form" onSubmit={handleSubmit}>
              <input
                placeholder="Trek Name"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                required
              />
              <input
                placeholder="Location"
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
                required
              />
              <select
                value={form.difficulty}
                onChange={(e) => setForm({ ...form, difficulty: e.target.value })}
              >
                <option value="Easy">Easy</option>
                <option value="Moderate">Moderate</option>
                <option value="Hard">Hard</option>
              </select>
              <input
                type="number"
                min="0"
                placeholder="Base Guide Fee"
                value={form.baseGuideFee}
                onChange={(e) => setForm({ ...form, baseGuideFee: e.target.value })}
                required
              />
              <input
                type="number"
                min="0"
                step="0.1"
                placeholder="Distance (km)"
                value={form.distance}
                onChange={(e) => setForm({ ...form, distance: e.target.value })}
                required
              />
              <input
                type="number"
                min="0"
                placeholder="Participants"
                value={form.participants}
                onChange={(e) => setForm({ ...form, participants: e.target.value })}
              />
              <div className="admin-image-mode">
                <button
                  type="button"
                  className={`image-mode-btn ${imageSource === "url" ? "active" : ""}`}
                  onClick={() => {
                    setImageSource("url");
                    if (form.image.startsWith("data:image/")) {
                      setForm(prev => ({ ...prev, image: "" }));
                    }
                  }}
                >
                  Use Image URL
                </button>
                <button
                  type="button"
                  className={`image-mode-btn ${imageSource === "device" ? "active" : ""}`}
                  onClick={() => {
                    setImageSource("device");
                    if (!form.image.startsWith("data:image/") && form.image) {
                      // optionally clear URL. Let's just keep it in case they cancel
                    }
                  }}
                >
                  Import from Device
                </button>
              </div>
              {imageSource === "url" ? (
                <input
                  placeholder="Image URL"
                  value={form.image}
                  onChange={(e) => setForm({ ...form, image: e.target.value })}
                  required
                />
              ) : (
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageFileChange}
                />
              )}
              {form.image && (
                <img className="admin-image-preview" src={form.image} alt="Trek preview" />
              )}
              <input
                placeholder="Guide Name"
                value={form.guideName}
                onChange={(e) => setForm({ ...form, guideName: e.target.value })}
              />
              <input
                placeholder="Guide Contact"
                value={form.guideContact}
                onChange={(e) => setForm({ ...form, guideContact: e.target.value })}
              />
              <div className="admin-row">
                <input
                  type="number"
                  step="any"
                  placeholder="Latitude"
                  value={form.lat}
                  onChange={(e) => setForm({ ...form, lat: e.target.value })}
                  required
                />
                <input
                  type="number"
                  step="any"
                  placeholder="Longitude"
                  value={form.lng}
                  onChange={(e) => setForm({ ...form, lng: e.target.value })}
                  required
                />
                <input
                  type="number"
                  step="1"
                  placeholder="Elevation"
                  value={form.elevation}
                  onChange={(e) => setForm({ ...form, elevation: e.target.value })}
                />
              </div>
              <textarea
                placeholder="Description"
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                rows={3}
              />
              <textarea
                placeholder="Warnings (one per line)"
                value={form.warningsText}
                onChange={(e) => setForm({ ...form, warningsText: e.target.value })}
                rows={4}
              />
              <textarea
                placeholder="Instructions (one per line)"
                value={form.instructionsText}
                onChange={(e) => setForm({ ...form, instructionsText: e.target.value })}
                rows={4}
              />
              <div className="admin-actions">
                <button type="submit" className="admin-btn">
                  {editingId ? "Update Trek" : "Create Trek"}
                </button>
                {editingId && (
                  <button type="button" className="admin-btn secondary" onClick={resetForm}>
                    Cancel Edit
                  </button>
                )}
              </div>
            </form>
            {status && (
              <p className="admin-status">{status}</p>
            )}
          </div>

          <div className="admin-card">
            <h2>Manage Existing Treks</h2>
            <div className="admin-list">
              {treks.map((trek) => (
                <div key={trek._id} className="admin-trek">
                  <div>
                    <h3>{trek.name}</h3>
                    <p>{trek.location}</p>
                    <p className="admin-subtle">
                      {trek.difficulty} · INR {trek.baseGuideFee}
                    </p>
                    <p className="admin-subtle">
                      Bookings Recorded:{" "}
                      <strong>
                        {bookings.filter((b) => String(b?.trekId?._id || b?.trekId || "") === String(trek._id)).length}
                      </strong>
                    </p>
                  </div>
                  <div className="admin-item-actions">
                    <button
                      className="edit-btn"
                      onClick={() => startEdit(trek)}
                    >
                      Edit
                    </button>
                    <button
                      className="delete-btn"
                      onClick={() => deleteTrek(trek._id)}
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
        )}

        {activeTab === "bookings" && (
        <div className="admin-joins-section">
          <div className="admin-card admin-joins-card">
            <div className="admin-joins-header">
              <h2>Manage Bookings</h2>
              <button type="button" className="edit-btn" onClick={fetchBookings}>
                Refresh
              </button>
            </div>
            
            <div className="admin-filter" style={{ marginBottom: "1rem" }}>
              <select
                value={filterTrekId}
                onChange={(e) => {
                  setFilterTrekId(e.target.value);
                  clearSelection();
                }}
                className="admin-select"
                style={{
                  padding: "0.5rem 1rem",
                  borderRadius: "20px",
                  background: "transparent",
                  color: "#fff",
                  border: "1px solid rgba(255,255,255,0.2)",
                  fontSize: "0.95rem"
                }}
              >
                <option value="" style={{ color: "#000" }}>-- View All Treks --</option>
                {treks.map((t) => (
                  <option key={t._id} value={t._id} style={{ color: "#000" }}>
                    {t.name}
                  </option>
                ))}
              </select>
            </div>

            {bookingsError && <p className="admin-status">{bookingsError}</p>}

            <div className="admin-joins-summary" style={{ display: 'flex', gap: '1.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
              <span>
                Selected Trek: <strong>{selectedTrekName}</strong>
              </span>
              <span>
                Selected Bookings: <strong>{selectedBookings.length}</strong>
              </span>
              <span>
                Total Participants: <strong>{selectedTotalParticipants}</strong>
              </span>
              <button type="button" className="admin-btn secondary" onClick={clearSelection}>
                Clear selection
              </button>
            </div>

            {selectionHasMultipleTreks && (
              <p className="admin-status">Select bookings from a single trek to create a batch.</p>
            )}

            <div className="admin-row">
              <input
                type="date"
                min={new Date().toISOString().split("T")[0]}
                placeholder="Final Start Date"
                value={batchDates.finalStartDate}
                onChange={(e) => setBatchDates((p) => ({ ...p, finalStartDate: e.target.value }))}
              />
              <input
                type="date"
                min={batchDates.finalStartDate || new Date().toISOString().split("T")[0]}
                placeholder="Final End Date"
                value={batchDates.finalEndDate}
                onChange={(e) => setBatchDates((p) => ({ ...p, finalEndDate: e.target.value }))}
              />
              <button
                type="button"
                className="admin-btn"
                onClick={createBatch}
                disabled={!selectedBookings.length || selectionHasMultipleTreks}
                title="Create batch from selected bookings"
              >
                Create Batch
              </button>
            </div>



            {batchStatus && <p className="admin-status">{batchStatus}</p>}

            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Select</th>
                    <th>Name</th>
                    <th>Participants</th>
                    <th>Dates</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {bookings.length === 0 ? (
                    <tr>
                      <td colSpan={6}>No bookings yet.</td>
                    </tr>
                  ) : (
                    Object.entries(bookingsByTrek).map(([trekName, trekBookings]) => (
                      <React.Fragment key={trekName}>
                        <tr>
                          <td colSpan={6} style={{ backgroundColor: 'rgba(168, 85, 247, 0.1)', textAlign: 'left', fontWeight: 'bold', padding: '0.8rem', color: '#e9d5ff', letterSpacing: '1px' }}>
                            {trekName}
                          </td>
                        </tr>
                        {trekBookings.map((b) => {
                          const statusValue = String(b?.status || "pending").toLowerCase();
                          const isSelected = selectedBookingIds.has(b._id);
                          const isSelectable = statusValue === "pending";
                          return (
                            <tr key={b._id}>
                              <td>
                                <input
                                  type="checkbox"
                                  checked={isSelected}
                                  disabled={!isSelectable}
                                  onChange={() => toggleBooking(b._id)}
                                  title={isSelectable ? "Select booking" : "Only pending bookings can be selected"}
                                />
                              </td>
                              <td>{b?.fullName || b?.userName || "—"}</td>
                              <td>{Number(b?.totalParticipants || 0)}</td>
                              <td>
                                {b?.startDate || "—"} → {b?.endDate || "—"}
                              </td>
                              <td>
                                <span className={`status-badge status-${statusValue}`}>
                                  {statusValue}
                                </span>
                              </td>
                              <td>
                                <button
                                  className="delete-btn"
                                  style={{ padding: '0.3rem 0.6rem', fontSize: '0.8rem' }}
                                  onClick={() => removeBooking(b._id)}
                                >
                                  Remove
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </React.Fragment>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div className="admin-card admin-joins-card" style={{ marginTop: '2rem' }}>
            <div className="admin-joins-header">
              <h2>Created / Confirmed Batches</h2>
              <button type="button" className="edit-btn" onClick={fetchBatches}>
                Refresh Batches
              </button>
            </div>
            {batchesError && <p className="admin-status">{batchesError}</p>}
            
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Trek Name</th>
                    <th>Bookings</th>
                    <th>Total Participants</th>
                    <th>Final Dates</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {createdBatches.length === 0 ? (
                    <tr>
                      <td colSpan={5}>No batches created yet.</td>
                    </tr>
                  ) : (
                    createdBatches.map((batch) => (
                      <tr key={batch._id}>
                        <td>{batch.trekId?.name || "Unknown Trek"}</td>
                        <td>{batch.selectedBookings?.length || 0}</td>
                        <td>{batch.totalParticipants}</td>
                        <td>{batch.finalStartDate} → {batch.finalEndDate}</td>
                        <td>
                          <span className="status-badge status-confirmed">confirmed</span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

        </div>
        )}
      </div>
    </div>
  );
}