import { apiCall } from './api';

/**
 * Login user with email and password
 * @param {string} email - User email
 * @param {string} password - User password
 * @param {string} mfaCode - Optional MFA code
 * @returns {Object} Authentication response
 */
export const login = async (email, password, mfaCode = null) => {
  try {
    const response = await apiCall('/auth/login', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      data: {
        email,
        password,
        mfaCode,
      },
    });
    
    // Store token in localStorage
    if (response.data.token) {
      localStorage.setItem('authToken', response.data.token);
    }
    
    return response.data;
  } catch (error) {
    throw error;
  }
};

/**
 * Logout user
 */
export const logout = () => {
  localStorage.removeItem('authToken');
  window.location.href = '/login';
};

/**
 * Get current user profile
 * @returns {Object} User profile
 */
export const getProfile = async () => {
  try {
    const response = await apiCall('/auth/profile');
    return response.data;
  } catch (error) {
    throw error;
  }
};

/**
 * Send MFA setup request
 * @param {string} email - User email
 * @returns {Object} MFA setup response
 */
export const setupMfa = async (email) => {
  try {
    const response = await apiCall('/auth/mfa/setup', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      data: { email },
    });
    return response.data;
  } catch (error) {
    throw error;
  }
};

/**
 * Verify MFA code
 * @param {string} email - User email
 * @param {string} code - MFA verification code
 * @returns {Object} Verification response
 */
export const verifyMfa = async (email, code) => {
  try {
    const response = await apiCall('/auth/mfa/verify', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      data: { email, code },
    });
    return response.data;
  } catch (error) {
    throw error;
  }
};