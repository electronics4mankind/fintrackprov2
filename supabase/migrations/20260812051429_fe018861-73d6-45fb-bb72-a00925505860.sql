-- 1. Remove anon exposure from app tables (GraphQL/Data API discoverability)
REVOKE ALL ON public.budgets FROM anon;
REVOKE ALL ON public.custom_categories FROM anon;
REVOKE ALL ON public.emergency_fund_transactions FROM anon;
REVOKE ALL ON public.profiles FROM anon;
REVOKE ALL ON public.savings_goals FROM anon;
REVOKE ALL ON public.sms_import_history FROM anon;
REVOKE ALL ON public.spending_goals FROM anon;
REVOKE ALL ON public.transactions FROM anon;
REVOKE ALL ON public.upcoming_payments FROM anon;

-- Keep signed-in users working on their own rows
GRANT SELECT, INSERT, UPDATE, DELETE ON public.budgets TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.custom_categories TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.emergency_fund_transactions TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.profiles TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.savings_goals TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.sms_import_history TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.spending_goals TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.transactions TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.upcoming_payments TO authenticated;

GRANT ALL ON public.budgets TO service_role;
GRANT ALL ON public.custom_categories TO service_role;
GRANT ALL ON public.emergency_fund_transactions TO service_role;
GRANT ALL ON public.profiles TO service_role;
GRANT ALL ON public.savings_goals TO service_role;
GRANT ALL ON public.sms_import_history TO service_role;
GRANT ALL ON public.spending_goals TO service_role;
GRANT ALL ON public.transactions TO service_role;
GRANT ALL ON public.upcoming_payments TO service_role;

-- 2. otp_codes is server-only: hide from both anon and authenticated (incl. GraphQL schema)
REVOKE ALL ON public.otp_codes FROM anon;
REVOKE ALL ON public.otp_codes FROM authenticated;
ALTER TABLE public.otp_codes ENABLE ROW LEVEL SECURITY;
GRANT ALL ON public.otp_codes TO service_role;

-- 3. SECURITY DEFINER / internal functions must not be callable by clients
REVOKE ALL ON FUNCTION public.handle_new_user() FROM anon, authenticated, PUBLIC;
REVOKE ALL ON FUNCTION public.update_updated_at_column() FROM anon, authenticated, PUBLIC;

-- 4. Public avatars bucket must not be listable by everyone
DROP POLICY IF EXISTS "Avatar images are publicly accessible" ON storage.objects;

CREATE POLICY "Users can list their own avatar files"
ON storage.objects
FOR SELECT
TO authenticated
USING (
  bucket_id = 'avatars'
  AND (auth.uid())::text = (storage.foldername(name))[1]
);