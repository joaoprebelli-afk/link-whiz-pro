
-- 1. Ensure all profiles have default values for new fields
UPDATE public.profiles
SET 
  plan = COALESCE(plan, 'gratuito'),
  subscription_status = COALESCE(subscription_status, 'free'),
  show_reviews = COALESCE(show_reviews, true),
  badges = COALESCE(badges, '[]'::jsonb),
  contact_button_text = COALESCE(contact_button_text, 'Falar com corretor')
WHERE plan IS NULL 
   OR subscription_status IS NULL 
   OR show_reviews IS NULL 
   OR badges IS NULL
   OR contact_button_text IS NULL;

-- 2. Generate slugs for imoveis that don't have them
UPDATE public.imoveis
SET slug = public.generate_imovel_slug(titulo, id)
WHERE slug IS NULL OR slug = '';

-- 3. Initialize views_count for imoveis that have NULL
UPDATE public.imoveis
SET views_count = COALESCE(views_count, 0)
WHERE views_count IS NULL;

-- 4. Create analytics records for all links that don't have one
INSERT INTO public.analytics (link_id, total_page_views, whatsapp_clicks, vcard_downloads, badge_clicks)
SELECT l.id, 0, 0, 0, 0
FROM public.links l
LEFT JOIN public.analytics a ON a.link_id = l.id
WHERE a.id IS NULL;

-- 5. Sync profile_id in analytics based on link's corretor_id
UPDATE public.analytics a
SET profile_id = l.corretor_id
FROM public.links l
WHERE a.link_id = l.id
  AND a.profile_id IS NULL;

-- 6. Create featured_property_metrics for featured imoveis that don't have active metrics
INSERT INTO public.featured_property_metrics (
  corretor_id,
  imovel_id,
  campaign_start_date,
  source,
  views,
  whatsapp_clicks,
  leads_public
)
SELECT 
  i.corretor_id,
  i.id,
  i.featured_since,
  'organic',
  0,
  0,
  0
FROM public.imoveis i
WHERE i.featured_since IS NOT NULL
  AND i.ativo = true
  AND NOT EXISTS (
    SELECT 1 FROM public.featured_property_metrics fpm
    WHERE fpm.imovel_id = i.id
      AND fpm.campaign_start_date = i.featured_since
      AND fpm.campaign_end_date IS NULL
  );

-- 7. Ensure all imoveis have proper status
UPDATE public.imoveis
SET status = 'disponivel'
WHERE status IS NULL;

-- 8. Ensure all leads have proper defaults
UPDATE public.leads
SET 
  status = COALESCE(status, 'Novo'),
  priority = COALESCE(priority, 'media')
WHERE status IS NULL OR priority IS NULL;
