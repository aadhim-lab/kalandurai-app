-- Migration: Add meeting policies
--
-- This migration adds a table for storing configurable meeting policies

-- Create meeting_policies table
CREATE TABLE IF NOT EXISTS meeting_policies (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) UNIQUE NOT NULL,
    description TEXT,
    default_value BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create meeting_policy_settings table to store per-meeting policy settings
CREATE TABLE IF NOT EXISTS meeting_policy_settings (
    id SERIAL PRIMARY KEY,
    meeting_id INTEGER REFERENCES meetings(id) ON DELETE CASCADE,
    policy_id INTEGER REFERENCES meeting_policies(id) ON DELETE CASCADE,
    value BOOLEAN NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(meeting_id, policy_id)
);

-- Add indexes for performance
CREATE INDEX idx_meeting_policy_settings_meeting_id ON meeting_policy_settings(meeting_id);
CREATE INDEX idx_meeting_policy_settings_policy_id ON meeting_policy_settings(policy_id);

-- Insert default meeting policies
INSERT INTO meeting_policies (name, description, default_value) VALUES 
    ('mute_on_entry', 'Mute participants when they join the meeting', TRUE),
    ('lock_meeting', 'Lock the meeting to prevent new participants from joining', FALSE),
    ('record_meeting', 'Record the meeting for later playback', FALSE),
    ('allow_screen_share', 'Allow participants to share their screen', TRUE),
    ('allow_chat', 'Allow in-meeting chat functionality', TRUE);