
CREATE TABLE IF NOT EXISTS public.ai_photo_generations (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid NOT NULL,
  created_at timestamptz DEFAULT now() NOT NULL
);

ALTER TABLE public.ai_photo_generations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own generations"
  ON public.ai_photo_generations FOR SELECT
  USING (auth.uid() = user_id);
