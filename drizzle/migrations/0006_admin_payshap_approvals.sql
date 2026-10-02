CREATE TYPE public.app_role AS ENUM ('admin', 'user');
CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  role public.app_role NOT NULL,
  UNIQUE (user_id, role)
);
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users read own roles" ON public.user_roles FOR SELECT TO authenticated USING (user_id = auth.uid());

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role)
$$;

CREATE POLICY "Admins read all payments" ON public.payments FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins read all businesses" ON public.businesses FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));

ALTER TABLE public.payments ADD COLUMN IF NOT EXISTS approved_at timestamptz;

CREATE OR REPLACE FUNCTION public.review_payment(_payment_id uuid, _approve boolean)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE p public.payments;
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN RAISE EXCEPTION 'Forbidden'; END IF;
  SELECT * INTO p FROM public.payments WHERE id = _payment_id FOR UPDATE;
  IF NOT FOUND OR p.status <> 'pending' THEN RAISE EXCEPTION 'Payment not pending'; END IF;
  IF _approve THEN
    UPDATE public.payments SET status = 'complete', approved_at = now() WHERE id = _payment_id;
    UPDATE public.businesses SET plan = p.plan, subscription_status = 'active',
      subscription_expiry = GREATEST(COALESCE(subscription_expiry, current_date), current_date) + 30
      WHERE id = p.business_id;
  ELSE
    UPDATE public.payments SET status = 'cancelled' WHERE id = _payment_id;
  END IF;
END $$;
REVOKE ALL ON FUNCTION public.review_payment(uuid, boolean) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.review_payment(uuid, boolean) TO authenticated;

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $function$
DECLARE bt text := NEW.raw_user_meta_data->>'business_type';
BEGIN
  IF bt IS NOT NULL AND NOT EXISTS (SELECT 1 FROM public.business_types WHERE slug = bt) THEN bt := NULL; END IF;
  INSERT INTO public.businesses (owner_id, name, whatsapp_number, business_type)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'business_name', 'My Shop'), NEW.raw_user_meta_data->>'whatsapp_number', bt);
  RETURN NEW;
END;
$function$;