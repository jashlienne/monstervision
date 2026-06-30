import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import './Auth.css';

function Login() {
  const navigate = useNavigate();
  const { login, user } = useAuth();
  
  const [formData, setFormData] = useState({
    email: '',
    password: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const { email, password } = formData;

  // Handle redirect after successful login based on user role
  useEffect(() => {
    if (user) {
      if (user.role === 'admin') {
        navigate('/admin/dashboard');
      } else {
        navigate('/dashboard');
      }
    }
  }, [user, navigate]);

  const onChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const result = await login({ email, password });
      
      if (!result.success) {
        setError(result.message);
      }
      // If success, useEffect will handle the redirect based on user.role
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
            <h1 className="auth-title">Welcome Back</h1>
            <p className="auth-subtitle">Enter your credentials to access your account</p>
          </div>

          {/* Error Message */}
          {error && (
            <div className="error-alert">
              <span className="error-icon">⚠️</span>
              <span>{error}</span>
            </div>
          )}

          {/* Login Form */}
          <form onSubmit={onSubmit} className="auth-form">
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
                  placeholder="Enter your password"
                  className="form-input"
                  required
                  disabled={loading}
                />
              </div>
            </div>

            <div className="form-options">
              <label className="checkbox-label">
                <input type="checkbox" className="checkbox" />
                <span>Remember me</span>
              </label>
              <a href="/forgot-password" className="link-primary">
                Forgot password?
              </a>
            </div>

            <button 
              type="submit" 
              className="btn-submit"
              disabled={loading}
            >
              {loading ? (
                <>
                  <span className="spinner"></span>
                  Signing in...
                </>
              ) : (
                <>
                  Sign In
                  <span className="arrow-right">→</span>
                </>
              )}
            </button>
          </form>

          {/* Sign Up Link */}
          <div className="auth-footer">
            <p className="footer-text">
              Don't have an account?{' '}
              <button 
                className="link-button"
                onClick={() => navigate('/register')}
              >
                Sign up for free
              </button>
            </p>
          </div>

          {/* Demo Credentials */}
          <div className="demo-notice">
            <p className="demo-title">🎯 Demo Credentials</p>
            <p className="demo-text">Email: demo@monstertenniskl.com</p>
            <p className="demo-text">Password: demo123</p>
          </div>
        </div>
      </div>

      {/* Right Side - Image/Illustration */}
      <div className="auth-right">
        <div className="auth-right-content">
          <div className="feature-badge">
            <span className="badge-icon">🏆</span>
            <span>Monster Tennis Academy</span>
          </div>
          
          <h2 className="right-title">
            Your Path to Tennis Excellence
          </h2>
          <p className="right-subtitle">
            World-class coaching, flexible scheduling, and proven results for players of all levels
          </p>

          <div className="feature-list">
            <div className="feature-item">
              <div className="feature-check">✓</div>
              <div>
                <div className="feature-name">Expert Coaches</div>
                <div className="feature-desc">Certified professionals with proven track records</div>
              </div>
            </div>
            <div className="feature-item">
              <div className="feature-check">✓</div>
              <div>
                <div className="feature-name">Flexible Scheduling</div>
                <div className="feature-desc">Monday-Saturday sessions at your convenience</div>
              </div>
            </div>
            <div className="feature-item">
              <div className="feature-check">✓</div>
              <div>
                <div className="feature-name">Progress Tracking</div>
                <div className="feature-desc">Monitor your improvement with detailed analytics</div>
              </div>
            </div>
          </div>

          <div className="stats-row">
            <div className="stat-item">
              <div className="stat-value">200+</div>
              <div className="stat-label">Students</div>
            </div>
            <div className="stat-divider"></div>
            <div className="stat-item">
              <div className="stat-value">15</div>
              <div className="stat-label">Top Coaches</div>
            </div>
            <div className="stat-divider"></div>
            <div className="stat-item">
              <div className="stat-value">4.9/5</div>
              <div className="stat-label">Rated</div>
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

export default Login;