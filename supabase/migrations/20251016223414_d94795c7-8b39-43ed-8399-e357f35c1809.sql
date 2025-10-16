-- Create function to normalize phone numbers (remove all non-digit characters)
CREATE OR REPLACE FUNCTION public.normalize_phone_number()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  -- Remove all non-digit characters from phone_number
  NEW.phone_number := regexp_replace(NEW.phone_number, '[^0-9]', '', 'g');
  RETURN NEW;
END;
$$;

-- Create trigger to normalize phone_number before insert or update
CREATE TRIGGER normalize_phone_number_trigger
BEFORE INSERT OR UPDATE ON public.links
FOR EACH ROW
EXECUTE FUNCTION public.normalize_phone_number();