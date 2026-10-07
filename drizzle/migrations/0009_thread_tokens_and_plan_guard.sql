CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA extensions;
ALTER TABLE public.chat_threads ADD COLUMN IF NOT EXISTS access_token text NOT NULL DEFAULT encode(extensions.gen_random_bytes(24), 'hex');
REVOKE SELECT (access_token) ON public.chat_threads FROM authenticated, anon;

CREATE OR REPLACE FUNCTION public.guard_business_billing()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  -- Only restrict signed-in end users; service role / admin RPCs are trusted.
  IF auth.uid() IS NULL OR public.has_role(auth.uid(), 'admin') THEN
    RETURN NEW;
  END IF;
  IF NEW.plan IS DISTINCT FROM OLD.plan AND NEW.plan <> 'free' THEN
    RAISE EXCEPTION 'Plans can only be changed after payment approval';
  END IF;
  IF NEW.subscription_status IS DISTINCT FROM OLD.subscription_status AND NEW.subscription_status <> 'expired' THEN
    RAISE EXCEPTION 'Subscription status cannot be changed';
  END IF;
  NEW.subscription_expiry := OLD.subscription_expiry;
  IF NEW.plan = OLD.plan THEN
    NEW.replies_limit := OLD.replies_limit;
  ELSE
    NEW.replies_limit := (SELECT replies_limit FROM public.plans WHERE tier = NEW.plan);
  END IF;
  IF NEW.replies_used < OLD.replies_used THEN
    NEW.replies_used := OLD.replies_used;
  END IF;
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS businesses_guard_billing ON public.businesses;
CREATE TRIGGER businesses_guard_billing BEFORE UPDATE ON public.businesses
FOR EACH ROW EXECUTE FUNCTION public.guard_business_billing();