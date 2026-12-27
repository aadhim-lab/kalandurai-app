-- Sample user data for testing and development

-- Insert sample users
INSERT INTO users (email, password_hash, first_name, last_name, role_id, is_active, mfa_enabled) VALUES 
    ('admin@kalandurai.com', '$2b$10$example_hash_for_admin', 'Admin', 'User', 1, TRUE, FALSE),
    ('host@kalandurai.com', '$2b$10$example_hash_for_host', 'Meeting', 'Host', 2, TRUE, TRUE),
    ('participant1@kalandurai.com', '$2b$10$example_hash_for_participant1', 'Participant', 'One', 3, TRUE, FALSE),
    ('participant2@kalandurai.com', '$2b$10$example_hash_for_participant2', 'Participant', 'Two', 3, TRUE, FALSE),
    ('participant3@kalandurai.com', '$2b$10$example_hash_for_participant3', 'Participant', 'Three', 3, TRUE, TRUE)
ON CONFLICT (email) DO NOTHING;