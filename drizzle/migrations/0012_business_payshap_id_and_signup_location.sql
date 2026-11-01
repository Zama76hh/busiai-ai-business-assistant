ALTER TABLE public.businesses ADD COLUMN IF NOT EXISTS payshap_id text;
COMMENT ON COLUMN public.businesses.payshap_id IS 'The owner''s own PayShap number so customers paying orders by PayShap know where to send money. Optional.';

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $function$
DECLARE bt text := NEW.raw_user_meta_data->>'business_type';
BEGIN
  IF bt IS NOT NULL AND NOT EXISTS (SELECT 1 FROM public.business_types WHERE slug = bt) THEN bt := NULL; END IF;
  INSERT INTO public.businesses (owner_id, name, whatsapp_number, business_type, location, payshap_id)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'business_name', 'My Shop'),
    NEW.raw_user_meta_data->>'whatsapp_number',
    bt,
    NULLIF(NEW.raw_user_meta_data->>'location', ''),
    NULLIF(NEW.raw_user_meta_data->>'payshap_id', '')
  );
  RETURN NEW;
END;
$function$;
