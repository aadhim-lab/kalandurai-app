import React, { useState, useEffect } from 'react';
import { useApi } from '../hooks/useApi';
import './Dashboard.css';

const Dashboard = () => {
  const [stats, setStats] = useState({
    totalMeetings: 0,
    liveMeetings: 0,
    totalUsers: 0,
    activeUsers: 0
  });
  
  const [recentMeetings, setRecentMeetings] = useState([]);
  const [loading, setLoading] = useState(true);
  
  const { apiCall } = useApi();
  
  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        // Fetch meeting statistics
        const meetingsResponse = await apiCall('/admin/meetings');
        const usersResponse = await apiCall('/admin/users');
        
        const liveMeetings = meetingsResponse.data.filter(meeting => meeting.status === 'live').length;
        
        setStats({
          totalMeetings: meetingsResponse.data.length,
          liveMeetings,
          totalUsers: usersResponse.data.length,
          activeUsers: usersResponse.data.filter(user => user.is_active).length
        });
        
        // Get recent meetings (last 5)
        setRecentMeetings(meetingsResponse.data.slice(0, 5));
      } catch (error) {
        console.error('Error fetching dashboard data:', error);
      } finally {
        setLoading(false);
      }
    };
    
    fetchDashboardData();
  }, [apiCall]);
  
  if (loading) {
    return <div className="dashboard-loading">Loading dashboard...</div>;
  }
  
  return (
    <div className="dashboard">
      <h1>Admin Dashboard</h1>
      
      <div className="stats-grid">
        <div className="stat-card">
          <h3>Total Meetings</h3>
          <p className="stat-value">{stats.totalMeetings}</p>
        </div>
        
        <div className="stat-card">
          <h3>Live Meetings</h3>
          <p className="stat-value">{stats.liveMeetings}</p>
        </div>
        
        <div className="stat-card">
          <h3>Total Users</h3>
          <p className="stat-value">{stats.totalUsers}</p>
        </div>
        
        <div className="stat-card">
          <h3>Active Users</h3>
          <p className="stat-value">{stats.activeUsers}</p>
        </div>
      </div>
      
      <div className="recent-activity">
        <h2>Recent Meetings</h2>
        {recentMeetings.length > 0 ? (
          <table className="meetings-table">
            <thead>
              <tr>
                <th>Title</th>
                <th>Host</th>
                <th>Status</th>
                <th>Scheduled Start</th>
              </tr>
            </thead>
            <tbody>
              {recentMeetings.map(meeting => (
                <tr key={meeting.id}>
                  <td>{meeting.title}</td>
                  <td>{meeting.host_first_name} {meeting.host_last_name}</td>
                  <td>
                    <span className={`status-badge ${meeting.status}`}>
                      {meeting.status}
                    </span>
                  </td>
                  <td>{new Date(meeting.scheduled_start).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p>No recent meetings found.</p>
        )}
      </div>
    </div>
  );
};

export default Dashboard;