-- Add new email notification preference columns to profiles table
ALTER TABLE public.profiles 
ADD COLUMN IF NOT EXISTS email_monthly_report BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS email_recurring_reminder BOOLEAN DEFAULT false;