import { motion } from 'framer-motion';
import { ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { AppLayout } from '@/components/layout/AppLayout';
import { useNavigate } from 'react-router-dom';
import { goBackToMore } from '@/lib/navigation';
import { Seo } from '@/components/Seo';

export default function Terms() {
  const navigate = useNavigate();

  return (
    <AppLayout>
      <Seo title="Terms & Conditions — FinTrack" description="The terms that govern your use of FinTrack, including account responsibilities, licensing and limitation of liability." path="/terms" />
      <div className="px-4 pt-6 pb-4 space-y-6">
        {/* Header */}
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => goBackToMore(navigate)}
            className="shrink-0"
          >
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <div>
            <h1 className="text-2xl font-display font-bold">Terms & Conditions</h1>
            <p className="text-muted-foreground text-sm">Last updated: January 2026</p>
          </div>
        </div>

        {/* Content */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-card p-6 space-y-6 text-sm"
        >
          <section>
            <h3 className="font-display font-semibold mb-2">1. Acceptance of Terms</h3>
            <p className="text-muted-foreground leading-relaxed">
              By accessing and using FinTrack, you accept and agree to be bound by the terms 
              and provision of this agreement. If you do not agree to abide by these terms, 
              please do not use this service.
            </p>
          </section>

          <section>
            <h3 className="font-display font-semibold mb-2">2. Use License</h3>
            <p className="text-muted-foreground leading-relaxed">
              Permission is granted to temporarily use FinTrack for personal, non-commercial 
              purposes. This license shall automatically terminate if you violate any of 
              these restrictions.
            </p>
          </section>

          <section>
            <h3 className="font-display font-semibold mb-2">3. User Account</h3>
            <p className="text-muted-foreground leading-relaxed">
              You are responsible for maintaining the confidentiality of your account and 
              password. You agree to accept responsibility for all activities that occur 
              under your account.
            </p>
          </section>

          <section>
            <h3 className="font-display font-semibold mb-2">4. Financial Data</h3>
            <p className="text-muted-foreground leading-relaxed">
              FinTrack is a personal finance tracking tool. We do not provide financial 
              advice or investment recommendations. All financial decisions are your own 
              responsibility.
            </p>
          </section>

          <section>
            <h3 className="font-display font-semibold mb-2">5. Limitation of Liability</h3>
            <p className="text-muted-foreground leading-relaxed">
              FinTrack shall not be liable for any indirect, incidental, special, 
              consequential, or punitive damages resulting from your use of or inability 
              to use the service.
            </p>
          </section>

          <section>
            <h3 className="font-display font-semibold mb-2">6. Modifications</h3>
            <p className="text-muted-foreground leading-relaxed">
              We reserve the right to modify these terms at any time. Changes will be 
              effective immediately upon posting. Your continued use of FinTrack constitutes 
              acceptance of the modified terms.
            </p>
          </section>
        </motion.div>
      </div>
    </AppLayout>
  );
}
