-- Migration: Add participant roles
--
-- This migration adds participant roles to distinguish between hosts, participants, and guests

-- Add role column to participants table
ALTER TABLE participants 
ADD COLUMN IF NOT EXISTS role VARCHAR(20) DEFAULT 'participant' CHECK (role IN ('host', 'participant', 'guest'));

-- Add indexes for performance
CREATE INDEX idx_participants_role ON participants(role);

-- Update existing participants to have default role
UPDATE participants 
SET role = 'participant'
WHERE role IS NULL;