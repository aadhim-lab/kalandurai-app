-- Migration: Add meeting duration index
--
-- This migration adds an index on meeting duration for faster query performance

-- Create a computed column for meeting duration if it doesn't exist
-- Note: PostgreSQL doesn't support generated columns with expressions directly in ALTER TABLE
-- So we'll create the index on the existing timestamp columns to calculate duration

-- Add index on actual_start and actual_end for duration-based queries
CREATE INDEX idx_meetings_actual_start_actual_end ON meetings(actual_start, actual_end);

-- For better performance on duration calculations, we can also add a composite index
-- on scheduled_start and scheduled_end if those are used for duration queries
CREATE INDEX idx_meetings_scheduled_start_scheduled_end ON meetings(scheduled_start, scheduled_end);
