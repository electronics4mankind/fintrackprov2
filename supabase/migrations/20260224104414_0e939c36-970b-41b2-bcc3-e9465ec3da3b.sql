
-- Create OTP codes table
CREATE TABLE public.otp_codes (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  otp_code TEXT NOT NULL,
  email TEXT,
  phone TEXT,
  expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
  verified BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.otp_codes ENABLE ROW LEVEL SECURITY;

-- Allow edge functions (service role) to manage OTPs, no direct user access needed
-- OTPs are managed entirely server-side via edge functions

-- Auto-cleanup expired OTPs (optional index for performance)
CREATE INDEX idx_otp_codes_expires_at ON public.otp_codes (expires_at);
CREATE INDEX idx_otp_codes_user_id ON public.otp_codes (user_id);
