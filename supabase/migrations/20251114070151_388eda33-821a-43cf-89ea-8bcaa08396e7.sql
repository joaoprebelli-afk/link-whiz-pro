
-- Add new fields to leads table for better lead qualification
ALTER TABLE public.leads ADD COLUMN IF NOT EXISTS cidade text;
ALTER TABLE public.leads ADD COLUMN IF NOT EXISTS bairro text;
ALTER TABLE public.leads ADD COLUMN IF NOT EXISTS tipo_imovel text;

-- Add comment for documentation
COMMENT ON COLUMN public.leads.cidade IS 'City where the lead is looking for property';
COMMENT ON COLUMN public.leads.bairro IS 'Neighborhood/district where the lead is looking for property';
COMMENT ON COLUMN public.leads.tipo_imovel IS 'Type of property the lead is interested in (Casa, Apartamento, Terreno, Comercial, Outros)';
