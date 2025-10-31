-- Add whatsapp_message column to profiles table if it doesn't exist
ALTER TABLE public.profiles 
ADD COLUMN IF NOT EXISTS whatsapp_message text;