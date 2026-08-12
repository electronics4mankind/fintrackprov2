import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Wallet } from 'lucide-react';
import { useApp } from '@/contexts/AppContext';
import { Seo } from '@/components/Seo';

export default function Splash() {
  const navigate = useNavigate();
  const { isAuthenticated, isLoading } = useApp();

  useEffect(() => {
    if (isLoading) return;
    // Authenticated users skip splash and land on dashboard directly.
    if (isAuthenticated) {
      navigate('/dashboard', { replace: true });
      return;
    }
    const t = setTimeout(() => navigate('/auth', { replace: true }), 15000);
    return () => clearTimeout(t);
  }, [navigate, isAuthenticated, isLoading]);

  return (
    <div className="min-h-screen w-full relative overflow-hidden flex flex-col items-center justify-center bg-[radial-gradient(ellipse_at_center,#0d2a20_0%,#050b09_70%)] text-emerald-400 px-6">
      <Seo
        title="FinTrack — Track Every Penny of Your Money"
        description="FinTrack is a personal finance companion for tracking income and expenses, setting budgets and savings goals, and exporting professional reports."
        path="/"
      />

      {/* Dashed ring + icon */}
      <motion.div
        initial={{ scale: 0.85, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
        className="relative flex items-center justify-center"
      >
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 22, ease: 'linear', repeat: Infinity }}
          className="absolute w-52 h-52 rounded-full border-2 border-dashed border-emerald-500/40"
        />
        <div className="w-28 h-28 rounded-3xl bg-gradient-to-br from-emerald-400 to-emerald-500 flex items-center justify-center shadow-2xl shadow-emerald-500/30">
          <Wallet className="w-14 h-14 text-emerald-950" strokeWidth={2.2} />
        </div>
      </motion.div>

      {/* Brand */}
      <motion.h1
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4, duration: 0.6 }}
        className="mt-12 text-5xl font-display font-bold text-emerald-400"
      >
        FinTrack<span className="sr-only"> — Personal Finance &amp; Expense Tracker</span>
      </motion.h1>
      <motion.p
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.7, duration: 0.6 }}
        className="mt-3 text-lg text-slate-200/90 text-center"
      >
        Your Personal Finance Companion
      </motion.p>

      {/* Sub icon + tagline */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 1.1, duration: 0.6 }}
        className="mt-10 flex flex-col items-center gap-3"
      >
        <div className="w-12 h-12 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center">
          <Wallet className="w-6 h-6 text-emerald-500/70" strokeWidth={2} />
        </div>
        <p className="text-sm text-slate-400/80 tracking-wide">Track Every Penny</p>
      </motion.div>

      <p className="absolute bottom-4 left-0 right-0 px-4 text-center text-[10px] leading-relaxed text-slate-500">
        © 2026 Syed Safiur Rahaman. Conceptualized &amp; Developed with AI-Assisted Coding. ❤️
      </p>
    </div>
  );
}
