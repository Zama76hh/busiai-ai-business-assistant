-- Plans
CREATE TYPE public.plan_tier AS ENUM ('free', 'hustler', 'growth', 'empire');

-- Plan reference table (limits live in the DB per spec)
CREATE TABLE public.plans (
  tier public.plan_tier PRIMARY KEY,
  name TEXT NOT NULL,
  price_zar INTEGER NOT NULL,
  replies_limit INTEGER, -- NULL = unlimited
  menu_items_limit INTEGER, -- NULL = unlimited
  whatsapp_numbers INTEGER NOT NULL,
  staff_logins INTEGER NOT NULL DEFAULT 0,
  paystack_product TEXT
);
GRANT SELECT ON public.plans TO anon, authenticated;
GRANT ALL ON public.plans TO service_role;
ALTER TABLE public.plans ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Plans are public" ON public.plans FOR SELECT TO anon, authenticated USING (true);

INSERT INTO public.plans (tier, name, price_zar, replies_limit, menu_items_limit, whatsapp_numbers, staff_logins, paystack_product) VALUES
  ('free', 'Free', 0, 50, 10, 1, 0, NULL),
  ('hustler', 'Hustler', 100, 400, 50, 1, 0, 'busiAI Hustler R100'),
  ('growth', 'Growth', 199, 1200, NULL, 2, 0, 'busiAI Growth R199'),
  ('empire', 'Empire', 399, 4000, NULL, 5, 3, 'busiAI Empire R399');

-- Businesses (one per owner)
CREATE TABLE public.businesses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID NOT NULL UNIQUE,
  name TEXT NOT NULL DEFAULT 'My Shop',
  whatsapp_number TEXT,
  plan public.plan_tier NOT NULL DEFAULT 'free',
  replies_used INTEGER NOT NULL DEFAULT 0,
  replies_limit INTEGER, -- NULL = unlimited; synced from plan
  ai_enabled BOOLEAN NOT NULL DEFAULT true,
  after_hours_messages INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.businesses TO authenticated;
GRANT ALL ON public.businesses TO service_role;
ALTER TABLE public.businesses ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owners read own business" ON public.businesses FOR SELECT TO authenticated USING (auth.uid() = owner_id);
CREATE POLICY "Owners insert own business" ON public.businesses FOR INSERT TO authenticated WITH CHECK (auth.uid() = owner_id);
CREATE POLICY "Owners update own business" ON public.businesses FOR UPDATE TO authenticated USING (auth.uid() = owner_id) WITH CHECK (auth.uid() = owner_id);

-- Keep replies_limit in sync with plan
CREATE OR REPLACE FUNCTION public.sync_replies_limit()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  SELECT replies_limit INTO NEW.replies_limit FROM public.plans WHERE tier = NEW.plan;
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;
CREATE TRIGGER businesses_sync_limit BEFORE INSERT OR UPDATE OF plan ON public.businesses
FOR EACH ROW EXECUTE FUNCTION public.sync_replies_limit();

-- Auto-create a business on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.businesses (owner_id, name, whatsapp_number)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'business_name', 'My Shop'),
    NEW.raw_user_meta_data->>'whatsapp_number'
  );
  RETURN NEW;
END;
$$;
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Menu items
CREATE TABLE public.menu_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  price_zar NUMERIC(10,2) NOT NULL DEFAULT 0,
  available BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.menu_items TO authenticated;
GRANT ALL ON public.menu_items TO service_role;
ALTER TABLE public.menu_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owners manage menu" ON public.menu_items FOR ALL TO authenticated
USING (EXISTS (SELECT 1 FROM public.businesses b WHERE b.id = business_id AND b.owner_id = auth.uid()))
WITH CHECK (EXISTS (SELECT 1 FROM public.businesses b WHERE b.id = business_id AND b.owner_id = auth.uid()));

-- Orders
CREATE TABLE public.orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  customer_phone TEXT,
  items TEXT NOT NULL,
  total_zar NUMERIC(10,2) NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'new',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.orders TO authenticated;
GRANT ALL ON public.orders TO service_role;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owners manage orders" ON public.orders FOR ALL TO authenticated
USING (EXISTS (SELECT 1 FROM public.businesses b WHERE b.id = business_id AND b.owner_id = auth.uid()))
WITH CHECK (EXISTS (SELECT 1 FROM public.businesses b WHERE b.id = business_id AND b.owner_id = auth.uid()));