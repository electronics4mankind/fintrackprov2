import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Wallet, TrendingUp, PiggyBank, BarChart3 } from 'lucide-react';

const TOTAL_DURATION = 10000; // 10 seconds
const INTRO_DURATION = 2800; // first ~2.8s shows just the app icon + name

export default function Splash() {
  const navigate = useNavigate();
  const [progress, setProgress] = useState(0);
  const [currentPhase, setCurrentPhase] = useState(0);
  const [showIntro, setShowIntro] = useState(true);

  const phases = [
    { icon: Wallet, text: 'Track Every Penny' },
    { icon: TrendingUp, text: 'Watch Your Growth' },
    { icon: PiggyBank, text: 'Save Smartly' },
    { icon: BarChart3, text: 'Powerful Insights' },
  ];

  useEffect(() => {
    const interval = 50;
    const increment = (100 / TOTAL_DURATION) * interval;

    const timer = setInterval(() => {
      setProgress(prev => {
        if (prev >= 100) {
          clearInterval(timer);
          navigate('/auth');
          return 100;
        }
        return prev + increment;
      });
    }, interval);

    const introTimer = setTimeout(() => setShowIntro(false), INTRO_DURATION);

    const featuresDuration = TOTAL_DURATION - INTRO_DURATION;
    const phaseInterval = featuresDuration / phases.length;
    const phaseTimer = setInterval(() => {
      setCurrentPhase(prev => (prev + 1) % phases.length);
    }, phaseInterval);

    return () => {
      clearInterval(timer);
      clearInterval(phaseTimer);
      clearTimeout(introTimer);
    };
  }, [navigate]);

  const CurrentIcon = phases[currentPhase].icon;

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center relative overflow-hidden">
      {/* Background Effects */}
      <div className="absolute inset-0 splash-gradient" />
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-primary/10 rounded-full blur-3xl animate-pulse-slow" />
      <div className="absolute bottom-1/4 right-1/4 w-64 h-64 bg-primary/5 rounded-full blur-3xl animate-pulse-slow" style={{ animationDelay: '1.5s' }} />

      <AnimatePresence mode="wait">
        {showIntro ? (
          /* INTRO: large centered app icon + name only */
          <motion.div
            key="intro"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            transition={{ duration: 0.6 }}
            className="relative z-10 flex flex-col items-center gap-8 px-6"
          >
            <motion.div
              initial={{ scale: 0, rotate: -180 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ duration: 1, type: 'spring', stiffness: 90 }}
              className="relative"
            >
              <div className="w-36 h-36 sm:w-40 sm:h-40 rounded-[2rem] bg-gradient-to-br from-primary to-primary/60 flex items-center justify-center shadow-2xl shadow-primary/40">
                <Wallet className="w-20 h-20 sm:w-24 sm:h-24 text-primary-foreground" />
              </div>
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 20, repeat: Infinity, ease: 'linear' }}
                className="absolute -inset-5 rounded-full border-2 border-dashed border-primary/30"
              />
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5, duration: 0.8 }}
              className="text-center"
            >
              <h1 className="text-5xl sm:text-6xl font-display font-bold gradient-text mb-3">
                FinTrack
              </h1>
              <p className="text-muted-foreground text-lg">
                Your Personal Finance Companion
              </p>
            </motion.div>
          </motion.div>
        ) : (
          /* MAIN: compact icon + name, feature phases, progress */
          <motion.div
            key="main"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="relative z-10 flex flex-col items-center gap-8 px-6"
          >
            <div className="relative">
              <div className="w-28 h-28 rounded-3xl bg-gradient-to-br from-primary to-primary/60 flex items-center justify-center shadow-2xl shadow-primary/30">
                <Wallet className="w-14 h-14 text-primary-foreground" />
              </div>
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 20, repeat: Infinity, ease: 'linear' }}
                className="absolute -inset-4 rounded-full border-2 border-dashed border-primary/30"
              />
            </div>

            <div className="text-center">
              <h1 className="text-4xl sm:text-5xl font-display font-bold gradient-text mb-2">
                FinTrack
              </h1>
              <p className="text-muted-foreground text-lg">
                Your Personal Finance Companion
              </p>
            </div>

            <div className="h-20 flex flex-col items-center justify-center">
              <AnimatePresence mode="wait">
                <motion.div
                  key={currentPhase}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  transition={{ duration: 0.5 }}
                  className="flex flex-col items-center gap-3"
                >
                  <div className="w-16 h-16 rounded-2xl bg-white/5 backdrop-blur-xl flex items-center justify-center">
                    <CurrentIcon className="w-8 h-8 text-primary" />
                  </div>
                  <p className="text-foreground font-medium text-lg">
                    {phases[currentPhase].text}
                  </p>
                </motion.div>
              </AnimatePresence>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Progress Bar - always visible, reflects full 10s */}
      <motion.div
        initial={{ opacity: 0, scaleX: 0 }}
        animate={{ opacity: 1, scaleX: 1 }}
        transition={{ delay: 0.8, duration: 0.5 }}
        className="absolute bottom-20 w-64 sm:w-80 z-10"
      >
        <div className="h-1.5 bg-white/10 rounded-full overflow-hidden">
          <motion.div
            className="h-full bg-gradient-to-r from-primary to-primary/60 rounded-full"
            style={{ width: `${progress}%` }}
          />
        </div>
        <p className="text-center text-sm text-muted-foreground mt-3">
          Loading your experience...
        </p>
      </motion.div>

      {/* Footer */}
      <motion.p
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 2 }}
        className="absolute bottom-8 text-sm text-muted-foreground"
      >
        Secure • Private • Powerful
      </motion.p>
    </div>
  );
}
