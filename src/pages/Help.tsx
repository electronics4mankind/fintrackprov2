import { motion } from 'framer-motion';
import { ArrowLeft, BookOpen, MessageCircle, Video, FileText, ExternalLink } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { AppLayout } from '@/components/layout/AppLayout';
import { useNavigate } from 'react-router-dom';
import { goBackToMore } from '@/lib/navigation';
import { Seo } from '@/components/Seo';

const helpSections = [
  {
    icon: BookOpen,
    title: 'Getting Started',
    description: 'Learn the basics of using FinTrack',
    items: [
      'Create your account and set up your profile',
      'Add your first transaction',
      'Set up monthly budgets',
      'Create savings goals',
    ],
  },
  {
    icon: FileText,
    title: 'Managing Transactions',
    description: 'Track your income and expenses',
    items: [
      'Add income and expense transactions',
      'Categorize your transactions',
      'Set up recurring transactions',
      'Edit or delete transactions',
    ],
  },
  {
    icon: Video,
    title: 'Reports & Analytics',
    description: 'Understand your financial data',
    items: [
      'View spending trends over time',
      'Export transactions to CSV/JSON',
      'Analyze category breakdowns',
      'Track budget progress',
    ],
  },
];

const quickLinks = [
  { title: 'FAQ', path: '/faq', description: 'Common questions answered' },
  { title: 'Contact Support', path: '/contact', description: 'Get personalized help' },
  { title: 'Privacy Policy', path: '/privacy', description: 'How we protect your data' },
  { title: 'Terms of Service', path: '/terms', description: 'Usage terms and conditions' },
];

export default function Help() {
  const navigate = useNavigate();

  return (
    <AppLayout>
      <Seo title="Help Center — FinTrack Guides & Support" description="Guides, tutorials and support resources for tracking expenses, budgets, savings goals and reports in FinTrack." path="/help" />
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
            <h1 className="text-2xl font-display font-bold">Help Center</h1>
            <p className="text-muted-foreground text-sm">Get the most out of FinTrack</p>
          </div>
        </div>

        {/* Help Sections */}
        {helpSections.map((section, index) => (
          <motion.div
            key={section.title}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.1 }}
            className="glass-card p-4"
          >
            <div className="flex items-start gap-3 mb-3">
              <div className="w-10 h-10 rounded-xl bg-primary/20 flex items-center justify-center shrink-0">
                <section.icon className="w-5 h-5 text-primary" />
              </div>
              <div>
                <h3 className="font-semibold">{section.title}</h3>
                <p className="text-sm text-muted-foreground">{section.description}</p>
              </div>
            </div>
            <ul className="space-y-2 ml-13">
              {section.items.map((item, i) => (
                <li key={i} className="text-sm text-muted-foreground flex items-center gap-2">
                  <div className="w-1.5 h-1.5 rounded-full bg-primary/50" />
                  {item}
                </li>
              ))}
            </ul>
          </motion.div>
        ))}

        {/* Quick Links */}
        <div>
          <h3 className="font-display font-semibold mb-3">Quick Links</h3>
          <div className="grid grid-cols-2 gap-3">
            {quickLinks.map((link, index) => (
              <motion.button
                key={link.path}
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.3 + index * 0.1 }}
                onClick={() => navigate(link.path)}
                className="glass-card p-4 text-left hover:bg-white/5 transition-colors"
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="font-medium text-sm">{link.title}</span>
                  <ExternalLink className="w-4 h-4 text-muted-foreground" />
                </div>
                <p className="text-xs text-muted-foreground">{link.description}</p>
              </motion.button>
            ))}
          </div>
        </div>

        {/* Need More Help */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="glass-card p-6 text-center"
        >
          <MessageCircle className="w-10 h-10 mx-auto text-primary mb-3" />
          <h3 className="font-semibold mb-1">Still need help?</h3>
          <p className="text-sm text-muted-foreground mb-4">
            Our support team is here to assist you.
          </p>
          <Button onClick={() => navigate('/contact')}>
            Contact Support
          </Button>
        </motion.div>
      </div>
    </AppLayout>
  );
}
