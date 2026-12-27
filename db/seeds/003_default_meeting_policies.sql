-- Seed data: Default meeting policies
-- This file inserts default meeting policies into the meeting_policies table

-- Insert default meeting policies if they don't already exist
INSERT INTO meeting_policies (name, description, default_value) VALUES 
    ('mute_on_entry', 'Mute participants when they join the meeting', TRUE),
    ('lock_meeting', 'Lock the meeting to prevent new participants from joining', FALSE),
    ('record_meeting', 'Record the meeting for later playback', FALSE),
    ('allow_screen_share', 'Allow participants to share their screen', TRUE),
    ('allow_chat', 'Allow in-meeting chat functionality', TRUE)
ON CONFLICT (name) DO NOTHING;