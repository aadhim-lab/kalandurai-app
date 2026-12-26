-- Migration: Create meeting invites table
--
-- This migration creates a table for tracking invite links and expiration

-- Create meeting_invites table
CREATE TABLE IF NOT EXISTS meeting_invites (
    id SERIAL PRIMARY KEY,
    meeting_id INTEGER REFERENCES meetings(id) ON DELETE CASCADE,
    invite_token VARCHAR(255) UNIQUE NOT NULL,
    created_by INTEGER REFERENCES users(id) NOT NULL,
    expires_at TIMESTAMP NOT NULL,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    -- Optional: Track how many times the invite was used
    usage_count INTEGER DEFAULT 0,
    max_uses INTEGER, -- NULL means unlimited
    -- Optional: Restrict to specific roles
    allowed_roles VARCHAR(20)[] DEFAULT ARRAY['participant']
);

-- Add indexes for performance
CREATE INDEX idx_meeting_invites_meeting_id ON meeting_invites(meeting_id);
CREATE INDEX idx_meeting_invites_invite_token ON meeting_invites(invite_token);
CREATE INDEX idx_meeting_invites_created_by ON meeting_invites(created_by);
CREATE INDEX idx_meeting_invites_expires_at ON meeting_invites(expires_at);
CREATE INDEX idx_meeting_invites_is_active ON meeting_invites(is_active);

-- Add a trigger to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_meeting_invite_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_meeting_invite_updated_at
    BEFORE UPDATE ON meeting_invites
    FOR EACH ROW
    EXECUTE FUNCTION update_meeting_invite_updated_at();