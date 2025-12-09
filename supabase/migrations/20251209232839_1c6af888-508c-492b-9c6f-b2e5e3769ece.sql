-- Create imobizap_care_contributions table to track automatic contributions
CREATE TABLE public.imobizap_care_contributions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  corretor_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  amount NUMERIC NOT NULL,
  payment_reference TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.imobizap_care_contributions ENABLE ROW LEVEL SECURITY;

-- Users can view their own contributions
CREATE POLICY "Users can view their own contributions"
ON public.imobizap_care_contributions
FOR SELECT
USING (auth.uid() = corretor_id);

-- Create index for faster queries
CREATE INDEX idx_care_contributions_corretor ON public.imobizap_care_contributions(corretor_id);
CREATE INDEX idx_care_contributions_created ON public.imobizap_care_contributions(created_at DESC);