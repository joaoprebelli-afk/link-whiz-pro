
-- Add trial/subscription columns to profiles (subscription_status already exists)
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS subscription_plan text DEFAULT 'corretor',
  ADD COLUMN IF NOT EXISTS trial_started_at timestamptz DEFAULT now(),
  ADD COLUMN IF NOT EXISTS trial_ends_at timestamptz DEFAULT (now() + interval '30 days'),
  ADD COLUMN IF NOT EXISTS subscription_started_at timestamptz,
  ADD COLUMN IF NOT EXISTS subscription_price numeric DEFAULT 49.00,
  ADD COLUMN IF NOT EXISTS is_early_adopter boolean DEFAULT false,
  ADD COLUMN IF NOT EXISTS payment_method text DEFAULT 'pending';

-- Create early_adopter_config table
CREATE TABLE IF NOT EXISTS public.early_adopter_config (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  total_slots integer NOT NULL DEFAULT 50,
  used_slots integer NOT NULL DEFAULT 0,
  discount_percent integer NOT NULL DEFAULT 50,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.early_adopter_config ENABLE ROW LEVEL SECURITY;

-- Allow anyone to read early_adopter_config (public data for landing page)
CREATE POLICY "Anyone can read early adopter config"
  ON public.early_adopter_config
  FOR SELECT
  USING (true);

-- Only admins can modify
CREATE POLICY "Only admins can update early adopter config"
  ON public.early_adopter_config
  FOR UPDATE
  USING (public.has_role(auth.uid(), 'admin'));

-- Insert initial config row
INSERT INTO public.early_adopter_config (total_slots, used_slots, discount_percent, is_active)
VALUES (50, 0, 50, true);

-- Create the RPC function
CREATE OR REPLACE FUNCTION public.get_early_adopter_slots()
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_config record;
  v_result json;
BEGIN
  SELECT total_slots, used_slots, discount_percent, is_active
  INTO v_config
  FROM public.early_adopter_config
  LIMIT 1;

  IF v_config IS NULL THEN
    RETURN json_build_object(
      'total_slots', 50,
      'used_slots', 0,
      'remaining_slots', 50,
      'discount_percent', 50,
      'is_active', true
    );
  END IF;

  RETURN json_build_object(
    'total_slots', v_config.total_slots,
    'used_slots', v_config.used_slots,
    'remaining_slots', v_config.total_slots - v_config.used_slots,
    'discount_percent', v_config.discount_percent,
    'is_active', v_config.is_active
  );
END;
$$;
