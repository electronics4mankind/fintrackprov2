CREATE TABLE public.other_accounts (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  bank_name TEXT NOT NULL,
  holder_name TEXT NOT NULL,
  ownership TEXT NOT NULL DEFAULT 'single',
  location TEXT,
  opening_balance NUMERIC NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.other_accounts TO authenticated;
GRANT ALL ON public.other_accounts TO service_role;
ALTER TABLE public.other_accounts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage own other accounts" ON public.other_accounts FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE TRIGGER update_other_accounts_updated_at BEFORE UPDATE ON public.other_accounts FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TABLE public.other_account_transactions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  account_id UUID NOT NULL REFERENCES public.other_accounts(id) ON DELETE CASCADE,
  type TEXT NOT NULL,
  amount NUMERIC NOT NULL,
  note TEXT,
  date TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.other_account_transactions TO authenticated;
GRANT ALL ON public.other_account_transactions TO service_role;
ALTER TABLE public.other_account_transactions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage own other account txns" ON public.other_account_transactions FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE TRIGGER update_other_account_txns_updated_at BEFORE UPDATE ON public.other_account_transactions FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE INDEX idx_other_accounts_user ON public.other_accounts(user_id);
CREATE INDEX idx_other_account_txns_account ON public.other_account_transactions(account_id);