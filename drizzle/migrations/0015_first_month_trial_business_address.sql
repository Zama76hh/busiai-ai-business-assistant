ALTER TABLE public.businesses
  ADD COLUMN IF NOT EXISTS town_city text,
  ADD COLUMN IF NOT EXISTS street_address text;

UPDATE public.businesses
SET town_city = location
WHERE town_city IS NULL AND location IS NOT NULL;

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  bt text := NEW.raw_user_meta_data->>'business_type';
  requested_tier public.plan_tier;
BEGIN
  IF bt IS NOT NULL AND NOT EXISTS (SELECT 1 FROM public.business_types WHERE slug = bt) THEN
    bt := NULL;
  END IF;

  requested_tier := CASE lower(coalesce(NEW.raw_user_meta_data->>'plan', ''))
    WHEN 'hustler' THEN 'hustler'::public.plan_tier
    WHEN 'growth' THEN 'growth'::public.plan_tier
    ELSE 'free'::public.plan_tier
  END;

  INSERT INTO public.businesses (
    owner_id, name, whatsapp_number, business_type, location, payshap_id,
    town_city, street_address, plan, subscription_status, subscription_expiry
  ) VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'business_name', 'My Shop'),
    NEW.raw_user_meta_data->>'whatsapp_number',
    bt,
    NULLIF(NEW.raw_user_meta_data->>'town_city', ''),
    NULLIF(NEW.raw_user_meta_data->>'payshap_id', ''),
    NULLIF(NEW.raw_user_meta_data->>'town_city', ''),
    NULLIF(NEW.raw_user_meta_data->>'street_address', ''),
    requested_tier,
    CASE WHEN requested_tier IN ('hustler', 'growth') THEN 'trial' ELSE 'none' END,
    CASE WHEN requested_tier IN ('hustler', 'growth') THEN current_date + 30 ELSE NULL END
  );
  RETURN NEW;
END;
$function$;