-- 1. Public shop slug
ALTER TABLE public.businesses ADD COLUMN IF NOT EXISTS slug TEXT;

CREATE OR REPLACE FUNCTION public.make_shop_slug(_name text, _id uuid)
RETURNS text
LANGUAGE sql
IMMUTABLE
SET search_path = public
AS $$
  SELECT nullif(regexp_replace(lower(coalesce(_name, 'shop')), '[^a-z0-9]+', '-', 'g'), '')
         || '-' || substr(replace(_id::text, '-', ''), 1, 5)
$$;

UPDATE public.businesses SET slug = public.make_shop_slug(name, id) WHERE slug IS NULL;

CREATE UNIQUE INDEX IF NOT EXISTS businesses_slug_key ON public.businesses (slug);

CREATE OR REPLACE FUNCTION public.set_shop_slug()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.slug IS NULL OR NEW.slug = '' THEN
    NEW.slug := public.make_shop_slug(NEW.name, NEW.id);
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS businesses_set_slug ON public.businesses;
CREATE TRIGGER businesses_set_slug
BEFORE INSERT OR UPDATE OF name ON public.businesses
FOR EACH ROW EXECUTE FUNCTION public.set_shop_slug();

-- 2. Public (anonymous) read access for the customer-facing shop page.
-- Column-level grants keep owner/private columns hidden.
GRANT SELECT (id, slug, name, business_type, location, is_open, ai_language)
  ON public.businesses TO anon;
GRANT SELECT (id, business_id, name, price_zar, detail, available, created_at)
  ON public.menu_items TO anon;

DROP POLICY IF EXISTS "Public shop page is readable" ON public.businesses;
CREATE POLICY "Public shop page is readable"
  ON public.businesses FOR SELECT TO anon USING (true);

DROP POLICY IF EXISTS "Public shop menu is readable" ON public.menu_items;
CREATE POLICY "Public shop menu is readable"
  ON public.menu_items FOR SELECT TO anon USING (true);

-- 3. Customers may place an order from the shop page (no reads).
GRANT INSERT (business_id, customer_phone, items, total_zar) ON public.orders TO anon;

DROP POLICY IF EXISTS "Customers can place orders" ON public.orders;
CREATE POLICY "Customers can place orders"
  ON public.orders FOR INSERT TO anon WITH CHECK (true);
