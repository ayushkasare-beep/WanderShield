import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate } from "react-router-dom";
import { apiUrl } from "../api";

export default function Home({ user, onLogout }) {
  const [treks, setTreks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    axios.get(apiUrl('/api/lobbies/treks'))
      .then((res) => setTreks(res.data))
      .catch(() => setError('Unable to load treks right now. Please refresh.'))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="home-wrapper">
      <main className="ui-layer">
        <div className="content-container home-content">

          <nav className="navbar">
            <div className="logo">WANDERSHIELD</div>
            <div className="user-profile">
              <span>Welcome, {user?.username || user?.email || "Explorer"}</span>
              <button onClick={() => navigate("/profile")} className="logout-link">Profile</button>
              <button onClick={onLogout} className="logout-link">Logout</button>
            </div>
          </nav>

          <section className="hero">
            <h1>Select Your Expedition</h1>
            <p>Verified routes. Real-time squads. Professional guides.</p>
          </section>

          {loading && <p className="home-state">Loading treks...</p>}
          {!loading && error && <p className="home-state error">{error}</p>}
          {!loading && !error && treks.length === 0 && (
            <p className="home-state">No treks available yet. Check back soon.</p>
          )}

          {!loading && !error && treks.length > 0 && (
            <div className="trek-grid">
              {treks.map((trek) => (
                <div key={trek._id} className="trek-square">
                  <img
                    className="trek-thumb"
                    src={trek.image || 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b'}
                    alt={trek.name}
                  />

                  <div className="difficulty-tag">{trek.difficulty}</div>

                  <div>
                    <h3>{trek.name}</h3>
                    <p className="trek-loc">{trek.location || 'Maharashtra, India'}</p>
                    <p className="trek-desc">{trek.description}</p>
                  </div>

                  <div className="trek-inline-meta">
                    <span>{Number(trek.distance || 0).toFixed(1)} km</span>
                    <span>{trek.participants || 0} booked</span>
                  </div>

                  <div className="price-box">
                    <span className="amount">₹{trek.baseGuideFee}</span>

                    <button
                      className="view-btn"
                      onClick={() => navigate(`/trek/${trek._id}`)}
                    >
                      View Lobby
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

        </div>
      </main>
    </div>
  );
}
