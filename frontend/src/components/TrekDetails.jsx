import React, { useEffect, useMemo, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import axios from "axios";
import { apiUrl } from "../api";
import { MapContainer, TileLayer, Marker, Popup, Polyline } from "react-leaflet";

export default function TrekDetails({ user }) {
  const { id } = useParams();
  const navigate = useNavigate();

  const [trek, setTrek] = useState(null);
  const [userLocation, setUserLocation] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [averageRating, setAverageRating] = useState("0.0");
  const [reviewForm, setReviewForm] = useState({ rating: "5", comment: "" });
  const [message, setMessage] = useState("");

  //  Fetch trek
  useEffect(() => {
    axios.get(apiUrl(`/api/lobbies/trek/${id}`))
      .then(res => setTrek(res.data))
      .catch(err => console.log(err));
  }, [id]);

  useEffect(() => {
    axios.get(apiUrl(`/api/reviews/${id}`))
      .then((res) => {
        setReviews(res.data.reviews || []);
        setAverageRating(res.data.averageRating || "0.0");
      })
      .catch(() => {
        setReviews([]);
        setAverageRating("0.0");
      });
  }, [id]);

  //  Get user location
  useEffect(() => {
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setUserLocation({
          lat: position.coords.latitude,
          lng: position.coords.longitude
        });
      },
      (error) => console.log("Location error:", error)
    );
  }, []);

  //  Distance calculation function
  function calculateDistance(lat1, lon1, lat2, lon2) {
    const R = 6371;
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;

    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(lat1 * Math.PI / 180) *
      Math.cos(lat2 * Math.PI / 180) *
      Math.sin(dLon / 2) * Math.sin(dLon / 2);

    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  }

  const trekPosition = useMemo(() => {
    const rawLat = trek?.coordinates?.[0]?.lat;
    const rawLng = trek?.coordinates?.[0]?.lng;
    const lat = Number(rawLat);
    const lng = Number(rawLng);
    if (Number.isFinite(lat) && Number.isFinite(lng)) {
      return [lat, lng];
    }
    return null;
  }, [trek]);

  // Derived value instead of effect-driven state update.
  const distance = useMemo(() => {
    if (userLocation && trekPosition) {
      const [trekLat, trekLng] = trekPosition;

      const dist = calculateDistance(
        userLocation.lat,
        userLocation.lng,
        trekLat,
        trekLng
      );

      return dist.toFixed(2);
    }
    return null;
  }, [userLocation, trekPosition]);



  const handleAddReview = async (event) => {
    event.preventDefault();
    if (!user?.email) {
      setMessage("Please login to submit a review.");
      return;
    }
    if (!reviewForm.comment.trim()) {
      setMessage("Please add a review comment.");
      return;
    }

    try {
      await axios.post(apiUrl("/api/reviews"), {
        trekId: id,
        email: user.email,
        username: user.username || "Explorer",
        rating: Number(reviewForm.rating),
        comment: reviewForm.comment
      });

      const res = await axios.get(apiUrl(`/api/reviews/${id}`));
      setReviews(res.data.reviews || []);
      setAverageRating(res.data.averageRating || "0.0");
      setReviewForm({ rating: "5", comment: "" });
      setMessage("Review submitted successfully.");
    } catch {
      setMessage("Unable to submit review.");
    }
  };

  if (!trek) return <h2 style={{ textAlign: "center" }}>Loading...</h2>;

  return (
    <div className="ui-layer">
      <div className="content-container">

        {/*  Back */}
        <button onClick={() => navigate("/")} className="view-btn">
          ← Back
        </button>

        {/* HERO CARD */}
        <div className="trek-detail-card">

          {/* IMAGE */}
          <img
            src={trek.image}
            alt={trek.name}
            className="trek-detail-image"
          />

          {/* INFO */}
          <div className="trek-detail-content">
            <h1>{trek.name}</h1>

            <div className="trek-meta">
              <span> {trek.location}</span>
              <span>{trek.difficulty}</span>
              <span> {trek.distance} km</span>
            </div>

            {/*  DISTANCE FROM USER */}
            {distance && (
              <p><strong>Distance from you:</strong> {distance} km</p>
            )}
            {userLocation && trekPosition && (
              <p>
                <strong>Coordinates:</strong> You ({userLocation.lat.toFixed(5)}, {userLocation.lng.toFixed(5)})
                {" -> "}
                Trek ({trekPosition[0].toFixed(5)}, {trekPosition[1].toFixed(5)})
              </p>
            )}

            <p className="trek-description">{trek.description}</p>

            {/* GUIDE */}
            <div className="info-box">
              <h3> Guide</h3>
              <p>{trek.guideName}</p>
              <p> {trek.guideContact}</p>
            </div>

            {/* WARNINGS */}
            <div className="info-box">
              <h3>Warnings</h3>
              <ul>
                {trek.warnings?.map((w, i) => (
                  <li key={i}>{w}</li>
                ))}
              </ul>
            </div>

            {/* INSTRUCTIONS */}
            <div className="info-box">
              <h3>Instructions</h3>
              <ul>
                {trek.instructions?.map((ins, i) => (
                  <li key={i}>{ins}</li>
                ))}
              </ul>
            </div>

            {/* MAP SECTION */}
            <div className="info-box">
              <h3> Trek Location</h3>

              <MapContainer
                center={trekPosition || [19.0, 73.0]}
                zoom={13}
                style={{ height: "300px", width: "100%", borderRadius: "15px" }}
              >
                <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />

                {/* Trek Marker */}
                <Marker position={trekPosition || [19.0, 73.0]}>
                  <Popup>{trek.name}</Popup>
                </Marker>

                {/*  USER MARKER */}
                {userLocation && (
                  <Marker position={[userLocation.lat, userLocation.lng]}>
                    <Popup>You are here 📍</Popup>
                  </Marker>
                )}

                {/* Connection line between user and trek */}
                {userLocation && trekPosition && (
                  <Polyline
                    positions={[
                      [userLocation.lat, userLocation.lng],
                      trekPosition
                    ]}
                    pathOptions={{ color: "#6a5acd", weight: 4 }}
                  />
                )}

              </MapContainer>
            </div>

            {/* PRICE + BUTTON */}
            <div className="price-box">
              <span className="amount">₹{trek.baseGuideFee}</span>
              <div style={{ display: "flex", flexDirection: "column", gap: 10, alignItems: "flex-end" }}>
                <button className="view-btn" onClick={() => navigate(`/book/${id}`)}>
                  Book Trek 🧾
                </button>
              </div>
            </div>
            {message && <p className="home-state">{message}</p>}

            <div className="info-box review-section">
              <h3>Reviews & Ratings</h3>
              <p><strong>Average Rating:</strong> {averageRating} / 5 ({reviews.length} reviews)</p>

              <form onSubmit={handleAddReview} className="review-form">
                <select
                  value={reviewForm.rating}
                  onChange={(e) => setReviewForm({ ...reviewForm, rating: e.target.value })}
                >
                  <option value="5">5 - Excellent</option>
                  <option value="4">4 - Very Good</option>
                  <option value="3">3 - Good</option>
                  <option value="2">2 - Fair</option>
                  <option value="1">1 - Poor</option>
                </select>
                <textarea
                  rows={3}
                  placeholder="Share your experience..."
                  value={reviewForm.comment}
                  onChange={(e) => setReviewForm({ ...reviewForm, comment: e.target.value })}
                />
                <button type="submit" className="view-btn">Submit Review</button>
              </form>

              <div className="review-list">
                {reviews.map((review) => (
                  <div key={review._id} className="review-item">
                    <p><strong>{review.username}</strong> · {review.rating}/5</p>
                    <p>{review.comment}</p>
                  </div>
                ))}
              </div>
            </div>

          </div>
        </div>

      </div>
    </div>
  );
}