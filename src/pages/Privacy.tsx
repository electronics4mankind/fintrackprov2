import { motion } from 'framer-motion';
import { ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { AppLayout } from '@/components/layout/AppLayout';
import { useNavigate } from 'react-router-dom';
import { goBackToMore } from '@/lib/navigation';
import { Seo } from '@/components/Seo';

export default function Privacy() {
  const navigate = useNavigate();

  return (
    <AppLayout>
      <Seo title="Privacy Policy — FinTrack" description="How FinTrack collects, stores and protects your personal financial data, and the choices you have over it." path="/privacy" />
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
            <h1 className="text-2xl font-display font-bold">Privacy Policy</h1>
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
            <h3 className="font-display font-semibold mb-2">Information We Collect</h3>
            <p className="text-muted-foreground leading-relaxed">
              We collect information you provide directly to us, such as your name, 
              email address, and financial transaction data you enter into the app. 
              We do not have access to your actual bank accounts or credit cards.
            </p>
          </section>

          <section>
            <h3 className="font-display font-semibold mb-2">How We Use Your Information</h3>
            <p className="text-muted-foreground leading-relaxed">
              Your data is used solely to provide you with the FinTrack service, including 
              tracking transactions, generating reports, providing insights, and improving 
              the user experience.
            </p>
          </section>

          <section>
            <h3 className="font-display font-semibold mb-2">Data Storage & Security</h3>
            <p className="text-muted-foreground leading-relaxed">
              All data is encrypted both in transit and at rest. We use industry-standard 
              security measures to protect your information. Your data is stored on secure 
              servers with access controls and monitoring.
            </p>
          </section>

          <section>
            <h3 className="font-display font-semibold mb-2">Data Sharing</h3>
            <p className="text-muted-foreground leading-relaxed">
              We do not sell, trade, or otherwise transfer your personal information to 
              outside parties. Your financial data remains private and is never shared 
              with third parties for marketing purposes.
            </p>
          </section>

          <section>
            <h3 className="font-display font-semibold mb-2">Your Rights</h3>
            <p className="text-muted-foreground leading-relaxed">
              You have the right to access, update, or delete your personal data at any 
              time. You can export your data from the Reports page or contact us to 
              request data deletion.
            </p>
          </section>

          <section>
            <h3 className="font-display font-semibold mb-2">Contact Us</h3>
            <p className="text-muted-foreground leading-relaxed">
              If you have any questions about this Privacy Policy, please contact us 
              through the Contact Us page or email us at privacy@fintrack.app.
            </p>
          </section>
        </motion.div>
      </div>
    </AppLayout>
  );
}
