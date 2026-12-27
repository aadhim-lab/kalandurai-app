import React, { useState, useEffect } from 'react';
import { useApi } from '../hooks/useApi';
import './UserManagement.css';

const UserManagement = () => {
  const [users, setUsers] = useState([]);
  const [filteredUsers, setFilteredUsers] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  const { apiCall } = useApi();
  
  useEffect(() => {
    const fetchUsers = async () => {
      try {
        const response = await apiCall('/admin/users');
        setUsers(response.data);
        setFilteredUsers(response.data);
      } catch (err) {
        setError('Failed to fetch users');
        console.error('Error fetching users:', err);
      } finally {
        setLoading(false);
      }
    };
    
    fetchUsers();
  }, [apiCall]);
  
  useEffect(() => {
    let filtered = users;
    
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter(user => 
        user.email.toLowerCase().includes(term) ||
        user.first_name.toLowerCase().includes(term) ||
        user.last_name.toLowerCase().includes(term)
      );
    }
    
    if (roleFilter !== 'all') {
      filtered = filtered.filter(user => user.role_name === roleFilter);
    }
    
    setFilteredUsers(filtered);
  }, [searchTerm, roleFilter, users]);
  
  const handleRoleChange = async (userId, newRole) => {
    try {
      await apiCall(`/admin/users/${userId}/role`, 'PUT', { roleId: newRole });
      // Update local state
      setUsers(users.map(user => 
        user.id === userId ? { ...user, role_name: newRole } : user
      ));
    } catch (err) {
      console.error('Error updating user role:', err);
      setError('Failed to update user role');
    }
  };
  
  const handleToggleUser = async (userId, isActive) => {
    try {
      await apiCall(`/admin/users/${userId}/${isActive ? 'deactivate' : 'activate'}`, 'PUT');
      // Update local state
      setUsers(users.map(user => 
        user.id === userId ? { ...user, is_active: !isActive } : user
      ));
    } catch (err) {
      console.error('Error updating user status:', err);
      setError('Failed to update user status');
    }
  };
  
  const getUniqueRoles = () => {
    const roles = [...new Set(users.map(user => user.role_name))];
    return ['all', ...roles];
  };
  
  if (loading) {
    return <div className="users-loading">Loading users...</div>;
  }
  
  return (
    <div className="user-management">
      <h1>User Management</h1>
      
      {error && <div className="error-message">{error}</div>}
      
      <div className="users-filters">
        <input
          type="text"
          placeholder="Search users..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="search-input"
        />
        
        <select
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          className="role-filter"
        >
          {getUniqueRoles().map(role => (
            <option key={role} value={role}>
              {role === 'all' ? 'All Roles' : role}
            </option>
          ))}
        </select>
      </div>
      
      <table className="users-table">
        <thead>
          <tr>
            <th>Email</th>
            <th>Name</th>
            <th>Role</th>
            <th>Status</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {filteredUsers.length > 0 ? (
            filteredUsers.map(user => (
              <tr key={user.id}>
                <td>{user.email}</td>
                <td>{user.first_name} {user.last_name}</td>
                <td>
                  <select
                    value={user.role_name}
                    onChange={(e) => handleRoleChange(user.id, e.target.value)}
                    disabled={user.role_name === 'admin'}
                  >
                    <option value="user">User</option>
                    <option value="host">Host</option>
                    <option value="admin">Admin</option>
                  </select>
                </td>
                <td>
                  <span className={`status-badge ${user.is_active ? 'active' : 'inactive'}`}>
                    {user.is_active ? 'Active' : 'Inactive'}
                  </span>
                </td>
                <td>
                  <button
                    onClick={() => handleToggleUser(user.id, user.is_active)}
                    className={`toggle-button ${user.is_active ? 'deactivate' : 'activate'}`}
                  >
                    {user.is_active ? 'Deactivate' : 'Activate'}
                  </button>
                </td>
              </tr>
            ))
          ) : (
            <tr>
              <td colSpan="5" className="no-users">No users found</td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
};

export default UserManagement;
