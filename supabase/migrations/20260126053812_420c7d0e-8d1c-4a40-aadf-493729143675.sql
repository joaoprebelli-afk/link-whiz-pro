-- PART 1: Auto-cleanup expired review links

-- Add column to mark auto-deleted links
ALTER TABLE review_links 
ADD COLUMN IF NOT EXISTS auto_deleted_at TIMESTAMPTZ;

-- Create index for performance on cleanup queries
CREATE INDEX IF NOT EXISTS idx_review_links_expired 
ON review_links(expires_at, auto_deleted_at) 
WHERE auto_deleted_at IS NULL;

-- Comment for documentation
COMMENT ON COLUMN review_links.auto_deleted_at IS 
'Date when the link was auto-deleted (7 days after expiration). NULL = still visible.';

-- Function to mark links expired 7+ days ago as deleted
CREATE OR REPLACE FUNCTION auto_delete_expired_review_links()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE review_links
  SET auto_deleted_at = NOW()
  WHERE 
    expires_at < (NOW() - INTERVAL '7 days')
    AND auto_deleted_at IS NULL;
END;
$$;

COMMENT ON FUNCTION auto_delete_expired_review_links() IS 
'Auto-deletes review links expired more than 7 days ago';

-- PART 2: Dismissible profile completion banner

-- Add column to track if profile complete banner was dismissed
ALTER TABLE profiles 
ADD COLUMN IF NOT EXISTS profile_completion_dismissed_at TIMESTAMPTZ;

COMMENT ON COLUMN profiles.profile_completion_dismissed_at IS 
'Date when the user dismissed the 100% complete banner. Used to never show it again.';