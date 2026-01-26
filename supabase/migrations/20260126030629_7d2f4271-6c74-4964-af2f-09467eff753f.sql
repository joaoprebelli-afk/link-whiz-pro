-- Add last_contacted_at column for tracking contact history
ALTER TABLE leads 
ADD COLUMN IF NOT EXISTS last_contacted_at TIMESTAMPTZ;

-- Populate existing leads with created_at as initial value
UPDATE leads 
SET last_contacted_at = created_at 
WHERE last_contacted_at IS NULL;