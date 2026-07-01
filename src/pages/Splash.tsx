import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Wallet } from 'lucide-react';
import splashBg from '@/assets/splash-arches.jpg';

const TOTAL_DURATION = 6500;
const OUTRO_START = 4200;

export default function Splash() {
  const navigate = useNavigate();
  const [showOutro, setShowOutro] = useState(false);

  useEffect(() => {
    const outroTimer = setTimeout(() => setShowOutro(true), OUTRO_START);
    const navTimer = setTimeout(() => navigate('/auth'), TOTAL_DURATION);
    return () => {
      clearTimeout(outroTimer);
      clearTimeout(navTimer);
    };
  }, [navigate]);

  return (
    <div className="min-h-screen w-full bg-background relative overflow-hidden flex flex-col">
      {/* Cinematic architectural background with slow pan/zoom */}
      <motion.div
        initial={{ scale: 1.15, y: -20 }}
        animate={{ scale: 1.0, y: 0 }}
        transition={{ duration: 6.5, ease: 'easeOut' }}
        className="absolute inset-0"
      >
        <img
          src={splashBg}
          alt=""
          aria-hidden="true"
          className="w-full h-full object-cover"
        />
      </motion.div>

      {/* Soft primary tint + vignette to keep FinTrack color identity */}
      <div className="absolute inset-0 bg-gradient-to-b from-primary/10 via-transparent to-background/80" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_40%,hsl(var(--background)/0.55)_100%)]" />

      {/* Bottom outro: small shield logo + WELCOME / TO FINTRACK */}
      <div className="relative z-10 mt-auto pb-16 sm:pb-20 flex flex-col items-center">
        <AnimatePresence>
          {showOutro && (
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 1.1, ease: [0.22, 1, 0.36, 1] }}
              className="flex flex-col items-center gap-3 px-8"
            >
              <motion.div
                initial={{ scale: 0.6, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ delay: 0.1, duration: 0.7 }}
                className="w-10 h-10 rounded-lg bg-gradient-to-br from-primary to-primary/60 flex items-center justify-center shadow-lg shadow-primary/30"
              >
                <Wallet className="w-5 h-5 text-primary-foreground" strokeWidth={2.5} />
              </motion.div>

              <motion.h1
                initial={{ letterSpacing: '0.02em', opacity: 0 }}
                animate={{ letterSpacing: '0.35em', opacity: 1 }}
                transition={{ delay: 0.3, duration: 1.2 }}
                className="text-3xl sm:text-4xl font-display font-bold text-foreground uppercase"
              >
                Welcome
              </motion.h1>

              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.9, duration: 0.8 }}
                className="text-xs sm:text-sm tracking-[0.5em] uppercase text-muted-foreground font-medium"
              >
                To FinTrack
              </motion.p>
            </motion.div>
          )}
        </AnimatePresence>

        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1.5 }}
          className="absolute bottom-4 text-[10px] tracking-widest uppercase text-muted-foreground/70"
        >
          Developed by Syed Safiur Rahaman
        </motion.p>
      </div>
    </div>
  );
}
