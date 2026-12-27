import React, { useState } from 'react';
import { useApi } from '../hooks/useApi';
import './ExportButton.css';

const ExportButton = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  
  const { apiCall } = useApi();
  
  const handleExport = async () => {
    if (!startDate || !endDate) {
      setError('Please select both start and end dates');
      return;
    }
    
    setLoading(true);
    setError('');
    
    try {
      // First, get the CSV data
      const response = await apiCall(`/admin/reports/usage?startDate=${startDate}&endDate=${endDate}`, {
        method: 'GET',
        headers: {
          'Accept': 'text/csv'
        }
      });
      
      // Create a blob and download it
      const blob = new Blob([response.data], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `kalandurai_usage_report_${startDate}_to_${endDate}.csv`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (err) {
      setError('Failed to export report');
      console.error('Error exporting report:', err);
    } finally {
      setLoading(false);
    }
  };
  
  return (
    <div className="export-button">
      <h3>Export Usage Report</h3>
      <div className="export-controls">
        <input
          type="date"
          value={startDate}
          onChange={(e) => setStartDate(e.target.value)}
          className="date-input"
        />
        
        <input
          type="date"
          value={endDate}
          onChange={(e) => setEndDate(e.target.value)}
          className="date-input"
        />
        
        <button 
          onClick={handleExport}
          disabled={loading}
          className="export-btn"
        >
          {loading ? 'Exporting...' : 'Export CSV'}
        </button>
      </div>
      
      {error && <div className="error-message">{error}</div>}
    </div>
  );
};

export default ExportButton;