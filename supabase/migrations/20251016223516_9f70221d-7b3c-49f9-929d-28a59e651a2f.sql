-- Update function to set search_path for security
CREATE OR REPLACE FUNCTION public.normalize_phone_number()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Remove all non-digit characters from phone_number
  NEW.phone_number := regexp_replace(NEW.phone_number, '[^0-9]', '', 'g');
  RETURN NEW;
END;
$$;