-- Seed data for default user roles

-- Insert default roles if they don't exist
INSERT INTO roles (name, description) VALUES 
    ('admin', 'Administrator with full access'),
    ('host', 'Meeting host with management privileges'),
    ('participant', 'Regular meeting participant')
ON CONFLICT (name) DO NOTHING;