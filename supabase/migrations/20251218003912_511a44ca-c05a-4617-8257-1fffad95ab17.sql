-- Function to increment featured property metrics
-- Handles views, whatsapp_clicks, and leads_public
-- Creates metrics record if it doesn't exist for the current campaign period
CREATE OR REPLACE FUNCTION public.increment_featured_property_metrics(
  p_imovel_id uuid,
  p_metric_type text,
  p_source text DEFAULT 'organic'
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_corretor_id uuid;
  v_featured_since timestamptz;
  v_metrics_id uuid;
BEGIN
  -- Check if the property is featured (featured_since NOT NULL)
  SELECT corretor_id, featured_since
  INTO v_corretor_id, v_featured_since
  FROM public.imoveis
  WHERE id = p_imovel_id
    AND featured_since IS NOT NULL
    AND ativo = true;

  -- If not featured, do nothing
  IF v_corretor_id IS NULL OR v_featured_since IS NULL THEN
    RETURN;
  END IF;

  -- Get or create the metrics record for the current campaign period
  SELECT id INTO v_metrics_id
  FROM public.featured_property_metrics
  WHERE corretor_id = v_corretor_id
    AND imovel_id = p_imovel_id
    AND campaign_start_date = v_featured_since
    AND campaign_end_date IS NULL;

  IF v_metrics_id IS NULL THEN
    -- Create new metrics record for this campaign period
    INSERT INTO public.featured_property_metrics (
      corretor_id,
      imovel_id,
      campaign_start_date,
      source
    )
    VALUES (
      v_corretor_id,
      p_imovel_id,
      v_featured_since,
      COALESCE(NULLIF(p_source, ''), 'organic')
    )
    RETURNING id INTO v_metrics_id;
  END IF;

  -- Increment the appropriate metric
  IF p_metric_type = 'view' THEN
    UPDATE public.featured_property_metrics
    SET views = views + 1,
        updated_at = now(),
        source = CASE 
          WHEN p_source = 'meta_ads' THEN 'meta_ads'
          ELSE source
        END
    WHERE id = v_metrics_id;

  ELSIF p_metric_type = 'whatsapp_click' THEN
    UPDATE public.featured_property_metrics
    SET whatsapp_clicks = whatsapp_clicks + 1,
        updated_at = now(),
        source = CASE 
          WHEN p_source = 'meta_ads' THEN 'meta_ads'
          ELSE source
        END
    WHERE id = v_metrics_id;

  ELSIF p_metric_type = 'lead' THEN
    UPDATE public.featured_property_metrics
    SET leads_public = leads_public + 1,
        updated_at = now(),
        source = CASE 
          WHEN p_source = 'meta_ads' THEN 'meta_ads'
          ELSE source
        END
    WHERE id = v_metrics_id;
  END IF;
END;
$function$;