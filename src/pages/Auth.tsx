import { useState, useEffect } from 'react';
import { useNavigate, Link, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Wallet, Mail, Lock, User, ArrowRight, Eye, EyeOff, Phone, Loader2, MailCheck } from 'lucide-react';
import { Checkbox } from '@/components/ui/checkbox';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useApp } from '@/contexts/AppContext';
import { toast } from '@/hooks/use-toast';
import { PasswordStrengthIndicator } from '@/components/auth/PasswordStrengthIndicator';
import { lovable } from '@/integrations/lovable/index';
import { RouteSeo } from '@/components/Seo';
import {
  emailSchema,
  strongPasswordSchema,
  nameSchema,
  phoneSchema,
  checkRateLimit,
  getRateLimitRemaining,
} from '@/lib/security';

const COUNTRY_CODES = ([
  { country: 'United States', code: '+1', flag: '🇺🇸' },
  { country: 'United Kingdom', code: '+44', flag: '🇬🇧' },
  { country: 'India', code: '+91', flag: '🇮🇳' },
  { country: 'Canada', code: '+1', flag: '🇨🇦' },
  { country: 'Australia', code: '+61', flag: '🇦🇺' },
  { country: 'Germany', code: '+49', flag: '🇩🇪' },
  { country: 'France', code: '+33', flag: '🇫🇷' },
  { country: 'Singapore', code: '+65', flag: '🇸🇬' },
  { country: 'UAE', code: '+971', flag: '🇦🇪' },
  { country: 'Pakistan', code: '+92', flag: '🇵🇰' },
  { country: 'Bangladesh', code: '+880', flag: '🇧🇩' },
] as const).slice().sort((a, b) => a.country.localeCompare(b.country));

type AuthMode = 'login' | 'signup';

export default function Auth() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { login, signup, isAuthenticated, isLoading } = useApp();

  const [mode, setMode] = useState<AuthMode>('login');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [countryCode, setCountryCode] = useState('India');
  const [rememberMe, setRememberMe] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
  });
  const [errors, setErrors] = useState<{
    name?: string; email?: string; phone?: string; password?: string; confirmPassword?: string; form?: string;
  }>({});
  const [notice, setNotice] = useState<string | null>(null);
  const [pendingVerifyEmail, setPendingVerifyEmail] = useState<string | null>(null);
  const [isResending, setIsResending] = useState(false);

  useEffect(() => {
    if (searchParams.get('reason') === 'session-expired') {
      setNotice('Your session has expired. Please sign in again to continue.');
      searchParams.delete('reason');
      setSearchParams(searchParams, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  useEffect(() => {
    if (!isLoading && isAuthenticated) navigate('/dashboard', { replace: true });
  }, [isAuthenticated, isLoading, navigate]);

  useEffect(() => {
    const savedEmail = localStorage.getItem('fintrack_remembered_email');
    if (savedEmail) {
      setFormData((current) => ({ ...current, email: savedEmail }));
      setRememberMe(true);
    }
  }, []);

  useEffect(() => {
    setErrors({});
    setPendingVerifyEmail(null);
  }, [mode]);

  const handleResendVerification = async () => {
    if (!pendingVerifyEmail) return;
    setIsResending(true);
    try {
      const { error } = await supabase.auth.resend({
        type: 'signup',
        email: pendingVerifyEmail,
        options: { emailRedirectTo: `${window.location.origin}/` },
      });
      if (error) {
        toast({ title: 'Could not resend', description: error.message, variant: 'destructive' });
      } else {
        toast({ title: 'Verification email sent', description: `Check ${pendingVerifyEmail} for the confirmation link.` });
      }
    } catch {
      toast({ title: 'Network error', description: 'Please try again.', variant: 'destructive' });
    } finally {
      setIsResending(false);
    }
  };


  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors({});
    setNotice(null);
    const rateLimitKey = `auth_${mode}`;
    if (!checkRateLimit(rateLimitKey, 5, 60000)) {
      const { resetIn } = getRateLimitRemaining(rateLimitKey);
      setErrors({ form: `Too many attempts. Please wait ${resetIn}s and try again.` });
      return;
    }
    setIsSubmitting(true);
    try {
      const nextErrors: typeof errors = {};
      const emailResult = emailSchema.safeParse(formData.email);
      if (!emailResult.success) nextErrors.email = emailResult.error.errors[0].message;
      const normalizedEmail = emailResult.success ? emailResult.data : formData.email.trim().toLowerCase();

      if (mode === 'signup') {
        const nameResult = nameSchema.safeParse(formData.name);
        if (!nameResult.success) nextErrors.name = nameResult.error.errors[0].message;
        const phoneResult = phoneSchema.safeParse(formData.phone);
        if (!phoneResult.success) nextErrors.phone = phoneResult.error.errors[0].message;
        const passwordResult = strongPasswordSchema.safeParse(formData.password);
        if (!passwordResult.success) nextErrors.password = passwordResult.error.errors[0].message;
        if (formData.password && formData.password !== formData.confirmPassword) {
          nextErrors.confirmPassword = 'Passwords do not match.';
        }
      } else {
        if (!formData.password) nextErrors.password = 'Password is required.';
        else if (formData.password.length < 6) nextErrors.password = 'Password must be at least 6 characters.';
      }

      if (Object.keys(nextErrors).length > 0) {
        setErrors(nextErrors);
        setIsSubmitting(false);
        return;
      }

      if (mode === 'signup') {
        const dialCode = COUNTRY_CODES.find((c) => c.country === countryCode)?.code || '';
        const fullPhone = formData.phone.trim() ? `${dialCode} ${formData.phone.trim()}` : '';
        try {
          const result = await signup(formData.name.trim(), normalizedEmail, formData.password, fullPhone);
          if (result.success) {
            toast({ title: 'Welcome to FinTrack!', description: result.message || 'Account created.' });
            const needsVerify = result.message?.toLowerCase().includes('verify');
            if (isAuthenticated || !needsVerify) {
              navigate('/dashboard', { replace: true });
            } else {
              setPendingVerifyEmail(normalizedEmail);
              setNotice(`We've sent a verification link to ${normalizedEmail}. Please confirm your email to continue.`);
            }
          } else {
            setErrors({ form: result.error || 'Sign up failed. Please try again.' });
          }
        } catch (err: any) {
          setErrors({ form: 'Network error. Check your connection and try again.' });
        }
      } else {
        try {
          const result = await login(normalizedEmail, formData.password);
          if (result.success) {
            if (rememberMe) localStorage.setItem('fintrack_remembered_email', normalizedEmail);
            else localStorage.removeItem('fintrack_remembered_email');
            toast({ title: 'Welcome back!', description: result.message || 'Signed in.' });
            navigate('/dashboard', { replace: true });
          } else {
            const msg = result.error || 'Invalid email or password.';
            if (/verify.*email|email.*not confirmed|confirm.*email/i.test(msg)) {
              setPendingVerifyEmail(normalizedEmail);
              setErrors({ form: msg });
            } else if (/email/i.test(msg) && /password/i.test(msg)) {
              setErrors({ email: ' ', password: ' ', form: msg });
            } else {
              setErrors({ form: msg });
            }
          }
        } catch (err: any) {
          setErrors({ form: 'Network error. Check your connection and try again.' });
        }
      }
    } finally {
      setIsSubmitting(false);
    }
  };


  const handleGoogle = async () => {
    try {
      const result = await lovable.auth.signInWithOAuth('google', { redirect_uri: window.location.origin });
      if (result.error) {
        toast({ title: 'Google sign-in failed', description: String(result.error), variant: 'destructive' });
        return;
      }
      if (result.redirected) return;
      navigate('/dashboard', { replace: true });
    } catch (e: any) {
      toast({ title: 'Google sign-in failed', description: e?.message || 'Try again', variant: 'destructive' });
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#050b09]">
      <RouteSeo path="/auth" />
        <div className="w-8 h-8 border-2 border-emerald-500/30 border-t-emerald-400 rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen w-full bg-[radial-gradient(ellipse_at_top,#0d2a20_0%,#050b09_70%)] text-slate-100 flex flex-col items-center px-5 py-8">
      {/* Brand */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="flex flex-col items-center gap-3 mt-2"
      >
        <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-emerald-400 to-emerald-500 flex items-center justify-center shadow-lg shadow-emerald-500/30">
          <Wallet className="w-8 h-8 text-emerald-950" strokeWidth={2.4} />
        </div>
        <h1 className="text-3xl font-display font-bold text-emerald-400">FinTrack<span className="sr-only"> — Sign in to your finance tracker</span></h1>
      </motion.div>

      {/* Card */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.1 }}
        className="w-full max-w-md mt-6 rounded-3xl bg-slate-900/70 border border-slate-800 backdrop-blur-xl p-6 sm:p-7 shadow-2xl"
      >
        {/* Tabs */}
        <div className="flex bg-slate-800/70 rounded-full p-1 mb-6">
          {(['login', 'signup'] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMode(m)}
              className={`flex-1 py-2.5 rounded-full text-sm font-semibold transition-all ${
                mode === m
                  ? 'bg-emerald-400 text-emerald-950 shadow'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              {m === 'login' ? 'Login' : 'Sign Up'}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          {notice && (
            <div
              role="status"
              className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-sm text-emerald-200"
            >
              {notice}
            </div>
          )}
          {errors.form && (
            <div
              role="alert"
              className="rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-sm text-red-300"
            >
              {errors.form}
            </div>
          )}
          {pendingVerifyEmail && (
            <button
              type="button"
              onClick={handleResendVerification}
              disabled={isResending}
              className="w-full flex items-center justify-center gap-2 rounded-lg border border-emerald-500/40 bg-emerald-500/5 px-3 py-2 text-sm font-medium text-emerald-300 hover:bg-emerald-500/10 disabled:opacity-60"
            >
              {isResending
                ? <><Loader2 className="w-4 h-4 animate-spin" /> Sending...</>
                : <><MailCheck className="w-4 h-4" /> Resend verification email</>}
            </button>
          )}
          {mode === 'signup' && (
            <div className="space-y-1.5">
              <Label className="text-slate-200 text-sm font-semibold">Full Name</Label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <Input
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="Your name"
                  aria-invalid={!!errors.name}
                  className={`pl-10 h-12 bg-slate-800/60 text-slate-100 placeholder:text-slate-500 focus-visible:ring-emerald-400 ${errors.name ? 'border-red-500/60' : 'border-slate-700'}`}
                />
              </div>
              {errors.name && <p className="text-xs text-red-400">{errors.name}</p>}
            </div>
          )}

          <div className="space-y-1.5">
            <Label className="text-slate-200 text-sm font-semibold">Email Address</Label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <Input
                type="email"
                autoComplete="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                placeholder="you@example.com"
                aria-invalid={!!errors.email}
                className={`pl-10 h-12 bg-slate-800/60 text-slate-100 placeholder:text-slate-500 focus-visible:ring-emerald-400 ${errors.email ? 'border-red-500/60' : 'border-slate-700'}`}
              />
            </div>
            {errors.email && errors.email.trim() && <p className="text-xs text-red-400">{errors.email}</p>}
          </div>

          {mode === 'signup' && (
            <div className="space-y-1.5">
              <Label className="text-slate-200 text-sm font-semibold">Phone</Label>
              <div className="flex gap-2">
                <Select value={countryCode} onValueChange={setCountryCode}>
                  <SelectTrigger className="w-[110px] h-12 bg-slate-800/60 border-slate-700 text-slate-100">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="max-h-60">
                    {COUNTRY_CODES.map((c) => (
                      <SelectItem key={c.country} value={c.country}>{c.flag} {c.code}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <div className="relative flex-1">
                  <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <Input
                    type="tel"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    placeholder="Phone number"
                    aria-invalid={!!errors.phone}
                    className={`pl-10 h-12 bg-slate-800/60 text-slate-100 placeholder:text-slate-500 focus-visible:ring-emerald-400 ${errors.phone ? 'border-red-500/60' : 'border-slate-700'}`}
                  />
                </div>
              </div>
              {errors.phone && <p className="text-xs text-red-400">{errors.phone}</p>}
            </div>
          )}

          <div className="space-y-1.5">
            <Label className="text-slate-200 text-sm font-semibold">Password</Label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <Input
                type={showPassword ? 'text' : 'password'}
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                value={formData.password}
                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                placeholder="••••••••"
                aria-invalid={!!errors.password}
                className={`pl-10 pr-10 h-12 bg-slate-800/60 text-slate-100 placeholder:text-slate-500 focus-visible:ring-emerald-400 ${errors.password ? 'border-red-500/60' : 'border-slate-700'}`}
              />
              <button
                type="button"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                onClick={() => setShowPassword((s) => !s)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-emerald-400"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            {errors.password && errors.password.trim() && <p className="text-xs text-red-400">{errors.password}</p>}
            {mode === 'signup' && formData.password && (
              <PasswordStrengthIndicator password={formData.password} />
            )}
          </div>

          {mode === 'signup' && (
            <div className="space-y-1.5">
              <Label className="text-slate-200 text-sm font-semibold">Confirm Password</Label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <Input
                  type={showPassword ? 'text' : 'password'}
                  value={formData.confirmPassword}
                  onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                  placeholder="••••••••"
                  aria-invalid={!!errors.confirmPassword}
                  className={`pl-10 h-12 bg-slate-800/60 text-slate-100 placeholder:text-slate-500 focus-visible:ring-emerald-400 ${errors.confirmPassword ? 'border-red-500/60' : 'border-slate-700'}`}
                />
              </div>
              {errors.confirmPassword && <p className="text-xs text-red-400">{errors.confirmPassword}</p>}
            </div>
          )}

          {mode === 'login' && (
            <div className="flex items-center justify-between gap-3">
              <label htmlFor="remember-me" className="flex items-center gap-2 text-sm text-slate-300 cursor-pointer">
                <Checkbox
                  id="remember-me"
                  checked={rememberMe}
                  onCheckedChange={(checked) => {
                    const enabled = checked === true;
                    setRememberMe(enabled);
                    if (!enabled) localStorage.removeItem('fintrack_remembered_email');
                  }}
                  className="border-slate-600 data-[state=checked]:bg-emerald-400 data-[state=checked]:text-emerald-950"
                />
                Remember me
              </label>
              <Link to="/forgot-password" className="text-sm text-emerald-400 hover:text-emerald-300 font-medium">
                Forgot password?
              </Link>
            </div>
          )}

          <Button
            type="submit"
            disabled={isSubmitting}
            className="w-full h-12 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-emerald-950 font-semibold text-base"
          >
            {isSubmitting ? (
              <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> {mode === 'login' ? 'Signing in...' : 'Creating account...'}</>
            ) : (
              <>{mode === 'login' ? 'Login' : 'Sign Up'} <ArrowRight className="ml-2 w-4 h-4" /></>
            )}
          </Button>


          <div className="flex items-center gap-3 py-1">
            <div className="flex-1 h-px bg-slate-700" />
            <span className="text-xs text-slate-400 tracking-widest">OR</span>
            <div className="flex-1 h-px bg-slate-700" />
          </div>

          <button
            type="button"
            onClick={handleGoogle}
            className="w-full h-12 rounded-xl bg-slate-800/70 border border-slate-700 hover:bg-slate-800 text-slate-100 font-semibold flex items-center justify-center gap-3 transition-colors"
          >
            <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
              <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.5l6.8-6.8C35.9 2.4 30.4 0 24 0 14.6 0 6.5 5.4 2.6 13.3l7.9 6.1C12.4 13.1 17.7 9.5 24 9.5z"/>
              <path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.9 7.2l7.6 5.9c4.4-4.1 7.1-10.1 7.1-17.6z"/>
              <path fill="#FBBC05" d="M10.5 28.6c-.5-1.5-.8-3-.8-4.6s.3-3.1.8-4.6l-7.9-6.1C.9 16.6 0 20.2 0 24s.9 7.4 2.6 10.7l7.9-6.1z"/>
              <path fill="#34A853" d="M24 48c6.4 0 11.8-2.1 15.7-5.8l-7.6-5.9c-2.1 1.4-4.8 2.3-8.1 2.3-6.3 0-11.6-3.6-13.5-9.9l-7.9 6.1C6.5 42.6 14.6 48 24 48z"/>
            </svg>
            Continue with Google
          </button>

          <p className="text-center text-xs text-slate-400 pt-2">Developed by Safiur Rahaman</p>
        </form>
      </motion.div>

      <p className="text-xs text-slate-400 mt-5 text-center">
        By continuing, you agree to our{' '}
        <Link to="/terms" className="text-emerald-400">Terms</Link> and{' '}
        <Link to="/privacy" className="text-emerald-400">Privacy Policy</Link>
      </p>
    </div>
  );
}
