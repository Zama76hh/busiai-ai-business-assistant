ALTER TABLE public.payments ADD COLUMN IF NOT EXISTS proof_path text;
CREATE POLICY "Owners upload payment proofs" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'payment-proofs' AND (storage.foldername(name))[1] IN (SELECT id::text FROM public.businesses WHERE owner_id = auth.uid()));
CREATE POLICY "Owners and admins read payment proofs" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'payment-proofs' AND (public.has_role(auth.uid(),'admin') OR (storage.foldername(name))[1] IN (SELECT id::text FROM public.businesses WHERE owner_id = auth.uid())));
DROP POLICY IF EXISTS "Admins read all payments" ON public.payments;
CREATE POLICY "Admins read all payments" ON public.payments FOR SELECT TO authenticated USING (public.has_role(auth.uid(),'admin'));
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='payments' AND cmd='INSERT') THEN
    CREATE POLICY "Owners insert own payments" ON public.payments FOR INSERT TO authenticated
      WITH CHECK (status='pending' AND business_id IN (SELECT id FROM public.businesses WHERE owner_id = auth.uid()));
  END IF;
END $$;
GRANT SELECT, INSERT ON public.payments TO authenticated;
ALTER TABLE public.payments REPLICA IDENTITY FULL;
DO $$ BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.payments; EXCEPTION WHEN duplicate_object THEN NULL; END $$;