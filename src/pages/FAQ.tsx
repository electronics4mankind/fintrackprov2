import { motion } from 'framer-motion';
import { ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { AppLayout } from '@/components/layout/AppLayout';
import { useNavigate } from 'react-router-dom';
import { goBackToMore } from '@/lib/navigation';
import { Seo } from '@/components/Seo';


const faqs = [
  {
    question: 'How do I add a transaction?',
    answer: 'Tap the "+" button on the dashboard to add a new transaction. You can choose between income and expense, select a category, enter the amount, and add optional notes.',
  },
  {
    question: 'Can I track recurring transactions?',
    answer: 'Yes! When adding a transaction, toggle the "Recurring" option and select the frequency (daily, weekly, monthly, or yearly). The app will automatically add these transactions on schedule.',
  },
  {
    question: 'How do budgets work?',
    answer: 'Navigate to the Budgets page to set monthly spending limits for different categories. The app will track your spending and alert you when you approach or exceed your budget.',
  },
  {
    question: 'Can I export my data?',
    answer: 'Yes! Go to the Reports page and tap the Export button. You can export your transactions as CSV or JSON files, including running balances.',
  },
  {
    question: 'How are my savings goals tracked?',
    answer: 'Create savings goals with target amounts and dates. You can add funds to your goals and track progress over time. Quick-add buttons make it easy to log contributions.',
  },
  {
    question: 'Is my data secure?',
    answer: 'Absolutely. We use industry-standard encryption to protect your data. Your financial information is stored securely and never shared with third parties.',
  },
  {
    question: 'How do I change my currency?',
    answer: 'Go to Settings and tap on Currency. Select your preferred currency from the list, and all amounts will be displayed in that currency.',
  },
  {
    question: 'What are AI Insights?',
    answer: 'AI Insights analyzes your spending patterns to provide personalized tips, detect anomalies, and help you make better financial decisions.',
  },
];

export default function FAQ() {
  const navigate = useNavigate();

  return (
    <AppLayout>
      <Seo
        title="FinTrack FAQ — Expenses, Budgets & Reports"
        description="Answers to common FinTrack questions: adding transactions, recurring entries, budgets, savings goals, exports, currency and AI insights."
        path="/faq"
        jsonLd={{
          '@context': 'https://schema.org',
          '@type': 'FAQPage',
          mainEntity: faqs.map((faq) => ({
            '@type': 'Question',
            name: faq.question,
            acceptedAnswer: { '@type': 'Answer', text: faq.answer },
          })),
        }}
      />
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
            <h1 className="text-2xl font-display font-bold">FAQ</h1>
            <p className="text-muted-foreground text-sm">Frequently Asked Questions</p>
          </div>
        </div>

        {/* FAQ List */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-card p-4"
        >
          <Accordion type="single" collapsible className="space-y-2">
            {faqs.map((faq, index) => (
              <AccordionItem 
                key={index} 
                value={`item-${index}`}
                className="border-white/10"
              >
                <AccordionTrigger className="text-left hover:no-underline py-4">
                  {faq.question}
                </AccordionTrigger>
                <AccordionContent className="text-muted-foreground pb-4">
                  {faq.answer}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </motion.div>
      </div>
    </AppLayout>
  );
}
