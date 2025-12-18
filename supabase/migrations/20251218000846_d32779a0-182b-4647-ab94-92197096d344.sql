-- Adicionar campos de imóvel patrocinado na tabela imoveis
ALTER TABLE public.imoveis 
ADD COLUMN IF NOT EXISTS featured_since timestamp with time zone;

-- Criar tabela de métricas do imóvel patrocinado
CREATE TABLE IF NOT EXISTS public.featured_property_metrics (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  corretor_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  imovel_id uuid NOT NULL REFERENCES public.imoveis(id) ON DELETE CASCADE,
  campaign_start_date timestamp with time zone NOT NULL DEFAULT now(),
  campaign_end_date timestamp with time zone,
  views integer NOT NULL DEFAULT 0,
  ad_clicks integer NOT NULL DEFAULT 0,
  whatsapp_clicks integer NOT NULL DEFAULT 0,
  leads_public integer NOT NULL DEFAULT 0,
  ad_spend numeric NOT NULL DEFAULT 0,
  source text NOT NULL DEFAULT 'organic' CHECK (source IN ('meta_ads', 'organic')),
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Índices para performance
CREATE INDEX IF NOT EXISTS idx_featured_property_metrics_corretor ON public.featured_property_metrics(corretor_id);
CREATE INDEX IF NOT EXISTS idx_featured_property_metrics_imovel ON public.featured_property_metrics(imovel_id);

-- Enable RLS
ALTER TABLE public.featured_property_metrics ENABLE ROW LEVEL SECURITY;

-- Políticas RLS
CREATE POLICY "Corretores podem ver suas próprias métricas de patrocinado"
ON public.featured_property_metrics
FOR SELECT
USING (auth.uid() = corretor_id);

CREATE POLICY "Corretores podem inserir suas próprias métricas"
ON public.featured_property_metrics
FOR INSERT
WITH CHECK (auth.uid() = corretor_id);

CREATE POLICY "Corretores podem atualizar suas próprias métricas"
ON public.featured_property_metrics
FOR UPDATE
USING (auth.uid() = corretor_id);

-- Trigger para updated_at
CREATE TRIGGER update_featured_property_metrics_updated_at
BEFORE UPDATE ON public.featured_property_metrics
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();