-- Create leads table for manual CRM
CREATE TABLE public.leads (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  corretor_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  nome text NOT NULL,
  telefone text NOT NULL,
  mensagem_inicial text,
  origem text,
  status text NOT NULL DEFAULT 'Novo',
  observacoes text,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.leads ENABLE ROW LEVEL SECURITY;

-- RLS Policies: Corretores can only manage their own leads
CREATE POLICY "Corretores can view their own leads"
ON public.leads
FOR SELECT
USING (auth.uid() = corretor_id);

CREATE POLICY "Corretores can create their own leads"
ON public.leads
FOR INSERT
WITH CHECK (auth.uid() = corretor_id);

CREATE POLICY "Corretores can update their own leads"
ON public.leads
FOR UPDATE
USING (auth.uid() = corretor_id);

CREATE POLICY "Corretores can delete their own leads"
ON public.leads
FOR DELETE
USING (auth.uid() = corretor_id);

-- Function to update lead status
CREATE OR REPLACE FUNCTION public.update_lead_status(lead_id uuid, new_status text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.leads
  SET 
    status = new_status,
    updated_at = now()
  WHERE id = lead_id
    AND corretor_id = auth.uid();
END;
$$;

-- Trigger to update updated_at on leads
CREATE TRIGGER update_leads_updated_at
BEFORE UPDATE ON public.leads
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();