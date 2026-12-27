import React, { useState, useEffect } from 'react';
import { useApi } from '../hooks/useApi';
import './AuditLog.css';

const AuditLog = () => {
  const [auditLogs, setAuditLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filters, setFilters] = useState({
    userId: '',
    action: '',
    startDate: '',
    endDate: ''
  });
  
  const { apiCall } = useApi();
  
  useEffect(() => {
    const fetchAuditLogs = async () => {
      try {
        setLoading(true);
        const response = await apiCall('/admin/audit');
        setAuditLogs(response.data);
      } catch (err) {
        setError('Failed to fetch audit logs');
        console.error('Error fetching audit logs:', err);
      } finally {
        setLoading(false);
      }
    };
    
    fetchAuditLogs();
  }, [apiCall]);
  
  const handleFilterChange = (field, value) => {
    setFilters(prev => ({ ...prev, [field]: value }));
  };
  
  const applyFilters = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      
      if (filters.userId) params.append('userId', filters.userId);
      if (filters.action) params.append('action', filters.action);
      if (filters.startDate) params.append('startDate', filters.startDate);
      if (filters.endDate) params.append('endDate', filters.endDate);
      
      const response = await apiCall(`/admin/audit?${params.toString()}`);
      setAuditLogs(response.data);
    } catch (err) {
      setError('Failed to apply filters');
      console.error('Error applying filters:', err);
    } finally {
      setLoading(false);
    }
  };
  
  const clearFilters = () => {
    setFilters({ userId: '', action: '', startDate: '', endDate: '' });
    // Re-fetch all logs
    const fetchAuditLogs = async () => {
      try {
        setLoading(true);
        const response = await apiCall('/admin/audit');
        setAuditLogs(response.data);
      } catch (err) {
        setError('Failed to fetch audit logs');
        console.error('Error fetching audit logs:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchAuditLogs();
  };
  
  const formatTimestamp = (timestamp) => {
    if (!timestamp) return 'N/A';
    return new Date(timestamp).toLocaleString();
  };
  
  if (loading) {
    return <div className="audit-log-loading">Loading audit logs...</div>;
  }
  
  return (
    <div className="audit-log">
      <h1>Audit Log</h1>
      
      {error && <div className="error-message">{error}</div>}
      
      <div className="filters-section">
        <h3>Filter Logs</h3>
        <div className="filter-row">
          <input
            type="text"
            placeholder="User ID"
            value={filters.userId}
            onChange={(e) => handleFilterChange('userId', e.target.value)}
            className="filter-input"
          />
          
          <input
            type="text"
            placeholder="Action"
            value={filters.action}
            onChange={(e) => handleFilterChange('action', e.target.value)}
            className="filter-input"
          />
          
          <input
            type="date"
            value={filters.startDate}
            onChange={(e) => handleFilterChange('startDate', e.target.value)}
            className="filter-input"
          />
          
          <input
            type="date"
            value={filters.endDate}
            onChange={(e) => handleFilterChange('endDate', e.target.value)}
            className="filter-input"
          />
          
          <button onClick={applyFilters} className="apply-filters-btn">Apply Filters</button>
          <button onClick={clearFilters} className="clear-filters-btn">Clear</button>
        </div>
      </div>
      
      <table className="audit-logs-table">
        <thead>
          <tr>
            <th>Timestamp</th>
            <th>User</th>
            <th>Action</th>
            <th>Details</th>
          </tr>
        </thead>
        <tbody>
          {auditLogs.length > 0 ? (
            auditLogs.map(log => (
              <tr key={log.id}>
                <td>{formatTimestamp(log.timestamp)}</td>
                <td>{log.user_email}</td>
                <td>{log.action}</td>
                <td>{log.details || 'N/A'}</td>
              </tr>
            ))
          ) : (
            <tr>
              <td colSpan="4" className="no-logs">No audit logs found</td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
};

export default AuditLog;