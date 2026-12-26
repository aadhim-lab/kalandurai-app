-- Migration: Add GDPR compliance fields
--
-- This migration adds GDPR compliance fields to user table for data export and deletion tracking

-- Add GDPR compliance fields to users table
ALTER TABLE users 
ADD COLUMN IF NOT EXISTS gdpr_consent BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS gdpr_consent_date TIMESTAMP,
ADD COLUMN IF NOT EXISTS data_export_requested BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS data_deletion_requested BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS data_deletion_completed BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS last_data_export TIMESTAMP,
ADD COLUMN IF NOT EXISTS last_data_deletion TIMESTAMP;

-- Add indexes for performance
CREATE INDEX idx_users_gdpr_consent ON users(gdpr_consent);
CREATE INDEX idx_users_data_export_requested ON users(data_export_requested);
CREATE INDEX idx_users_data_deletion_requested ON users(data_deletion_requested);
CREATE INDEX idx_users_data_deletion_completed ON users(data_deletion_completed);

-- Add a trigger to automatically set consent date when consent is given
CREATE OR REPLACE FUNCTION update_gdpr_consent_date()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.gdpr_consent = TRUE AND OLD.gdpr_consent = FALSE THEN
        NEW.gdpr_consent_date = CURRENT_TIMESTAMP;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_gdpr_consent_date
    BEFORE UPDATE ON users
    FOR EACH ROW
    EXECUTE FUNCTION update_gdpr_consent_date();