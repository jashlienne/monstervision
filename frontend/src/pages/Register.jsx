import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import './Auth.css';

function Register() {
  const navigate = useNavigate();
  const { register } = useAuth();
  
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    password: '',
    confirmPassword: '',
    role: 'student'
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const { firstName, lastName, email, password, confirmPassword, role } = formData;

  const onChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (password !== confirmPassword) {
      setError('Passwords do not match!');
      return;
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters long');
      return;
    }

    setLoading(true);

    try {
      const result = await register({
        firstName,
        lastName,
        email,
        password,
        role
      });
      
      if (result.success) {
        navigate('/dashboard');
      } else {
        setError(result.message);
      }
    } catch (err) {
      setError('An unexpected error occurred. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      {/* Left Side - Form */}
      <div className="auth-left">
        <div className="auth-form-container">
          {/* Logo */}
          <div className="auth-logo" onClick={() => navigate('/')}>
            <span className="logo-icon">🎾</span>
            <span className="logo-text">MonsterVision</span>
          </div>

          {/* Welcome Text */}
          <div className="auth-header">
            <h1 className="auth-title">Create Account</h1>
            <p className="auth-subtitle">Join MonsterVision today</p>
          </div>

          {/* Error Message */}
          {error && (
            <div className="error-alert">
              <span className="error-icon">⚠️</span>
              <span>{error}</span>
            </div>
          )}

          {/* Register Form */}
          <form onSubmit={onSubmit} className="auth-form">
            {/* Name Fields in Row */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
              <div className="form-group">
                <label htmlFor="firstName" className="form-label">
                  First Name
                </label>
                <div className="input-wrapper">
                  <span className="input-icon">👤</span>
                  <input
                    type="text"
                    id="firstName"
                    name="firstName"
                    value={firstName}
                    onChange={onChange}
                    placeholder="John"
                    className="form-input"
                    required
                    disabled={loading}
                  />
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="lastName" className="form-label">
                  Last Name
                </label>
                <div className="input-wrapper">
                  <span className="input-icon">👤</span>
                  <input
                    type="text"
                    id="lastName"
                    name="lastName"
                    value={lastName}
                    onChange={onChange}
                    placeholder="Doe"
                    className="form-input"
                    required
                    disabled={loading}
                  />
                </div>
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="email" className="form-label">
                Email Address
              </label>
              <div className="input-wrapper">
                <span className="input-icon">📧</span>
                <input
                  type="email"
                  id="email"
                  name="email"
                  value={email}
                  onChange={onChange}
                  placeholder="your.email@example.com"
                  className="form-input"
                  required
                  disabled={loading}
                />
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="role" className="form-label">
                I am a...
              </label>
              <div className="input-wrapper">
                <span className="input-icon">👥</span>
                <select
                  id="role"
                  name="role"
                  value={role}
                  onChange={onChange}
                  className="form-input"
                  disabled={loading}
                  style={{ paddingLeft: '3.25rem' }}
                >
                  <option value="student">Student</option>
                  <option value="coach">Coach</option>
                  <option value="admin">Administrator</option>
                </select>
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="password" className="form-label">
                Password
              </label>
              <div className="input-wrapper">
                <span className="input-icon">🔒</span>
                <input
                  type="password"
                  id="password"
                  name="password"
                  value={password}
                  onChange={onChange}
                  placeholder="Minimum 6 characters"
                  className="form-input"
                  minLength="6"
                  required
                  disabled={loading}
                />
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="confirmPassword" className="form-label">
                Confirm Password
              </label>
              <div className="input-wrapper">
                <span className="input-icon">🔒</span>
                <input
                  type="password"
                  id="confirmPassword"
                  name="confirmPassword"
                  value={confirmPassword}
                  onChange={onChange}
                  placeholder="Re-enter password"
                  className="form-input"
                  required
                  disabled={loading}
                />
              </div>
            </div>

            <button 
              type="submit" 
              className="btn-submit"
              disabled={loading}
            >
              {loading ? (
                <>
                  <span className="spinner"></span>
                  Creating Account...
                </>
              ) : (
                <>
                  Create Account
                  <span className="arrow-right">→</span>
                </>
              )}
            </button>
          </form>

          {/* Login Link */}
          <div className="auth-footer">
            <p className="footer-text">
              Already have an account?{' '}
              <button 
                className="link-button"
                onClick={() => navigate('/login')}
              >
                Sign in
              </button>
            </p>
          </div>
        </div>
      </div>

      {/* Right Side - Image/Illustration */}
      <div className="auth-right">
        <div className="auth-right-content">
          <div className="feature-badge">
            <span className="badge-icon">✨</span>
            <span>Join MonsterVision</span>
          </div>
          
          <h2 className="right-title">
            Start Your Tennis Journey
          </h2>
          <p className="right-subtitle">
            Get access to real-time booking, AI-powered coaching recommendations, and smart scheduling
          </p>

          <div className="feature-list">
            <div className="feature-item">
              <div className="feature-check">✓</div>
              <div>
                <div className="feature-name">Instant Booking</div>
                <div className="feature-desc">Reserve courts in seconds</div>
              </div>
            </div>
            <div className="feature-item">
              <div className="feature-check">✓</div>
              <div>
                <div className="feature-name">Smart Coach Matching</div>
                <div className="feature-desc">AI finds your perfect coach</div>
              </div>
            </div>
            <div className="feature-item">
              <div className="feature-check">✓</div>
              <div>
                <div className="feature-name">Track Your Progress</div>
                <div className="feature-desc">Analytics and insights</div>
              </div>
            </div>
          </div>

          <div className="stats-row">
            <div className="stat-item">
              <div className="stat-value">200+</div>
              <div className="stat-label">Active Students</div>
            </div>
            <div className="stat-divider"></div>
            <div className="stat-item">
              <div className="stat-value">15</div>
              <div className="stat-label">Expert Coaches</div>
            </div>
            <div className="stat-divider"></div>
            <div className="stat-item">
              <div className="stat-value">5</div>
              <div className="stat-label">Premium Courts</div>
            </div>
          </div>
        </div>

        {/* Decorative Elements */}
        <div className="decoration decoration-1"></div>
        <div className="decoration decoration-2"></div>
        <div className="decoration decoration-3"></div>
      </div>
    </div>
  );
}

export default Register;