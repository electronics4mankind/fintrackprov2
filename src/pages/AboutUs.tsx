import { motion } from 'framer-motion';
import { ArrowLeft, Wallet, Shield, TrendingUp, Users } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { AppLayout } from '@/components/layout/AppLayout';
import { useNavigate } from 'react-router-dom';
import { goBackToMore } from '@/lib/navigation';
import { Seo } from '@/components/Seo';

export default function AboutUs() {
  const navigate = useNavigate();

  const features = [
    {
      icon: Shield,
      title: 'Secure & Private',
      description: 'Your financial data is encrypted and securely stored. We never share your information with third parties.',
    },
    {
      icon: TrendingUp,
      title: 'Smart Insights',
      description: 'AI-powered analytics help you understand your spending patterns and make better financial decisions.',
    },
    {
      icon: Users,
      title: 'User-Centric',
      description: 'Built with feedback from thousands of users to create the best personal finance experience.',
    },
  ];

  return (
    <AppLayout>
      <Seo title="About FinTrack — Personal Finance Companion" description="Learn about FinTrack: our story, our mission for accessible money management, and the secure, AI-powered tools we build." path="/about" />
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
          <h1 className="text-2xl font-display font-bold">About Us</h1>
        </div>

        {/* Logo & Mission */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-card p-6 text-center"
        >
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-primary to-primary/60 flex items-center justify-center shadow-xl shadow-primary/20 mx-auto mb-4">
            <Wallet className="w-8 h-8 text-primary-foreground" />
          </div>
          <h2 className="text-2xl font-display font-bold gradient-text mb-2">FinTrack</h2>
          <p className="text-muted-foreground">
            Your personal finance companion for smarter money management.
          </p>
        </motion.div>

        {/* Our Story */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="glass-card p-6"
        >
          <h3 className="font-display font-semibold mb-3">Our Story</h3>
          <p className="text-muted-foreground text-sm leading-relaxed">
            FinTrack was born from a simple idea: everyone deserves an easy way to manage their finances. 
            We believe that financial literacy and smart money management shouldn't be complicated or 
            reserved for experts. Our mission is to empower individuals to take control of their 
            financial future with intuitive tools and intelligent insights.
          </p>
        </motion.div>

        {/* Features */}
        <div className="space-y-4">
          {features.map((feature, index) => (
            <motion.div
              key={feature.title}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.2 + index * 0.1 }}
              className="glass-card p-4 flex gap-4"
            >
              <div className="w-12 h-12 rounded-xl bg-primary/20 flex items-center justify-center shrink-0">
                <feature.icon className="w-6 h-6 text-primary" />
              </div>
              <div>
                <h4 className="font-semibold mb-1">{feature.title}</h4>
                <p className="text-sm text-muted-foreground">{feature.description}</p>
              </div>
            </motion.div>
          ))}
        </div>

        {/* Version */}
        <div className="text-center space-y-1">
          <p className="text-sm text-muted-foreground">Version 1.0.0</p>
          <p className="text-[11px] leading-relaxed text-muted-foreground/80 px-2">
            © 2026 Syed Safiur Rahaman. Conceptualized &amp; Developed with AI-Assisted Coding. ❤️
          </p>
        </div>
      </div>
    </AppLayout>
  );
}
