GRANT INSERT ON public.payments TO authenticated;
CREATE POLICY "Owners log pending payshap payments" ON public.payments FOR INSERT TO authenticated
WITH CHECK (status = 'pending' AND business_id IN (SELECT id FROM public.businesses WHERE owner_id = auth.uid()));
COMMENT ON COLUMN public.plans.paystack_product IS 'DEPRECATED: Paystack removed, PayShap only';