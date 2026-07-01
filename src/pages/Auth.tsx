import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Wallet, Mail, Lock, User, ArrowRight, Eye, EyeOff, Phone, KeyRound, Loader2, ChevronLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { InputOTP, InputOTPGroup, InputOTPSlot } from '@/components/ui/input-otp';
import { supabase } from '@/integrations/supabase/client';
import splashBg from '@/assets/splash-arches.jpg';

const COUNTRY_CODES = ([
  { country: 'United States', code: '+1', flag: '🇺🇸' },
  { country: 'United Kingdom', code: '+44', flag: '🇬🇧' },
  { country: 'India', code: '+91', flag: '🇮🇳' },
  { country: 'Canada', code: '+1', flag: '🇨🇦' },
  { country: 'Australia', code: '+61', flag: '🇦🇺' },
  { country: 'Germany', code: '+49', flag: '🇩🇪' },
  { country: 'France', code: '+33', flag: '🇫🇷' },
  { country: 'Italy', code: '+39', flag: '🇮🇹' },
  { country: 'Spain', code: '+34', flag: '🇪🇸' },
  { country: 'Netherlands', code: '+31', flag: '🇳🇱' },
  { country: 'Brazil', code: '+55', flag: '🇧🇷' },
  { country: 'Mexico', code: '+52', flag: '🇲🇽' },
  { country: 'Japan', code: '+81', flag: '🇯🇵' },
  { country: 'China', code: '+86', flag: '🇨🇳' },
  { country: 'South Korea', code: '+82', flag: '🇰🇷' },
  { country: 'Singapore', code: '+65', flag: '🇸🇬' },
  { country: 'UAE', code: '+971', flag: '🇦🇪' },
  { country: 'Saudi Arabia', code: '+966', flag: '🇸🇦' },
  { country: 'South Africa', code: '+27', flag: '🇿🇦' },
  { country: 'Nigeria', code: '+234', flag: '🇳🇬' },
  { country: 'Pakistan', code: '+92', flag: '🇵🇰' },
  { country: 'Bangladesh', code: '+880', flag: '🇧🇩' },
  { country: 'Indonesia', code: '+62', flag: '🇮🇩' },
  { country: 'Russia', code: '+7', flag: '🇷🇺' },
] as const).slice().sort((a, b) => a.country.localeCompare(b.country));
import { useApp } from '@/contexts/AppContext';
import { toast } from '@/hooks/use-toast';
import { PasswordStrengthIndicator } from '@/components/auth/PasswordStrengthIndicator';
import { lovable } from '@/integrations/lovable/index';
import {
  emailSchema,
  strongPasswordSchema,
  nameSchema,
  phoneSchema,
  checkRateLimit,
  getRateLimitRemaining,
} from '@/lib/security';

type AuthMode = 'login' | 'signup';
type PrimaryView = 'mobile' | 'email';

export default function Auth() {
  const navigate = useNavigate();
  const { login, signup, isAuthenticated, isLoading } = useApp();

  const [primaryView, setPrimaryView] = useState<PrimaryView>('mobile');

  // ---- Mobile OTP flow state
  const [mobileStep, setMobileStep] = useState<'enter' | 'verify'>('enter');
  const [mobileCountry, setMobileCountry] = useState('India');
  const [mobileNumber, setMobileNumber] = useState('');
  const [mobileOtp, setMobileOtp] = useState('');
  const [mobileAgree, setMobileAgree] = useState(false);
  const [isSendingMobileOtp, setIsSendingMobileOtp] = useState(false);
  const [isVerifyingMobileOtp, setIsVerifyingMobileOtp] = useState(false);

  // ---- Email/password flow state
  const [mode, setMode] = useState<AuthMode>('login');
  const [loginMethod, setLoginMethod] = useState<'password' | 'otp'>('password');
  const [otpStep, setOtpStep] = useState<'request' | 'verify'>('request');
  const [otpEmail, setOtpEmail] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [isSendingOtp, setIsSendingOtp] = useState(false);
  const [isVerifyingOtp, setIsVerifyingOtp] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [countryCode, setCountryCode] = useState('India');

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
  });

  useEffect(() => {
    if (mode === 'signup') {
      setFormData({ name: '', email: '', phone: '', password: '', confirmPassword: '' });
      setCountryCode('India');
      const t = setTimeout(() => {
        setFormData({ name: '', email: '', phone: '', password: '', confirmPassword: '' });
      }, 50);
      return () => clearTimeout(t);
    }
  }, [mode]);

  useEffect(() => {
    if (!isLoading && isAuthenticated) {
      navigate('/dashboard', { replace: true });
    }
  }, [isAuthenticated, isLoading, navigate]);

  useEffect(() => {
    if (mode !== 'login') return;
    try {
      const saved = localStorage.getItem('fintrack_remember');
      if (saved) {
        const { email, password } = JSON.parse(saved);
        setFormData((prev) => ({ ...prev, email: email || '', password: password || '' }));
        setRememberMe(true);
      }
    } catch { /* ignore */ }
  }, [mode]);

  // ---- Mobile OTP handlers
  const dialCodeFor = (country: string) =>
    COUNTRY_CODES.find((c) => c.country === country)?.code || '+91';

  const handleSendMobileOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    const digits = mobileNumber.replace(/\D/g, '');
    if (digits.length < 7 || digits.length > 15) {
      toast({ title: 'Enter a valid mobile number', variant: 'destructive' });
      return;
    }
    if (!mobileAgree) {
      toast({ title: 'Please accept the terms to continue', variant: 'destructive' });
      return;
    }
    if (!checkRateLimit('auth_mobile_otp', 3, 60000)) {
      const { resetIn } = getRateLimitRemaining('auth_mobile_otp');
      toast({ title: 'Too many attempts', description: `Wait ${resetIn}s before requesting another code.`, variant: 'destructive' });
      return;
    }
    const phone = `${dialCodeFor(mobileCountry)}${digits}`;
    setIsSendingMobileOtp(true);
    try {
      const { error } = await supabase.auth.signInWithOtp({ phone });
      if (error) {
        toast({ title: 'Could not send code', description: error.message, variant: 'destructive' });
      } else {
        setMobileStep('verify');
        toast({ title: 'OTP sent', description: `We sent a 6-digit code to ${phone}` });
      }
    } finally {
      setIsSendingMobileOtp(false);
    }
  };

  const handleVerifyMobileOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (mobileOtp.length !== 6) {
      toast({ title: 'Enter the 6-digit code', variant: 'destructive' });
      return;
    }
    const digits = mobileNumber.replace(/\D/g, '');
    const phone = `${dialCodeFor(mobileCountry)}${digits}`;
    setIsVerifyingMobileOtp(true);
    try {
      const { error } = await supabase.auth.verifyOtp({ phone, token: mobileOtp, type: 'sms' });
      if (error) {
        toast({ title: 'Invalid or expired code', description: error.message, variant: 'destructive' });
      } else {
        toast({ title: 'Welcome!', description: 'Signed in successfully.' });
        navigate('/dashboard', { replace: true });
      }
    } finally {
      setIsVerifyingMobileOtp(false);
    }
  };

  // ---- Email OTP handlers
  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    const emailResult = emailSchema.safeParse(otpEmail);
    if (!emailResult.success) {
      toast({ title: 'Invalid email', description: emailResult.error.errors[0].message, variant: 'destructive' });
      return;
    }
    if (!checkRateLimit('auth_otp_request', 3, 60000)) {
      const { resetIn } = getRateLimitRemaining('auth_otp_request');
      toast({ title: 'Too many attempts', description: `Please wait ${resetIn}s before requesting another code.`, variant: 'destructive' });
      return;
    }
    setIsSendingOtp(true);
    try {
      const { error } = await supabase.auth.signInWithOtp({
        email: emailResult.data,
        options: { shouldCreateUser: false, emailRedirectTo: `${window.location.origin}/dashboard` },
      });
      if (error) toast({ title: 'Could not send code', description: error.message, variant: 'destructive' });
      else { setOtpStep('verify'); toast({ title: 'Code sent', description: `Check ${emailResult.data} for your 6-digit login code.` }); }
    } finally { setIsSendingOtp(false); }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (otpCode.length !== 6) { toast({ title: 'Enter the 6-digit code', variant: 'destructive' }); return; }
    setIsVerifyingOtp(true);
    try {
      const { error } = await supabase.auth.verifyOtp({ email: otpEmail.trim().toLowerCase(), token: otpCode, type: 'email' });
      if (error) toast({ title: 'Invalid or expired code', description: error.message, variant: 'destructive' });
      else { toast({ title: 'Welcome back!', description: 'Signed in with OTP.' }); navigate('/dashboard', { replace: true }); }
    } finally { setIsVerifyingOtp(false); }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const rateLimitKey = `auth_${mode}`;
    if (!checkRateLimit(rateLimitKey, 5, 60000)) {
      const { resetIn } = getRateLimitRemaining(rateLimitKey);
      toast({ title: 'Too many attempts', description: `Please wait ${resetIn} seconds before trying again.`, variant: 'destructive' });
      return;
    }
    setIsSubmitting(true);
    try {
      const emailResult = emailSchema.safeParse(formData.email);
      if (!emailResult.success) { toast({ title: 'Invalid email', description: emailResult.error.errors[0].message, variant: 'destructive' }); setIsSubmitting(false); return; }
      const normalizedEmail = emailResult.data;

      if (mode === 'signup') {
        const passwordResult = strongPasswordSchema.safeParse(formData.password);
        if (!passwordResult.success) { toast({ title: 'Weak password', description: passwordResult.error.errors[0].message, variant: 'destructive' }); setIsSubmitting(false); return; }
        if (formData.password !== formData.confirmPassword) { toast({ title: 'Passwords do not match', variant: 'destructive' }); setIsSubmitting(false); return; }
        const nameResult = nameSchema.safeParse(formData.name);
        if (!nameResult.success) { toast({ title: 'Invalid name', description: nameResult.error.errors[0].message, variant: 'destructive' }); setIsSubmitting(false); return; }
        const phoneResult = phoneSchema.safeParse(formData.phone);
        if (!phoneResult.success) { toast({ title: 'Invalid phone number', description: phoneResult.error.errors[0].message, variant: 'destructive' }); setIsSubmitting(false); return; }
        const dialCode = COUNTRY_CODES.find((c) => c.country === countryCode)?.code || '';
        const fullPhone = formData.phone.trim() ? `${dialCode} ${formData.phone.trim()}` : '';
        const result = await signup(formData.name.trim(), normalizedEmail, formData.password, fullPhone);
        if (result.success) { toast({ title: 'Welcome to FinTrack!', description: result.message || 'Your account has been created successfully.' }); navigate('/dashboard'); }
        else toast({ title: 'Signup failed', description: result.error || 'Something went wrong. Please try again.', variant: 'destructive' });
      } else {
        if (!formData.password || formData.password.length < 6) { toast({ title: 'Invalid password', description: 'Password must be at least 6 characters.', variant: 'destructive' }); setIsSubmitting(false); return; }
        const result = await login(normalizedEmail, formData.password);
        if (result.success) {
          try {
            if (rememberMe) localStorage.setItem('fintrack_remember', JSON.stringify({ email: normalizedEmail, password: formData.password }));
            else localStorage.removeItem('fintrack_remember');
          } catch { /* ignore */ }
          toast({ title: 'Welcome back!', description: result.message || 'You have successfully logged in.' });
          navigate('/dashboard');
        } else toast({ title: 'Login failed', description: result.error || 'Invalid email or password.', variant: 'destructive' });
      }
    } catch {
      toast({ title: 'Error', description: 'Something went wrong. Please try again.', variant: 'destructive' });
    } finally { setIsSubmitting(false); }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
      </div>
    );
  }

  // ================= MOBILE OTP PRIMARY VIEW (CRED-style) =================
  if (primaryView === 'mobile') {
    return (
      <div className="min-h-screen w-full relative overflow-hidden bg-background flex flex-col">
        {/* Cinematic backdrop */}
        <div className="absolute inset-0">
          <img src={splashBg} alt="" aria-hidden="true" className="w-full h-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-b from-background/20 via-transparent to-background/70" />
          <div className="absolute inset-0 bg-gradient-to-t from-primary/10 via-transparent to-transparent" />
        </div>

        {/* Top brand mark */}
        <div className="relative z-10 pt-10 flex flex-col items-center gap-2">
          <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-primary to-primary/60 flex items-center justify-center shadow-lg shadow-primary/30">
            <Wallet className="w-5 h-5 text-primary-foreground" strokeWidth={2.5} />
          </div>
          <p className="text-[10px] tracking-[0.5em] uppercase text-muted-foreground">FinTrack</p>
        </div>

        {/* Bottom sheet */}
        <motion.div
          initial={{ y: 80, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
          className="relative z-10 mt-auto"
        >
          <div className="mx-4 mb-6 sm:mx-auto sm:max-w-md rounded-3xl bg-card/95 backdrop-blur-xl border border-border shadow-2xl p-6 sm:p-7">
            <AnimatePresence mode="wait">
              {mobileStep === 'enter' ? (
                <motion.form
                  key="enter"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.25 }}
                  onSubmit={handleSendMobileOtp}
                  className="space-y-5"
                >
                  <div className="rounded-2xl bg-muted/40 border border-border/60 px-5 py-6">
                    <p className="text-[11px] tracking-[0.35em] uppercase text-muted-foreground text-center mb-3">
                      Your Mobile Number
                    </p>
                    <div className="flex items-center justify-center gap-3">
                      <Select value={mobileCountry} onValueChange={setMobileCountry}>
                        <SelectTrigger className="w-[92px] h-10 border-0 bg-transparent font-display text-lg focus:ring-0 shadow-none">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent className="max-h-64">
                          {COUNTRY_CODES.map((c) => (
                            <SelectItem key={c.country} value={c.country}>
                              {c.flag} {c.code}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <input
                        type="tel"
                        inputMode="numeric"
                        autoFocus
                        maxLength={15}
                        placeholder="00000 00000"
                        value={mobileNumber}
                        onChange={(e) => setMobileNumber(e.target.value.replace(/[^\d\s]/g, ''))}
                        className="flex-1 bg-transparent border-0 outline-none text-3xl sm:text-4xl font-display font-semibold tracking-wider text-foreground placeholder:text-muted-foreground/40 text-center"
                      />
                    </div>
                  </div>

                  <label className="flex items-start gap-3 cursor-pointer select-none px-1">
                    <Checkbox
                      id="mobileAgree"
                      checked={mobileAgree}
                      onCheckedChange={(v) => setMobileAgree(v === true)}
                      className="mt-0.5"
                    />
                    <span className="text-xs text-muted-foreground leading-relaxed">
                      Allow FinTrack to securely access your account for sign-in and personalisation.
                    </span>
                  </label>

                  <Button
                    type="submit"
                    disabled={isSendingMobileOtp}
                    className="w-full h-14 rounded-xl bg-foreground text-background hover:bg-foreground/90 font-semibold tracking-wide text-base"
                  >
                    {isSendingMobileOtp ? (
                      <Loader2 className="w-5 h-5 animate-spin" />
                    ) : (
                      <>Get OTP <ArrowRight className="ml-2 w-4 h-4" /></>
                    )}
                  </Button>

                  <p className="text-center text-[11px] text-muted-foreground leading-relaxed">
                    by proceeding you agree to our{' '}
                    <Link to="/terms" className="underline text-foreground">terms of use</Link> &{' '}
                    <Link to="/privacy" className="underline text-foreground">privacy policy</Link>
                  </p>
                </motion.form>
              ) : (
                <motion.form
                  key="verify"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  transition={{ duration: 0.3 }}
                  onSubmit={handleVerifyMobileOtp}
                  className="space-y-5"
                >
                  <button
                    type="button"
                    onClick={() => { setMobileStep('enter'); setMobileOtp(''); }}
                    className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
                  >
                    <ChevronLeft className="w-4 h-4" /> Change number
                  </button>

                  <div className="rounded-2xl bg-muted/40 border border-border/60 px-5 py-6">
                    <p className="text-[11px] tracking-[0.35em] uppercase text-muted-foreground text-center mb-1">
                      Enter OTP
                    </p>
                    <p className="text-center text-sm text-foreground font-medium mb-4">
                      {dialCodeFor(mobileCountry)} {mobileNumber}
                    </p>
                    <div className="flex justify-center">
                      <InputOTP maxLength={6} value={mobileOtp} onChange={setMobileOtp} autoFocus>
                        <InputOTPGroup>
                          <InputOTPSlot index={0} />
                          <InputOTPSlot index={1} />
                          <InputOTPSlot index={2} />
                          <InputOTPSlot index={3} />
                          <InputOTPSlot index={4} />
                          <InputOTPSlot index={5} />
                        </InputOTPGroup>
                      </InputOTP>
                    </div>
                  </div>

                  <Button
                    type="submit"
                    disabled={isVerifyingMobileOtp}
                    className="w-full h-14 rounded-xl bg-foreground text-background hover:bg-foreground/90 font-semibold tracking-wide text-base"
                  >
                    {isVerifyingMobileOtp ? (
                      <Loader2 className="w-5 h-5 animate-spin" />
                    ) : (
                      <>Verify & Continue <ArrowRight className="ml-2 w-4 h-4" /></>
                    )}
                  </Button>

                  <button
                    type="button"
                    disabled={isSendingMobileOtp}
                    onClick={(e) => handleSendMobileOtp(e as any)}
                    className="w-full text-center text-xs text-primary hover:underline"
                  >
                    Resend OTP
                  </button>
                </motion.form>
              )}
            </AnimatePresence>

            <div className="mt-5 pt-4 border-t border-border/60 text-center">
              <button
                type="button"
                onClick={() => setPrimaryView('email')}
                className="text-xs text-muted-foreground hover:text-foreground"
              >
                Sign in with email & password instead
              </button>
            </div>
          </div>

          <p className="text-center text-[10px] tracking-widest uppercase text-muted-foreground/70 pb-4">
            Developed by Syed Safiur Rahaman
          </p>
        </motion.div>
      </div>
    );
  }

  // ================= EMAIL / PASSWORD FALLBACK VIEW =================
  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-6 relative overflow-hidden">
      <div className="absolute inset-0 splash-gradient" />
      <div className="absolute top-0 right-0 w-96 h-96 bg-primary/10 rounded-full blur-3xl" />
      <div className="absolute bottom-0 left-0 w-64 h-64 bg-primary/5 rounded-full blur-3xl" />

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="w-full max-w-md relative z-10"
      >
        <button
          type="button"
          onClick={() => setPrimaryView('mobile')}
          className="mb-4 flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
        >
          <ChevronLeft className="w-4 h-4" /> Back to mobile sign-in
        </button>

        <div className="flex flex-col items-center mb-6">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary to-primary/60 flex items-center justify-center shadow-xl shadow-primary/20 mb-3">
            <Wallet className="w-6 h-6 text-primary-foreground" />
          </div>
          <h1 className="text-2xl font-display font-bold gradient-text">FinTrack</h1>
        </div>

        <div className="glass-card auth-shell p-5 sm:p-6">
          <div className="flex gap-2 mb-6 p-1 bg-white/5 rounded-xl">
            <button onClick={() => setMode('login')} className={`flex-1 py-2 px-4 rounded-lg text-sm font-medium transition-all duration-300 ${mode === 'login' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground'}`}>Login</button>
            <button onClick={() => setMode('signup')} className={`flex-1 py-2 px-4 rounded-lg text-sm font-medium transition-all duration-300 ${mode === 'signup' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground'}`}>Sign Up</button>
          </div>

          {mode === 'login' && (
            <div className="flex gap-2 mb-4 p-1 bg-white/5 rounded-xl">
              <button type="button" onClick={() => { setLoginMethod('password'); setOtpStep('request'); setOtpCode(''); }} className={`flex-1 py-1.5 px-3 rounded-lg text-xs font-medium transition-all flex items-center justify-center gap-1.5 ${loginMethod === 'password' ? 'bg-primary/20 text-primary' : 'text-muted-foreground hover:text-foreground'}`}>
                <Lock className="w-3.5 h-3.5" /> Email & Password
              </button>
              <button type="button" onClick={() => { setLoginMethod('otp'); setOtpStep('request'); setOtpCode(''); }} className={`flex-1 py-1.5 px-3 rounded-lg text-xs font-medium transition-all flex items-center justify-center gap-1.5 ${loginMethod === 'otp' ? 'bg-primary/20 text-primary' : 'text-muted-foreground hover:text-foreground'}`}>
                <KeyRound className="w-3.5 h-3.5" /> Email OTP
              </button>
            </div>
          )}

          {mode === 'login' && loginMethod === 'otp' ? (
            <motion.form key="otp" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} onSubmit={otpStep === 'request' ? handleSendOtp : handleVerifyOtp} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="otp-email" className="text-sm font-medium">Email Address</Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                  <Input id="otp-email" type="email" placeholder="Enter your email" value={otpEmail} onChange={(e) => setOtpEmail(e.target.value)} disabled={otpStep === 'verify'} className="pl-10 bg-white/5 border-white/10 focus:border-primary" required />
                </div>
              </div>
              {otpStep === 'verify' && (
                <div className="space-y-2">
                  <Label className="text-sm font-medium">Enter 6-digit code</Label>
                  <div className="flex justify-center">
                    <InputOTP maxLength={6} value={otpCode} onChange={setOtpCode}>
                      <InputOTPGroup>
                        <InputOTPSlot index={0} /><InputOTPSlot index={1} /><InputOTPSlot index={2} />
                        <InputOTPSlot index={3} /><InputOTPSlot index={4} /><InputOTPSlot index={5} />
                      </InputOTPGroup>
                    </InputOTP>
                  </div>
                  <button type="button" onClick={() => { setOtpStep('request'); setOtpCode(''); }} className="text-xs text-primary hover:underline">Use a different email</button>
                </div>
              )}
              <Button type="submit" disabled={isSendingOtp || isVerifyingOtp} className="auth-cta w-full bg-primary hover:bg-primary/90 text-primary-foreground font-semibold text-sm">
                {isSendingOtp || isVerifyingOtp ? <Loader2 className="w-4 h-4 animate-spin" /> : otpStep === 'request' ? (<>Send Login Code <ArrowRight className="ml-2 w-4 h-4" /></>) : (<>Verify & Login <ArrowRight className="ml-2 w-4 h-4" /></>)}
              </Button>
              {otpStep === 'verify' && (
                <Button type="button" variant="ghost" disabled={isSendingOtp} onClick={(e) => handleSendOtp(e as any)} className="w-full text-xs">Resend code</Button>
              )}
            </motion.form>
          ) : (
            <AnimatePresence mode="wait">
              <motion.form key={mode} initial={{ opacity: 0, x: mode === 'login' ? -20 : 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: mode === 'login' ? 20 : -20 }} transition={{ duration: 0.3 }} onSubmit={handleSubmit} className="space-y-4" autoComplete={mode === 'signup' ? 'off' : 'on'}>
                {mode === 'signup' && (
                  <div className="space-y-2">
                    <Label htmlFor="name" className="text-sm font-medium">Full Name</Label>
                    <div className="relative">
                      <User className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                      <Input id="name" type="text" placeholder="Your full name" value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} className="pl-10 bg-white/5 border-white/10 focus:border-primary" autoComplete="off" required />
                    </div>
                  </div>
                )}
                {mode === 'signup' && (
                  <div className="space-y-2">
                    <Label htmlFor="phone" className="text-sm font-medium">Phone Number (Optional)</Label>
                    <div className="flex gap-2">
                      <Select value={countryCode} onValueChange={(v) => setCountryCode(v)}>
                        <SelectTrigger className="w-[110px] bg-white/5 border-white/10 focus:border-primary"><SelectValue /></SelectTrigger>
                        <SelectContent className="max-h-60">
                          {COUNTRY_CODES.map((c) => (<SelectItem key={c.country} value={c.country}>{c.flag} {c.code}</SelectItem>))}
                        </SelectContent>
                      </Select>
                      <div className="relative flex-1">
                        <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                        <Input id="phone" type="tel" placeholder="Enter your mobile number" value={formData.phone} onChange={(e) => setFormData({ ...formData, phone: e.target.value })} className="pl-10 bg-white/5 border-white/10 focus:border-primary" autoComplete="off" />
                      </div>
                    </div>
                  </div>
                )}
                <div className="space-y-2">
                  <Label htmlFor="email" className="text-sm font-medium">Email Address</Label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                    <Input id="email" type="email" placeholder="Enter your email" value={formData.email} onChange={(e) => setFormData({ ...formData, email: e.target.value })} className="pl-10 bg-white/5 border-white/10 focus:border-primary" autoComplete={mode === 'signup' ? 'off' : 'email'} required />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="password" className="text-sm font-medium">Password</Label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                    <Input id="password" type={showPassword ? 'text' : 'password'} placeholder="••••••••" value={formData.password} onChange={(e) => setFormData({ ...formData, password: e.target.value })} className="pl-10 pr-10 bg-white/5 border-white/10 focus:border-primary" autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} required />
                    <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                      {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                    </button>
                  </div>
                  {mode === 'signup' && formData.password && (<PasswordStrengthIndicator password={formData.password} />)}
                </div>
                {mode === 'signup' && (
                  <div className="space-y-2">
                    <Label htmlFor="confirmPassword" className="text-sm font-medium">Confirm Password</Label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                      <Input id="confirmPassword" type={showPassword ? 'text' : 'password'} placeholder="••••••••" value={formData.confirmPassword} onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })} className="pl-10 bg-white/5 border-white/10 focus:border-primary" autoComplete="new-password" required />
                    </div>
                  </div>
                )}
                {mode === 'login' && (
                  <div className="flex items-center justify-between">
                    <label htmlFor="rememberMe" className="flex items-center gap-2 cursor-pointer select-none">
                      <Checkbox id="rememberMe" checked={rememberMe} onCheckedChange={(checked) => setRememberMe(checked === true)} />
                      <span className="text-sm text-muted-foreground">Remember me</span>
                    </label>
                    <Link to="/forgot-password" className="text-sm text-primary hover:underline">Forgot password?</Link>
                  </div>
                )}
                <Button type="submit" disabled={isSubmitting} className="auth-cta w-full bg-primary hover:bg-primary/90 text-primary-foreground font-semibold text-sm">
                  {isSubmitting ? (<div className="w-4 h-4 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin" />) : (<>{mode === 'login' ? 'Login' : 'Create Account'}<ArrowRight className="ml-2 w-4 h-4" /></>)}
                </Button>
                <div className="relative my-2">
                  <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-white/10" /></div>
                  <div className="relative flex justify-center text-xs uppercase"><span className="bg-card px-2 text-muted-foreground">or</span></div>
                </div>
                <Button type="button" variant="outline" className="auth-cta w-full border-white/10 hover:bg-white/5 text-sm"
                  onClick={async () => {
                    try {
                      const result = await lovable.auth.signInWithOAuth('google', { redirect_uri: window.location.origin });
                      if (result.error) { toast({ title: 'Google sign-in failed', description: (result.error as Error)?.message || 'Something went wrong.', variant: 'destructive' }); return; }
                      if (result.redirected) return;
                      toast({ title: 'Welcome!', description: 'Signed in with Google.' });
                      navigate('/dashboard', { replace: true });
                    } catch (err) {
                      toast({ title: 'Google sign-in failed', description: err instanceof Error ? err.message : 'Unexpected error.', variant: 'destructive' });
                    }
                  }}>
                  <svg className="w-5 h-5 mr-2" viewBox="0 0 24 24">
                    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" />
                    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                    <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
                  </svg>
                  Continue with Google
                </Button>
              </motion.form>
            </AnimatePresence>
          )}
        </div>

        <p className="text-center text-sm text-muted-foreground mt-6">
          By continuing, you agree to our{' '}
          <Link to="/terms" className="text-primary hover:underline">Terms</Link> and{' '}
          <Link to="/privacy" className="text-primary hover:underline">Privacy Policy</Link>
        </p>
      </motion.div>
    </div>
  );
}
