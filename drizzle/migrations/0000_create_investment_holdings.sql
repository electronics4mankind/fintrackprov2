CREATE TABLE public.investment_holdings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  name TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('PPF', 'EPF', 'SIP', 'Gold ETF', 'Mutual Fund', 'Stocks', 'NPS', 'Fixed Deposit', 'Bonds', 'Real Estate', 'Other')),
  invested_amount NUMERIC(18, 2) NOT NULL DEFAULT 0 CHECK (invested_amount >= 0),
  current_value NUMERIC(18, 2) NOT NULL DEFAULT 0 CHECK (current_value >= 0),
  monthly_contribution NUMERIC(18, 2) NOT NULL DEFAULT 0 CHECK (monthly_contribution >= 0),
  started_on DATE,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.investment_holdings TO authenticated;
GRANT ALL ON public.investment_holdings TO service_role;
ALTER TABLE public.investment_holdings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view their own investment holdings" ON public.investment_holdings FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can add their own investment holdings" ON public.investment_holdings FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can edit their own investment holdings" ON public.investment_holdings FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can delete their own investment holdings" ON public.investment_holdings FOR DELETE TO authenticated USING (auth.uid() = user_id);
CREATE INDEX investment_holdings_user_created_idx ON public.investment_holdings (user_id, created_at DESC);