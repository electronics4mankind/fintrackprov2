CREATE TABLE public.sms_import_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  sms_id text NOT NULL,
  message_date timestamptz NOT NULL,
  processed_at timestamptz NOT NULL DEFAULT now(),
  counterparty text,
  amount numeric NOT NULL,
  detected_type text NOT NULL,
  status text NOT NULL,
  description text NOT NULL,
  remarks text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.sms_import_history TO authenticated;
GRANT ALL ON public.sms_import_history TO service_role;
ALTER TABLE public.sms_import_history ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view their own sms import history"
ON public.sms_import_history
FOR SELECT
TO authenticated
USING (auth.uid() = user_id);
CREATE POLICY "Users can create their own sms import history"
ON public.sms_import_history
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own sms import history"
ON public.sms_import_history
FOR UPDATE
TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can delete their own sms import history"
ON public.sms_import_history
FOR DELETE
TO authenticated
USING (auth.uid() = user_id);
CREATE TRIGGER update_sms_import_history_updated_at
BEFORE UPDATE ON public.sms_import_history
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();