import React, { useState, useEffect } from 'react';
import { useApi } from '../hooks/useApi';
import './MeetingList.css';

const MeetingList = () => {
  const [meetings, setMeetings] = useState([]);
  const [filteredMeetings, setFilteredMeetings] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  const { apiCall } = useApi();
  
  useEffect(() => {
    const fetchMeetings = async () => {
      try {
        const response = await apiCall('/admin/meetings');
        setMeetings(response.data);
        setFilteredMeetings(response.data);
      } catch (err) {
        setError('Failed to fetch meetings');
        console.error('Error fetching meetings:', err);
      } finally {
        setLoading(false);
      }
    };
    
    fetchMeetings();
  }, [apiCall]);
  
  useEffect(() => {
    let filtered = meetings;
    
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter(meeting => 
        meeting.title.toLowerCase().includes(term) ||
        meeting.host_first_name.toLowerCase().includes(term) ||
        meeting.host_last_name.toLowerCase().includes(term)
      );
    }
    
    if (statusFilter !== 'all') {
      filtered = filtered.filter(meeting => meeting.status === statusFilter);
    }
    
    setFilteredMeetings(filtered);
  }, [searchTerm, statusFilter, meetings]);
  
  const getStatusColor = (status) => {
    switch (status) {
      case 'live': return 'live';
      case 'completed': return 'completed';
      case 'scheduled': return 'scheduled';
      default: return 'default';
    }
  };
  
  const formatDateTime = (dateString) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleString();
  };
  
  if (loading) {
    return <div className="meetings-loading">Loading meetings...</div>;
  }
  
  return (
    <div className="meeting-list">
      <h1>Meeting Management</h1>
      
      {error && <div className="error-message">{error}</div>}
      
      <div className="meetings-filters">
        <input
          type="text"
          placeholder="Search meetings..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="search-input"
        />
        
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="status-filter"
        >
          <option value="all">All Statuses</option>
          <option value="scheduled">Scheduled</option>
          <option value="live">Live</option>
          <option value="completed">Completed</option>
        </select>
      </div>
      
      <table className="meetings-table">
        <thead>
          <tr>
            <th>Title</th>
            <th>Host</th>
            <th>Status</th>
            <th>Scheduled Start</th>
            <th>Actual Start</th>
            <th>Duration</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {filteredMeetings.length > 0 ? (
            filteredMeetings.map(meeting => (
              <tr key={meeting.id}>
                <td>{meeting.title}</td>
                <td>{meeting.host_first_name} {meeting.host_last_name}</td>
                <td>
                  <span className={`status-badge ${getStatusColor(meeting.status)}`}>
                    {meeting.status}
                  </span>
                </td>
                <td>{formatDateTime(meeting.scheduled_start)}</td>
                <td>{formatDateTime(meeting.actual_start)}</td>
                <td>
                  {meeting.actual_end && meeting.actual_start ? (
                    `${Math.floor((new Date(meeting.actual_end) - new Date(meeting.actual_start)) / 60000)} min`
                  ) : (
                    'N/A'
                  )}
                </td>
                <td>
                  <button 
                    className="detail-button"
                    onClick={() => window.location.href = `/admin/meetings/${meeting.id}`}
                  >
                    View Details
                  </button>
                </td>
              </tr>
            ))
          ) : (
            <tr>
              <td colSpan="7" className="no-meetings">No meetings found</td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
};

export default MeetingList;
