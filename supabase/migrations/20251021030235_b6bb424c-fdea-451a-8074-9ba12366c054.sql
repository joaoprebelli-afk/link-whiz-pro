-- Update slug constraint to allow dots and underscores and enforce length 3-30
ALTER TABLE public.links DROP CONSTRAINT IF EXISTS slug_format_check;

ALTER TABLE public.links
ADD CONSTRAINT slug_format_check
CHECK (slug ~ '^[a-z0-9._-]{3,30}$');