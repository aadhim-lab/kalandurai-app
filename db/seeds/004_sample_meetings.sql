-- Seed data: Sample meetings
-- This file inserts sample meeting data for testing and demonstration

-- Insert sample meetings if they don't already exist
INSERT INTO meetings (title, meeting_id, passcode, host_id, scheduled_start, scheduled_end, actual_start, actual_end, is_locked, is_recorded) VALUES 
    ('Team Standup', 'TEAM-001', 'pass123', 1, CURRENT_TIMESTAMP + INTERVAL '1 hour', CURRENT_TIMESTAMP + INTERVAL '2 hours', NULL, NULL, FALSE, FALSE),
    ('Project Review', 'PROJ-001', 'proj456', 2, CURRENT_TIMESTAMP + INTERVAL '3 hours', CURRENT_TIMESTAMP + INTERVAL '4 hours', NULL, NULL, TRUE, TRUE),
    ('Client Presentation', 'CLIENT-001', 'client789', 1, CURRENT_TIMESTAMP + INTERVAL '5 hours', CURRENT_TIMESTAMP + INTERVAL '6 hours', NULL, NULL, FALSE, FALSE)
ON CONFLICT (meeting_id) DO NOTHING;