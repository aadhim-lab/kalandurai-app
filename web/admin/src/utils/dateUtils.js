/**
 * Format date to readable string
 * @param {Date|string} date - Date to format
 * @returns {string} Formatted date string
 */
export const formatDate = (date) => {
  if (!date) return '';
  
  const d = new Date(date);
  return d.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

/**
 * Format meeting duration in minutes to readable string
 * @param {number} minutes - Duration in minutes
 * @returns {string} Formatted duration string
 */
export const formatDuration = (minutes) => {
  if (!minutes || minutes <= 0) return '0 min';
  
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  
  if (hours > 0) {
    return `${hours}h ${mins}m`;
  }
  
  return `${mins} min`;
};

/**
 * Calculate meeting duration in minutes
 * @param {Date} start - Meeting start time
 * @param {Date} end - Meeting end time
 * @returns {number} Duration in minutes
 */
export const calculateDuration = (start, end) => {
  if (!start || !end) return 0;
  
  const startTime = new Date(start);
  const endTime = new Date(end);
  
  const diffMs = endTime - startTime;
  const diffMins = Math.floor(diffMs / 60000);
  
  return diffMins > 0 ? diffMins : 0;
};

/**
 * Format date for display in meeting lists
 * @param {Date|string} date - Date to format
 * @returns {string} Formatted date string
 */
export const formatMeetingDate = (date) => {
  if (!date) return '';
  
  const d = new Date(date);
  const now = new Date();
  
  // If today, show time only
  if (d.toDateString() === now.toDateString()) {
    return d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
  }
  
  // Otherwise show date and time
  return d.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};