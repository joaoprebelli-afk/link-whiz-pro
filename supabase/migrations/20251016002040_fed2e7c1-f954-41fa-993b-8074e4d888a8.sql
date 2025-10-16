-- Add validation constraint to slug column to allow only lowercase letters, numbers, and hyphens
ALTER TABLE public.links 
ADD CONSTRAINT slug_format_check 
CHECK (slug ~ '^[a-z0-9-]+$');