/**
 * Permission levels for different admin actions
 */
export const PERMISSIONS = {
  USER_MANAGEMENT: 'user_management',
  MEETING_MANAGEMENT: 'meeting_management',
  AUDIT_LOG: 'audit_log',
  SYSTEM_SETTINGS: 'system_settings',
  EXPORT_REPORTS: 'export_reports',
};

/**
 * Role definitions with their permissions
 */
export const ROLES = {
  ADMIN: {
    name: 'Administrator',
    permissions: [
      PERMISSIONS.USER_MANAGEMENT,
      PERMISSIONS.MEETING_MANAGEMENT,
      PERMISSIONS.AUDIT_LOG,
      PERMISSIONS.SYSTEM_SETTINGS,
      PERMISSIONS.EXPORT_REPORTS,
    ],
  },
  MANAGER: {
    name: 'Manager',
    permissions: [
      PERMISSIONS.USER_MANAGEMENT,
      PERMISSIONS.MEETING_MANAGEMENT,
      PERMISSIONS.AUDIT_LOG,
      PERMISSIONS.EXPORT_REPORTS,
    ],
  },
  VIEWER: {
    name: 'Viewer',
    permissions: [
      PERMISSIONS.MEETING_MANAGEMENT,
      PERMISSIONS.AUDIT_LOG,
    ],
  },
};

/**
 * Check if user has required permission
 * @param {Object} user - User object with role
 * @param {string} permission - Permission to check
 * @returns {boolean} True if user has permission
 */
export const hasPermission = (user, permission) => {
  if (!user || !user.role) return false;
  
  const role = ROLES[user.role];
  if (!role) return false;
  
  return role.permissions.includes(permission);
};

/**
 * Check if user has any of the required permissions
 * @param {Object} user - User object with role
 * @param {Array} permissions - Array of permissions to check
 * @returns {boolean} True if user has at least one permission
 */
export const hasAnyPermission = (user, permissions) => {
  if (!user || !user.role) return false;
  
  const role = ROLES[user.role];
  if (!role) return false;
  
  return permissions.some(permission => role.permissions.includes(permission));
};