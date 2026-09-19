CREATE TABLE public.business_types (
  slug TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  name_zu TEXT NOT NULL,
  item_noun TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0
);

GRANT SELECT ON public.business_types TO anon;
GRANT SELECT ON public.business_types TO authenticated;
GRANT ALL ON public.business_types TO service_role;

ALTER TABLE public.business_types ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Business types are public" ON public.business_types
  FOR SELECT TO anon, authenticated USING (true);

INSERT INTO public.business_types (slug, name, name_zu, item_noun, sort_order) VALUES
  ('spaza', 'Spaza / Kota Shop', 'Isitolo / Kota', 'Products', 1),
  ('salon', 'Salon / Barber', 'Isalon / Umgundi', 'Services', 2),
  ('laundry', 'Dry Cleaning / Laundry', 'Ukuwasha izingubo', 'Items', 3),
  ('property', 'Property / Rentals', 'Izindlu / Iqashwa', 'Listings', 4),
  ('food', 'Fast Food / Restaurant', 'Ukudla okusheshayo', 'Dishes', 5),
  ('hardware', 'Hardware / General Store', 'Isitolo sezimpahla', 'Items', 6),
  ('custom', 'Custom Business', 'Ibhizinisi lakho', 'Products', 7);

ALTER TABLE public.businesses
  ADD COLUMN business_type TEXT REFERENCES public.business_types(slug),
  ADD COLUMN owner_name TEXT,
  ADD COLUMN location TEXT,
  ADD COLUMN ai_language TEXT NOT NULL DEFAULT 'both',
  ADD COLUMN is_open BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN onboarded_at TIMESTAMPTZ;

ALTER TABLE public.menu_items
  ADD COLUMN detail TEXT;
