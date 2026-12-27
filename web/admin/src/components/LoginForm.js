import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import api from '../services/api';
import './LoginForm.css';

const LoginForm = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [mfaCode, setMfaCode] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [showMfa, setShowMfa] = useState(false);
  
  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useAuth();
  
  const from = location.state?.from?.pathname || '/';
  
  const validateEmail = (email) => {
    const re = /^[^\s@]+@[^[\s@]+\.[^\s@]+$/;
    return re.test(email);
  };
  
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);
    
    if (!validateEmail(email)) {
      setError('Please enter a valid email address');
      setIsLoading(false);
      return;
    }
    
    if (password.length < 6) {
      setError('Password must be at least 6 characters');
      setIsLoading(false);
      return;
    }
    
    try {
      const response = await api.post('/auth/login', {
        email,
        password,
        mfaCode: showMfa ? mfaCode : undefined
      });
      
      const { token, user } = response.data;
      
      login(token, user);
      navigate(from, { replace: true });
    } catch (err) {
      if (err.response?.data?.message === 'MFA_REQUIRED') {
        setShowMfa(true);
      } else {
        setError(err.response?.data?.message || 'Login failed');
      }
    } finally {
      setIsLoading(false);
    }
  };
  
  const handleMfaSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);
    
    if (!mfaCode.trim()) {
      setError('Please enter your MFA code');
      setIsLoading(false);
      return;
    }
    
    try {
      const response = await api.post('/auth/login', {
        email,
        password,
        mfaCode
      });
      
      const { token, user } = response.data;
      
      login(token, user);
      navigate(from, { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || 'MFA verification failed');
    } finally {
      setIsLoading(false);
    }
  };
  
  return (
    <div className="login-container">
      <div className="login-form">
        <h2>Admin Login</h2>
        {error && <div className="error-message">{error}</div>}
        
        <form onSubmit={showMfa ? handleMfaSubmit : handleSubmit}>
          <div className="form-group">
            <label htmlFor="email">Email</label>
            <input
              type="email"
              id="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              disabled={isLoading}
            />
          </div>
          
          <div className="form-group">
            <label htmlFor="password">Password</label>
            <input
              type="password"
              id="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              disabled={isLoading || showMfa}
            />
          </div>
          
          {showMfa && (
            <div className="form-group">
              <label htmlFor="mfaCode">MFA Code</label>
              <input
                type="text"
                id="mfaCode"
                value={mfaCode}
                onChange={(e) => setMfaCode(e.target.value)}
                required
                disabled={isLoading}
                placeholder="Enter 6-digit code from your authenticator app"
              />
            </div>
          )}
          
          <button type="submit" disabled={isLoading} className="login-button">
            {isLoading ? 'Logging in...' : showMfa ? 'Verify MFA' : 'Login'}
          </button>
        </form>
        
        <div className="login-footer">
          <p>Need help? Contact support</p>
        </div>
      </div>
    </div>
  );
};

export default LoginForm;
