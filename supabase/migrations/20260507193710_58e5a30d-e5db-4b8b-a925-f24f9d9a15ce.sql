CREATE TABLE public.emergency_fund_transactions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('deposit','withdraw')),
  amount NUMERIC NOT NULL CHECK (amount > 0),
  note TEXT,
  date TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.emergency_fund_transactions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own emergency fund txns"
  ON public.emergency_fund_transactions FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own emergency fund txns"
  ON public.emergency_fund_transactions FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own emergency fund txns"
  ON public.emergency_fund_transactions FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own emergency fund txns"
  ON public.emergency_fund_transactions FOR DELETE
  USING (auth.uid() = user_id);

CREATE INDEX idx_emergency_fund_user_date ON public.emergency_fund_transactions(user_id, date DESC);