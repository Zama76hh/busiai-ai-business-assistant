DROP POLICY IF EXISTS "Anyone can read chat threads" ON public.chat_threads;
DROP POLICY IF EXISTS "Anyone can read chat messages" ON public.chat_messages;
REVOKE SELECT ON public.chat_threads FROM anon;
REVOKE SELECT ON public.chat_messages FROM anon;

DROP POLICY IF EXISTS "Public shop page is readable" ON public.businesses;
CREATE POLICY "Public shop page is readable" ON public.businesses FOR SELECT TO anon USING (slug IS NOT NULL);
REVOKE SELECT ON public.businesses FROM anon;
GRANT SELECT (id, slug, name, business_type, location, is_open, ai_language) ON public.businesses TO anon;

DROP POLICY IF EXISTS "Public shop menu is readable" ON public.menu_items;
CREATE POLICY "Public shop menu is readable" ON public.menu_items FOR SELECT TO anon
  USING (EXISTS (SELECT 1 FROM public.businesses b WHERE b.id = menu_items.business_id AND b.slug IS NOT NULL));

DROP POLICY IF EXISTS "Customers can place orders" ON public.orders;
CREATE POLICY "Customers can place orders" ON public.orders FOR INSERT TO anon
  WITH CHECK (status = 'new' AND total_zar >= 0 AND length(items) <= 2000
    AND EXISTS (SELECT 1 FROM public.businesses b WHERE b.id = orders.business_id AND b.slug IS NOT NULL));