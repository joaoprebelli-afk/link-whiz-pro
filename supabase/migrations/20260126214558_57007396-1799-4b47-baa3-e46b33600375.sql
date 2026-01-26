-- Fix PII exposure: Remove public SELECT access to reviews table
-- The public_reviews view already exists and excludes sensitive fields (reviewer_email, reviewer_phone)
-- We need to restrict the base table so public can only access via the view

-- Drop the overly permissive policy that exposes PII
DROP POLICY IF EXISTS "Reviews aprovados são públicos" ON public.reviews;

-- Create a restrictive policy that only allows access via the secure view
-- The public_reviews view is SECURITY INVOKER, so it respects RLS
-- We allow public SELECT only on the view, not the base table
-- Corretores still have full access to their own reviews via existing policy