-- Fix normalize_phone_number trigger function to handle current schema columns
-- It should normalize whatsapp_number in links/profiles and telefone in leads
CREATE OR REPLACE FUNCTION public.normalize_phone_number()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Normalize depending on target table
  IF TG_TABLE_NAME = 'links' THEN
    IF NEW.whatsapp_number IS NOT NULL THEN
      -- Keep leading + and digits only
      NEW.whatsapp_number := regexp_replace(NEW.whatsapp_number, '[^0-9+]', '', 'g');
    END IF;
  ELSIF TG_TABLE_NAME = 'profiles' THEN
    IF NEW.whatsapp_number IS NOT NULL THEN
      NEW.whatsapp_number := regexp_replace(NEW.whatsapp_number, '[^0-9+]', '', 'g');
    END IF;
  ELSIF TG_TABLE_NAME = 'leads' THEN
    IF NEW.telefone IS NOT NULL THEN
      NEW.telefone := regexp_replace(NEW.telefone, '[^0-9+]', '', 'g');
    END IF;
  END IF;
  RETURN NEW;
END;
$$;