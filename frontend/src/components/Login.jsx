import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { ADMIN_SESSION_KEY, clearAdminSession } from '../adminSession';
import { apiUrl } from '../api';

export default function Login({ onLogin }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [resetEmail, setResetEmail] = useState('');
  const [resetOtp, setResetOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [showResetForm, setShowResetForm] = useState(false);
  const [resetOtpSent, setResetOtpSent] = useState(false);
  const [secret, setSecret] = useState('');
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setInfo('');

    const normalizedEmail = email.trim().toLowerCase();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(normalizedEmail)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    try {
      const res = await axios.post(apiUrl('/api/auth/login'), {
        email: normalizedEmail,
        password
      });

      console.log("Login response:", res.data);

      onLogin(res.data);
      clearAdminSession();

      navigate('/', { replace: true });
    } catch (err) {
      setError(err.response?.data?.error || "Invalid credentials. Please try again.");
    }
  };

  const handleSendResetOtp = async () => {
    setError('');
    setInfo('');
    try {
      const res = await axios.post(apiUrl('/api/auth/send-forgot-password-otp'), {
        email: resetEmail.trim().toLowerCase()
      });
      setResetOtpSent(true);
      setInfo(res.data?.devOtp ? `${res.data.message} OTP: ${res.data.devOtp}` : (res.data?.message || 'OTP sent to your email.'));
    } catch (err) {
      setResetOtpSent(false);
      setError(err.response?.data?.error || 'Could not send OTP.');
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setError('');
    setInfo('');
    try {
      const res = await axios.post(apiUrl('/api/auth/reset-password'), {
        email: resetEmail.trim().toLowerCase(),
        otp: resetOtp.trim(),
        newPassword,
        confirmPassword: confirmNewPassword
      });
      setInfo(res.data?.message || 'Password reset successful. Please sign in.');
      setShowResetForm(false);
      setResetOtpSent(false);
      setResetOtp('');
      setNewPassword('');
      setConfirmNewPassword('');
      setResetEmail('');
    } catch (err) {
      setError(err.response?.data?.error || 'Could not reset password.');
    }
  };

  const handleAdminLogin = async () => {
    setError("");
    const code = secret.trim();
    if (!code) {
      setError("Enter the admin code.");
      return;
    }

    try {
      await axios.post(apiUrl("/api/auth/verify-admin"), { code });
    } catch {
      setError("Invalid admin code.");
      return;
    }

    sessionStorage.setItem(ADMIN_SESSION_KEY, code);
    const adminUser = {
      email: "admin@wandershield.com",
      username: "Admin",
      role: "admin"
    };

    onLogin(adminUser);

    navigate("/admin", { replace: true });
  };

  return (
    <div className="auth-fullscreen">
      <div className="split-card">

        <div className="visual-side login-gradient">
          <div className="visual-content">
            <h3>New Explorer?</h3>
            <p>Book your next trek and conquer the peaks together.</p>
            <Link to="/register" className="outline-btn">Register</Link>
          </div>
        </div>

        <div className="form-side">
          <h2>{showResetForm ? "Reset Password" : "Welcome!"}</h2>

          {!showResetForm ? (
            <form className="split-form" onSubmit={handleLogin}>
              <input
                type="email"
                placeholder="Email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />

              <input
                type="password"
                placeholder="Password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />

              <button
                type="button"
                className="forgot-password-link-btn"
                onClick={() => {
                  setShowResetForm(true);
                  setError('');
                  setInfo('');
                }}
              >
                Forgot Password?
              </button>
              {info && <p className="form-info">{info}</p>}
              {error && <p className="form-error">{error}</p>}

              <button type="submit" className="action-btn gold">
                Sign in
              </button>
            </form>
          ) : (
            <form className="split-form" onSubmit={handleResetPassword}>
              <input
                type="email"
                placeholder="Email"
                value={resetEmail}
                onChange={(e) => {
                  setResetEmail(e.target.value);
                  setResetOtpSent(false);
                }}
                required
              />
              <button type="button" className="action-btn gold" onClick={handleSendResetOtp}>
                Send OTP
              </button>

              {resetOtpSent && (
                <>
                  <input
                    type="text"
                    placeholder="Enter OTP"
                    value={resetOtp}
                    onChange={(e) => setResetOtp(e.target.value)}
                    required
                  />
                  <input
                    type="password"
                    placeholder="New Password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    required
                  />
                  <input
                    type="password"
                    placeholder="Confirm New Password"
                    value={confirmNewPassword}
                    onChange={(e) => setConfirmNewPassword(e.target.value)}
                    required
                  />
                  <button type="submit" className="action-btn purple">
                    Update Password
                  </button>
                </>
              )}

              <button
                type="button"
                className="forgot-password-link-btn"
                onClick={() => {
                  setShowResetForm(false);
                  setError('');
                  setInfo('');
                  setResetOtpSent(false);
                  setResetOtp('');
                  setNewPassword('');
                  setConfirmNewPassword('');
                }}
              >
                Back to Login
              </button>
              {info && <p className="form-info">{info}</p>}
              {error && <p className="form-error">{error}</p>}
            </form>
          )}

          {/* ✅ Admin shortcut (FIXED) */}
          <div style={{ marginTop: "20px", display: showResetForm ? "none" : "block" }}>
            <input
              type="password"
              placeholder="Enter Admin Code"
              value={secret}
              onChange={(e) => setSecret(e.target.value)}
              style={{
                width: "100%",
                padding: "10px",
                borderRadius: "10px",
                marginBottom: "10px"
              }}
            />

            {secret.trim() !== "" && (
              <button 
                type="button"
                className="action-btn purple"
                onClick={handleAdminLogin}
              >
                Go to Admin Panel
              </button>
            )}
          </div>

        </div>

      </div>
    </div>
  );
}