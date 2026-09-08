ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS email_spending_limit_alerts boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS spending_limit_amount numeric,
  ADD COLUMN IF NOT EXISTS email_emergency_fund_alerts boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS emergency_fund_threshold numeric;