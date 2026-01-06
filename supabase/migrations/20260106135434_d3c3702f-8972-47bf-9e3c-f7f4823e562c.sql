-- Create upcoming_payments table for planned income/expenses
CREATE TABLE public.upcoming_payments (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('income', 'expense')),
  category TEXT NOT NULL,
  description TEXT NOT NULL,
  amount NUMERIC NOT NULL,
  due_date DATE NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'completed')),
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE public.upcoming_payments ENABLE ROW LEVEL SECURITY;

-- Create RLS policies
CREATE POLICY "Users can view their own upcoming payments" 
ON public.upcoming_payments 
FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own upcoming payments" 
ON public.upcoming_payments 
FOR INSERT 
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own upcoming payments" 
ON public.upcoming_payments 
FOR UPDATE 
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own upcoming payments" 
ON public.upcoming_payments 
FOR DELETE 
USING (auth.uid() = user_id);

-- Add trigger for updated_at
CREATE TRIGGER update_upcoming_payments_updated_at
BEFORE UPDATE ON public.upcoming_payments
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Add category column to savings_goals for goal categories
ALTER TABLE public.savings_goals ADD COLUMN IF NOT EXISTS category TEXT DEFAULT 'general';