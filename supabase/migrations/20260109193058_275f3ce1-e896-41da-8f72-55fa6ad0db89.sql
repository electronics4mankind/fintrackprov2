-- Add email notification preferences to profiles table
ALTER TABLE public.profiles 
ADD COLUMN IF NOT EXISTS email_weekly_summary BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS email_budget_alerts BOOLEAN DEFAULT false;