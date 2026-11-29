import React, { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import axios from "axios";
import { apiUrl } from "../api";

const EMPTY_FORM = {
  fullName: "",
  email: "",
  phone: "",
  emergencyContact: "",
  adults: "1",
  children: "0",
  address: "",
  city: "",
  state: "",
  pincode: "",
  startDate: "",
  endDate: "",
  note: ""
};

export default function BookTrek({ user }) {
  const navigate = useNavigate();
  const { trekId } = useParams();

  const [trek, setTrek] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!trekId) return;
    axios
      .get(apiUrl(`/api/lobbies/trek/${encodeURIComponent(trekId)}`))
      .then((res) => setTrek(res.data))
      .catch(() => setTrek(null));
  }, [trekId]);

  useEffect(() => {
    if (!user) return;
    setForm((prev) => ({
      ...prev,
      fullName: prev.fullName || user.username || "",
      email: prev.email || user.email || ""
    }));
  }, [user]);

  const totalParticipants = useMemo(() => {
    const a = Number(form.adults ?? 0);
    const c = Number(form.children ?? 0);
    const total = (Number.isFinite(a) ? a : 0) + (Number.isFinite(c) ? c : 0);
    return total;
  }, [form.adults, form.children]);

  const update = (key) => (e) => {
    const value = e.target.value;
    setForm((prev) => {
      const next = { ...prev, [key]: value };
      if (key === "startDate" && next.endDate && new Date(value) > new Date(next.endDate)) {
        next.endDate = "";
      }
      return next;
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage("");

    if (!user?.email) {
      setMessage("Please login to book this trek.");
      return;
    }
    if (!trekId) {
      setMessage("Invalid trek.");
      return;
    }
    if (totalParticipants < 1) {
      setMessage("Total participants must be at least 1.");
      return;
    }
    if (form.startDate && form.endDate && new Date(form.startDate) > new Date(form.endDate)) {
      setMessage("End date cannot be before the start date.");
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        trekId,
        userName: user.username || "Explorer",
        userEmail: user.email,
        fullName: form.fullName,
        email: form.email,
        phone: form.phone,
        emergencyContact: form.emergencyContact,
        adults: Number(form.adults ?? 0),
        children: Number(form.children ?? 0),
        totalParticipants,
        address: form.address,
        city: form.city,
        state: form.state,
        pincode: form.pincode,
        startDate: form.startDate,
        endDate: form.endDate,
        note: form.note
      };

      const res = await axios.post(apiUrl("/api/bookings"), payload);
      setMessage(res?.data?.message || "Booking request submitted successfully.");
      setForm(EMPTY_FORM);
    } catch (err) {
      setMessage(err?.response?.data?.error || "Unable to submit booking right now.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="ui-layer">
      <div className="content-container">
        <button onClick={() => navigate(-1)} className="view-btn">
          ← Back
        </button>

        <div className="profile-wrap">
          <div className="profile-card">
            <h1>Book Trek</h1>
            <p className="profile-subtle">
              {trek?.name ? (
                <>
                  Trek: <span className="profile-email">{trek.name}</span>
                </>
              ) : (
                "Loading trek details..."
              )}
            </p>
            {trek?.location && <p className="profile-subtle">{trek.location}</p>}
          </div>

          <div className="profile-card">
            <h2>Booking Details</h2>
            <form className="admin-form" onSubmit={handleSubmit}>
              <div className="form-group">
                <label>Full Name <small>(Primary Contact)</small></label>
                <input placeholder="e.g. John Doe" value={form.fullName} onChange={update("fullName")} required />
              </div>

              <div className="form-group">
                <label>Email Address</label>
                <input placeholder="e.g. john@example.com" type="email" value={form.email} onChange={update("email")} required />
              </div>

              <div className="admin-row">
                <div className="form-group">
                  <label>Phone Number</label>
                  <input placeholder="e.g. +91 9876543210" value={form.phone} onChange={update("phone")} required />
                </div>
                <div className="form-group">
                  <label>Emergency Contact</label>
                  <input placeholder="e.g. +91 9988776655" value={form.emergencyContact} onChange={update("emergencyContact")} required />
                </div>
              </div>

              <div className="admin-row">
                <div className="form-group">
                  <label>Adults <small>(Age 12+)</small></label>
                  <input type="number" min="0" placeholder="0" value={form.adults} onChange={update("adults")} required />
                </div>
                <div className="form-group">
                  <label>Children <small>(Under 12)</small></label>
                  <input type="number" min="0" placeholder="0" value={form.children} onChange={update("children")} required />
                </div>
                <div className="form-group">
                  <label>Total Participants</label>
                  <input type="number" min="1" value={totalParticipants} readOnly style={{ background: '#333', color: '#9ca3af' }} />
                </div>
              </div>

              <div className="form-group">
                <label>Street Address</label>
                <textarea rows={2} placeholder="House number, Street name, Landmark" value={form.address} onChange={update("address")} required />
              </div>

              <div className="admin-row">
                <div className="form-group">
                  <label>City / District</label>
                  <input placeholder="e.g. Pune" value={form.city} onChange={update("city")} required />
                </div>
                <div className="form-group">
                  <label>State</label>
                  <input placeholder="e.g. Maharashtra" value={form.state} onChange={update("state")} required />
                </div>
                <div className="form-group">
                  <label>Pincode</label>
                  <input placeholder="e.g. 411001" value={form.pincode} onChange={update("pincode")} required />
                </div>
              </div>

              <div className="form-group" style={{ background: 'rgba(255,255,255,0.03)', padding: '15px', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.06)' }}>
                <label style={{ color: '#fff', fontSize: '1.05rem', marginBottom: '10px' }}>Select Date Range</label>
                <p style={{ fontSize: '0.8rem', color: '#9ca3af', marginBottom: '15px', marginTop: '-5px' }}>Please select the dates you would like to book for this trek.</p>
                <div className="admin-row">
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label>Start Date</label>
                    <input type="date" min={new Date().toISOString().split('T')[0]} value={form.startDate} onChange={update("startDate")} required />
                  </div>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label>End Date</label>
                    <input type="date" min={form.startDate || new Date().toISOString().split('T')[0]} value={form.endDate} onChange={update("endDate")} required />
                  </div>
                </div>
              </div>

              <div className="form-group">
                <label>Additional Notes <small>(Optional)</small></label>
                <textarea rows={3} placeholder="Any medical conditions, dietary requirements, or special requests..." value={form.note} onChange={update("note")} />
              </div>

              <button type="submit" className="admin-btn" disabled={submitting} style={{ marginTop: '10px' }}>
                {submitting ? "Submitting..." : "Submit Booking Request"}
              </button>
            </form>

            {message && <p className="admin-status">{message}</p>}
          </div>
        </div>
      </div>
    </div>
  );
}

