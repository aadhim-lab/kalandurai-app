-- Migration: Create usage reports table
--
-- This migration creates a table for storing meeting analytics and statistics

-- Create usage_reports table
CREATE TABLE IF NOT EXISTS usage_reports (
    id SERIAL PRIMARY KEY,
    meeting_id INTEGER REFERENCES meetings(id) ON DELETE CASCADE,
    total_participants INTEGER DEFAULT 0,
    avg_duration INTERVAL,
    peak_participants INTEGER DEFAULT 0,
    meeting_start_time TIMESTAMP,
    meeting_end_time TIMESTAMP,
    host_id INTEGER REFERENCES users(id),
    report_period DATE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Add indexes for performance
CREATE INDEX idx_usage_reports_meeting_id ON usage_reports(meeting_id);
CREATE INDEX idx_usage_reports_host_id ON usage_reports(host_id);
CREATE INDEX idx_usage_reports_report_period ON usage_reports(report_period);
CREATE INDEX idx_usage_reports_meeting_start_time ON usage_reports(meeting_start_time);
