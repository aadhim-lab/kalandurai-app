import { useState, useCallback } from 'react';
import { apiCall } from '../services/api';

/**
 * Custom hook for making API calls with loading and error states
 * @param {Function} callback - Optional callback function to process response data
 * @returns {Object} API call results and state management
 */
export const useApi = (callback = null) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [data, setData] = useState(null);

  const execute = useCallback(async (url, options = {}) => {
    setLoading(true);
    setError(null);
    setData(null);

    try {
      const response = await apiCall(url, options);
      const result = callback ? callback(response.data) : response.data;
      setData(result);
      return result;
    } catch (err) {
      setError(err);
      throw err;
    } finally {
      setLoading(false);
    }
  }, [callback]);

  const reset = useCallback(() => {
    setLoading(false);
    setError(null);
    setData(null);
  }, []);

  return {
    execute,
    loading,
    error,
    data,
    reset,
  };
};