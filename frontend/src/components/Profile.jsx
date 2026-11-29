import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { apiUrl } from "../api";

export default function Profile({ user }) {
  const navigate = useNavigate();
  const [profile, setProfile] = useState(null);
  const [history, setHistory] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [error, setError] = useState("");
  const [statusFilter, setStatusFilter] = useState("all"); // all | joined | cancelled

  const trekImagePlaceholder =
    'data:image/svg+xml;charset=UTF-8,' +
    encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="360">
        <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
          <stop stop-color="#7c3aed" offset="0"/><stop stop-color="#111111" offset="1"/>
        </linearGradient></defs>
        <rect width="100%" height="100%" fill="url(#g)"/>
        <text x="50%" y="52%" text-anchor="middle" font-family="Arial" font-size="22" fill="#e5e7eb">Trek image</text>
        <text x="50%" y="65%" text-anchor="middle" font-family="Arial" font-size="14" fill="#c4b5fd">Not available</text>
      </svg>`
    );

  useEffect(() => {
    if (!user?.email) return;

    const loadProfile = async () => {
      try {
        const historyRes = await axios.get(
          apiUrl(`/api/history/${encodeURIComponent(user.email)}`)
        );
        setHistory(historyRes.data || []);
      } catch {
        setHistory([]);
      }

      try {
        const bookingsRes = await axios.get(
          apiUrl(`/api/bookings/user/${encodeURIComponent(user.email)}`)
        );
        setBookings(bookingsRes.data || []);
      } catch {
        setBookings([]);
      }

      try {
        const profileRes = await axios.get(
          apiUrl(`/api/profile/${encodeURIComponent(user.email)}`)
        );
        setProfile(profileRes.data);
        setError("");
      } catch (err) {
        setProfile({
          user: {
            username: user.username || "Explorer",
            email: user.email
          },
          stats: {
            totalJoined: 0,
            totalReviews: 0
          }
        });
        if (err?.response?.status === 404) {
          setError("");
        } else {
          setError("Unable to load profile right now.");
        }
      }
    };

    loadProfile();
  }, [user]);

  const bookingCounts = bookings.reduce(
    (acc, b) => {
      const s = String(b?.status || "pending").toLowerCase();
      acc[s] = (acc[s] || 0) + 1;
      return acc;
    },
    { pending: 0, confirmed: 0, cancelled: 0 }
  );

  const statusCounts = history.reduce(
    (acc, h) => {
      const s = h.status || "joined";
      acc[s] = (acc[s] || 0) + 1;
      return acc;
    },
    { joined: 0, cancelled: 0 }
  );

  // "Completed" is intentionally not shown in the UI (feature removed).
  const onlyActiveOrCancelledHistory = history.filter((h) => (h.status || "joined") !== "completed");

  const filteredHistory =
    statusFilter === "all"
      ? onlyActiveOrCancelledHistory
      : onlyActiveOrCancelledHistory.filter((h) => (h.status || "joined") === statusFilter);

  const getStatusLabel = (s) => (s === "cancelled" ? "Cancelled" : "Joined");
  const getBookingLabel = (s) => {
    const v = String(s || "pending").toLowerCase();
    if (v === "confirmed") return "Confirmed";
    if (v === "cancelled") return "Cancelled";
    return "Pending";
  };

  const openTrek = (trekMongoId) => {
    if (!trekMongoId) return;
    navigate(`/trek/${trekMongoId}`);
  };

  return (
    <div className="ui-layer">
      <div className="content-container">
        <button onClick={() => navigate("/")} className="view-btn">
          ← Back
        </button>

        <div className="profile-wrap">
          <div className="profile-card">
            <div className="profile-header">
              <div className="profile-avatar" aria-hidden="true">
                {String(profile?.user?.username || user?.username || "E").slice(0, 1).toUpperCase()}
              </div>
              <div className="profile-header-text">
                <h1>Your Profile</h1>
                <p className="profile-subtle">
                  {profile?.user?.role === "admin" ? "Admin" : "Explorer"} ·{" "}
                  <span className="profile-email">{profile?.user?.email || user?.email}</span>
                </p>
              </div>
            </div>

            {profile && (
              <div className="profile-stats-grid">
                <div className="profile-stat-card">
                  <div className="profile-stat-label">Total Bookings</div>
                  <div className="profile-stat-value">{bookings.length}</div>
                </div>
                <div className="profile-stat-card">
                  <div className="profile-stat-label">Reviews Given</div>
                  <div className="profile-stat-value">{profile.stats.totalReviews}</div>
                </div>
              </div>
            )}

            {error && <p className="home-state error">{error}</p>}
          </div>

          <div className="profile-card">
            <div className="profile-history-header">
              <h2>Booking Requests</h2>
              <div className="profile-history-filters">
                <span className="profile-subtle">
                  Pending: <strong>{bookingCounts.pending || 0}</strong> · Confirmed:{" "}
                  <strong>{bookingCounts.confirmed || 0}</strong>
                </span>
              </div>
            </div>

            {bookings.length === 0 ? (
              <div className="profile-empty">
                <p className="home-state">No booking requests yet. Book a trek to get started.</p>
                <button type="button" className="action-btn purple" onClick={() => navigate("/")}>
                  Browse Treks
                </button>
              </div>
            ) : (
              <div className="history-list">
                {bookings.map((b) => {
                  const trek = b?.trekId;
                  const trekId = trek?._id;
                  const start = b?.startDate || "—";
                  const end = b?.endDate || "—";
                  return (
                    <div key={b._id} className="history-item">
                      <div className="history-item-main">
                        <img
                          className="history-trek-image"
                          src={trek?.image || trekImagePlaceholder}
                          alt={trek?.name || "Trek"}
                          onError={(e) => {
                            e.currentTarget.src = trekImagePlaceholder;
                          }}
                        />
                        <div className="history-item-content">
                          <h3>{trek?.name || "Deleted Trek"}</h3>
                          <div className="history-meta">
                            <span>{b?.fullName || "-"}</span>
                            <span>
                              {Number(b?.totalParticipants || 0)} participant
                              {Number(b?.totalParticipants || 0) === 1 ? "" : "s"}
                            </span>
                            <span>
                              {start} → {end}
                            </span>
                          </div>
                          {trek?.location && <p className="history-fee">{trek.location}</p>}
                        </div>
                      </div>

                      <div className="history-item-side">
                        <div className={`status-badge status-${String(b?.status || "pending").toLowerCase()}`}>
                          {getBookingLabel(b?.status)}
                        </div>
                        <div className="history-joined">
                          Requested:{" "}
                          {b?.createdAt ? new Date(b.createdAt).toLocaleDateString() : "—"}
                        </div>
                        <button
                          type="button"
                          className="history-open-btn"
                          disabled={!trekId}
                          onClick={() => openTrek(trekId)}
                        >
                          Open trek
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
