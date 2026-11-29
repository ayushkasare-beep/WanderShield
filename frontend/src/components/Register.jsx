import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { apiUrl } from '../api';

export default function Register() {
  const [formData, setFormData] = useState({ username: '', email: '', password: '', confirmPassword: '' });
  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const navigate = useNavigate();

  const updateField = (key, value) => {
    setFormData((prev) => ({ ...prev, [key]: value }));
    setOtp('');
    setOtpSent(false);
    setInfo('');
  };

  const validateRegisterFields = () => {
    const username = formData.username.trim();
    const email = formData.email.trim().toLowerCase();
    const password = formData.password;
    const confirmPassword = formData.confirmPassword;
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (username.length < 3) {
      return 'Username must be at least 3 characters.';
    }
    if (!emailRegex.test(email)) {
      return 'Please enter a valid email address.';
    }
    if (password.length < 8) {
      return 'Password must be at least 8 characters.';
    }
    if (!/[A-Z]/.test(password) || !/[0-9]/.test(password)) {
      return 'Password must include at least one uppercase letter and one number.';
    }
    if (password !== confirmPassword) {
      return 'Password and confirm password must match.';
    }
    return '';
  };

  const handleSendOtp = async () => {
    setError('');
    setInfo('');
    const validationError = validateRegisterFields();
    if (validationError) {
      setError(validationError);
      return;
    }

    const username = formData.username.trim();
    const email = formData.email.trim().toLowerCase();
    const password = formData.password;

    try {
      const res = await axios.post(apiUrl('/api/auth/send-register-otp'), { username, email, password });
      setInfo(res.data?.devOtp ? `${res.data.message} OTP: ${res.data.devOtp}` : (res.data?.message || 'OTP sent to your email.'));
      setOtpSent(true);
    } catch (err) {
      setError(err.response?.data?.error || 'Could not send OTP.');
      setOtpSent(false);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setError('');
    setInfo('');

    const username = formData.username.trim();
    const email = formData.email.trim().toLowerCase();
    const password = formData.password;
    const validationError = validateRegisterFields();
    if (validationError) {
      setError(validationError);
      return;
    }
    if (!otpSent) {
      setError('Please click Send OTP first.');
      return;
    }
    if (!otp.trim()) {
      setError('Enter OTP to complete registration.');
      return;
    }

    try {
      await axios.post(apiUrl('/api/auth/register'), { username, email, password, otp: otp.trim() });
      alert("Registration Successful! Redirecting to Login...");
      navigate('/login');
    } catch (err) {
      setError(err.response?.data?.error || "Registration failed. Username or email may already exist.");
      console.error(err);
    }
  };

  return (
    <div className="auth-fullscreen">
      <div className="split-card">
        <div className="form-side">
          <div className="form-header"><div className="brand-dot"></div><span>Wandershield</span></div>
          <h2>Create Account</h2>
          <p className="form-sub">Sign up and start booking today.</p>
          
          <form className="split-form" onSubmit={handleRegister}>
            <input 
              type="text" 
              placeholder="Username" 
              value={formData.username}
              onChange={(e) => updateField('username', e.target.value)} 
              required 
            />
            <input 
              type="email" 
              placeholder="Email" 
              value={formData.email}
              onChange={(e) => updateField('email', e.target.value)} 
              required 
            />
            <input 
              type="password" /* Masks the password with dots */
              placeholder="Password" 
              value={formData.password}
              onChange={(e) => updateField('password', e.target.value)} 
              required 
            />
            <input
              type="password"
              placeholder="Confirm Password"
              value={formData.confirmPassword}
              onChange={(e) => updateField('confirmPassword', e.target.value)}
              required
            />
            <button type="button" className="action-btn gold" onClick={handleSendOtp}>
              Send OTP
            </button>
            {otpSent && (
              <input
                type="text"
                placeholder="Enter OTP"
                value={otp}
                onChange={(e) => setOtp(e.target.value)}
                required
              />
            )}
            {info && <p className="form-info">{info}</p>}
            {error && <p className="form-error">{error}</p>}
            {otpSent && <button type="submit" className="action-btn purple">Register</button>}
          </form>
          
          <div className="footer-link">
            Already a member? <Link to="/login">Login</Link>
          </div>
        </div>
        
        <div className="visual-side register-gradient">
          <div className="visual-content">
            <h3>Explore More.</h3>
            <p>Share costs and discover new trails.</p>
          </div>
        </div>
      </div>
    </div>
  );
}