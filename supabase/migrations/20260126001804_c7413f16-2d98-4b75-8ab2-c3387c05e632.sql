-- Add display_order column to imoveis table for controlling which featured property appears first (hero)
-- 1 = Primary (shows in hero), 2 = Secondary
ALTER TABLE public.imoveis
ADD COLUMN IF NOT EXISTS featured_order integer DEFAULT NULL;

-- Add comment to explain the field
COMMENT ON COLUMN public.imoveis.featured_order IS 'Order for featured properties: 1 = primary (hero), 2 = secondary. NULL if not featured.';

-- Create index for faster sorting
CREATE INDEX IF NOT EXISTS idx_imoveis_featured_order ON public.imoveis(corretor_id, is_featured, featured_order) WHERE is_featured = true;