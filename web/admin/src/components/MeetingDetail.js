import React, { useState, useEffect } from 'react';
import { useApi } from '../hooks/useApi';
import './MeetingDetail.css';

const MeetingDetail = ({ meetingId }) => {
  const [meeting, setMeeting] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [participants, setParticipants] = useState([]);
  const [actionLoading, setActionLoading] = useState(false);
  
  const { apiCall } = useApi();
  
  useEffect(() => {
    const fetchMeetingDetails = async () => {
      try {
        setLoading(true);
        const meetingResponse = await apiCall(`/admin/meetings/${meetingId}`);
        setMeeting(meetingResponse.data);
        
        const participantsResponse = await apiCall(`/admin/meetings/${meetingId}/participants`);
        setParticipants(participantsResponse.data);
      } catch (err) {
        setError('Failed to fetch meeting details');
        console.error('Error fetching meeting details:', err);
      } finally {
        setLoading(false);
      }
    };
    
    if (meetingId) {
      fetchMeetingDetails();
    }
  }, [meetingId, apiCall]);
  
  const handleMeetingAction = async (action, params = {}) => {
    if (!meeting) return;
    
    setActionLoading(true);
    try {
      await apiCall(`/admin/meetings/${meeting.id}/${action}`, {
        method: 'POST',
        body: JSON.stringify(params)
      });
      
      // Refresh meeting data
      const response = await apiCall(`/admin/meetings/${meetingId}`);
      setMeeting(response.data);
      
      // Show success message
      alert(`Meeting ${action} successful`);
    } catch (err) {
      console.error(`Error ${action} meeting:`, err);
      alert(`Failed to ${action} meeting`);
    } finally {
      setActionLoading(false);
    }
  };
  
  const formatDateTime = (dateString) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleString();
  };
  
  const getDuration = () => {
    if (!meeting?.actual_start || !meeting?.actual_end) return 'N/A';
    const duration = (new Date(meeting.actual_end) - new Date(meeting.actual_start)) / 60000;
    return `${Math.floor(duration)} minutes`;
  };
  
  if (loading) {
    return <div className="meeting-detail-loading">Loading meeting details...</div>;
  }
  
  if (error || !meeting) {
    return (
      <div className="meeting-detail-error">
        {error || 'Meeting not found'}
      </div>
    );
  }
  
  return (
    <div className="meeting-detail">
      <h1>Meeting Details</h1>
      
      <div className="meeting-header">
        <h2>{meeting.title}</h2>
        <span className={`status-badge ${meeting.status}`}>{meeting.status}</span>
      </div>
      
      <div className="meeting-info-grid">
        <div className="info-item">
          <label>Host:</label>
          <span>{meeting.host_first_name} {meeting.host_last_name}</span>
        </div>
        
        <div className="info-item">
          <label>Meeting ID:</label>
          <span>{meeting.meeting_id}</span>
        </div>
        
        <div className="info-item">
          <label>Scheduled Start:</label>
          <span>{formatDateTime(meeting.scheduled_start)}</span>
        </div>
        
        <div className="info-item">
          <label>Scheduled End:</label>
          <span>{formatDateTime(meeting.scheduled_end)}</span>
        </div>
        
        <div className="info-item">
          <label>Actual Start:</label>
          <span>{formatDateTime(meeting.actual_start)}</span>
        </div>
        
        <div className="info-item">
          <label>Actual End:</label>
          <span>{formatDateTime(meeting.actual_end)}</span>
        </div>
        
        <div className="info-item">
          <label>Duration:</label>
          <span>{getDuration()}</span>
        </div>
        
        <div className="info-item">
          <label>Participants:</label>
          <span>{participants.length}</span>
        </div>
        
        <div className="info-item">
          <label>Locked:</label>
          <span>{meeting.is_locked ? 'Yes' : 'No'}</span>
        </div>
        
        <div className="info-item">
          <label>Recorded:</label>
          <span>{meeting.is_recorded ? 'Yes' : 'No'}</span>
        </div>
      </div>
      
      <div className="meeting-actions">
        <h3>Actions</h3>
        {meeting.status === 'live' && (
          <button 
            onClick={() => handleMeetingAction('end')}
            disabled={actionLoading}
            className="end-meeting-btn"
          >
            End Meeting
          </button>
        )}
        
        {meeting.status === 'scheduled' && (
          <button 
            onClick={() => handleMeetingAction('start')}
            disabled={actionLoading}
            className="start-meeting-btn"
          >
            Start Meeting
          </button>
        )}
        
        {meeting.status === 'live' && (
          <button 
            onClick={() => handleMeetingAction('lock')}
            disabled={actionLoading}
            className="lock-meeting-btn"
          >
            Lock Meeting
          </button>
        )}
        
        {meeting.status === 'locked' && (
          <button 
            onClick={() => handleMeetingAction('unlock')}
            disabled={actionLoading}
            className="unlock-meeting-btn"
          >
            Unlock Meeting
          </button>
        )}
      </div>
      
      <div className="meeting-participants">
        <h3>Participants ({participants.length})</h3>
        {participants.length > 0 ? (
          <table className="participants-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Role</th>
                <th>Joined At</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {participants.map(participant => (
                <tr key={participant.id}>
                  <td>{participant.first_name} {participant.last_name}</td>
                  <td>{participant.email}</td>
                  <td>{participant.role}</td>
                  <td>{formatDateTime(participant.joined_at)}</td>
                  <td>
                    <button 
                      onClick={() => handleMeetingAction('remove-participant', { userId: participant.user_id })}
                      disabled={actionLoading}
                      className="remove-participant-btn"
                    >
                      Remove
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p>No participants in this meeting</p>
        )}
      </div>
    </div>
  );
};

export default MeetingDetail;