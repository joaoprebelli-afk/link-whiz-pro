import { supabase } from "@/integrations/supabase/client";

/**
 * Robust analytics tracking utility that works across all browsers
 * Handles Safari, Chrome, Samsung Internet, and others with fallbacks
 */

interface TrackingParams {
  link_slug: string;
  link_alias?: string | null;
  utm_source_param?: string | null;
}

/**
 * Track page view with cross-browser compatibility
 */
export const trackPageView = async (params: TrackingParams): Promise<void> => {
  try {
    const timeoutPromise = new Promise((_, reject) => {
      setTimeout(() => reject(new Error('Tracking timeout')), 3000);
    });

    const trackingPromise = supabase.rpc('increment_page_views', params);
    await Promise.race([trackingPromise, timeoutPromise]);
  } catch (error) {
    console.warn('Page view tracking failed:', error);
  }
};

/**
 * Track WhatsApp click with cross-browser compatibility
 */
export const trackWhatsAppClick = async (params: TrackingParams): Promise<void> => {
  try {
    const timeoutPromise = new Promise((_, reject) => {
      setTimeout(() => reject(new Error('Tracking timeout')), 3000);
    });

    const trackingPromise = supabase.rpc('increment_whatsapp_clicks', params);
    await Promise.race([trackingPromise, timeoutPromise]);
  } catch (error) {
    console.warn('WhatsApp click tracking failed:', error);
  }
};

/**
 * Track vCard download with cross-browser compatibility
 */
export const trackVCardDownload = async (params: TrackingParams): Promise<void> => {
  try {
    const timeoutPromise = new Promise((_, reject) => {
      setTimeout(() => reject(new Error('Tracking timeout')), 3000);
    });

    const trackingPromise = supabase.rpc('increment_vcard_downloads', params);
    await Promise.race([trackingPromise, timeoutPromise]);
  } catch (error) {
    console.warn('vCard download tracking failed:', error);
  }
};

/**
 * Track badge click with cross-browser compatibility
 */
export const trackBadgeClick = async (params: TrackingParams): Promise<void> => {
  try {
    const timeoutPromise = new Promise((_, reject) => {
      setTimeout(() => reject(new Error('Tracking timeout')), 3000);
    });

    const trackingPromise = supabase.rpc('increment_badge_clicks', params);
    await Promise.race([trackingPromise, timeoutPromise]);
  } catch (error) {
    console.warn('Badge click tracking failed:', error);
  }
};

/**
 * Track featured property metrics (views, WhatsApp clicks, leads)
 * Only increments if the property is currently featured (featured_since NOT NULL)
 */
export const trackFeaturedPropertyMetric = async (
  imovelId: string,
  metricType: 'view' | 'whatsapp_click' | 'lead',
  source: 'organic' | 'meta_ads' = 'organic'
): Promise<void> => {
  try {
    const timeoutPromise = new Promise((_, reject) => {
      setTimeout(() => reject(new Error('Featured tracking timeout')), 3000);
    });

    const trackingPromise = supabase.rpc('increment_featured_property_metrics', {
      p_imovel_id: imovelId,
      p_metric_type: metricType,
      p_source: source
    });
    
    await Promise.race([trackingPromise, timeoutPromise]);
    console.log(`[Analytics] Featured property ${metricType} tracked for imovel:`, imovelId);
  } catch (error) {
    console.warn('Featured property metric tracking failed:', error);
  }
};

/**
 * Get traffic source from URL parameters
 * Returns 'meta_ads' if src=meta_ads is present, otherwise 'organic'
 */
export const getTrafficSource = (): 'organic' | 'meta_ads' => {
  if (typeof window === 'undefined') return 'organic';
  
  try {
    const urlParams = new URLSearchParams(window.location.search);
    const src = urlParams.get('src');
    return src === 'meta_ads' ? 'meta_ads' : 'organic';
  } catch {
    return 'organic';
  }
};

/**
 * Detect mobile browser for better UX
 */
export const isMobileBrowser = (): boolean => {
  if (typeof navigator === 'undefined') return false;
  
  return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini|Mobile|mobile|CriOS/i.test(
    navigator.userAgent
  );
};

/**
 * Detect iOS specifically for iOS-specific handling
 */
export const isIOSBrowser = (): boolean => {
  if (typeof navigator === 'undefined') return false;
  
  return /iPhone|iPad|iPod/i.test(navigator.userAgent);
};

/**
 * Detect Samsung Internet Browser
 */
export const isSamsungBrowser = (): boolean => {
  if (typeof navigator === 'undefined') return false;
  
  return /SamsungBrowser/i.test(navigator.userAgent);
};

/**
 * Safely open external link with tracking
 * Works across all browsers including Safari, Samsung Internet, Chrome
 */
export const openExternalLink = async (
  url: string,
  trackingFn?: () => Promise<void>
): Promise<void> => {
  try {
    // Track first (non-blocking)
    if (trackingFn) {
      // Don't await - fire and forget
      trackingFn().catch(console.warn);
    }

    // Small delay to allow tracking to fire
    await new Promise(resolve => setTimeout(resolve, 150));

    // iOS needs window.location for WhatsApp/tel links
    if (isIOSBrowser() && (url.startsWith('https://wa.me') || url.startsWith('tel:'))) {
      window.location.href = url;
      return;
    }

    // Samsung Internet and other Android browsers
    if (isSamsungBrowser() || isMobileBrowser()) {
      // Try window.open first, fallback to location.href
      try {
        const opened = window.open(url, '_blank', 'noopener,noreferrer');
        if (!opened || opened.closed || typeof opened.closed === 'undefined') {
          window.location.href = url;
        }
      } catch {
        window.location.href = url;
      }
      return;
    }

    // Desktop browsers
    window.open(url, '_blank', 'noopener,noreferrer');
  } catch (error) {
    console.error('Error opening link:', error);
    // Fallback: try direct navigation
    try {
      window.location.href = url;
    } catch (fallbackError) {
      console.error('Fallback navigation also failed:', fallbackError);
    }
  }
};

/**
 * Get UTM source from current URL
 */
export const getUtmSource = (): string | null => {
  if (typeof window === 'undefined') return null;
  
  try {
    const urlParams = new URLSearchParams(window.location.search);
    return urlParams.get('utm_source');
  } catch {
    return null;
  }
};
