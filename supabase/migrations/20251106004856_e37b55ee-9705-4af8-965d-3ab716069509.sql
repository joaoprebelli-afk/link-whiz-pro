-- Add response column to reviews table
ALTER TABLE public.reviews
ADD COLUMN corretor_response text;

-- Create client_photos table for photos uploaded by broker
CREATE TABLE public.client_photos (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  corretor_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  photo_url text NOT NULL,
  client_name text,
  description text,
  display_order integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.client_photos ENABLE ROW LEVEL SECURITY;

-- RLS Policies for client_photos
CREATE POLICY "Corretores can view their own photos"
ON public.client_photos
FOR SELECT
USING (auth.uid() = corretor_id);

CREATE POLICY "Corretores can create their own photos"
ON public.client_photos
FOR INSERT
WITH CHECK (auth.uid() = corretor_id);

CREATE POLICY "Corretores can update their own photos"
ON public.client_photos
FOR UPDATE
USING (auth.uid() = corretor_id);

CREATE POLICY "Corretores can delete their own photos"
ON public.client_photos
FOR DELETE
USING (auth.uid() = corretor_id);

CREATE POLICY "Active photos are publicly visible"
ON public.client_photos
FOR SELECT
USING (is_active = true);

-- Add trigger for updated_at
CREATE TRIGGER update_client_photos_updated_at
BEFORE UPDATE ON public.client_photos
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Enable realtime for reviews table
ALTER PUBLICATION supabase_realtime ADD TABLE public.reviews;