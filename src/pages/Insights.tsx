import { motion } from 'framer-motion';
import { Sparkles, TrendingUp, TrendingDown, AlertTriangle, Lightbulb, BarChart2, ArrowLeft } from 'lucide-react';
import { AppLayout } from '@/components/layout/AppLayout';
import { Seo } from '@/components/Seo';
import { useApp } from '@/contexts/AppContext';
import { cn } from '@/lib/utils';
import { useNavigate } from 'react-router-dom';
import { goBackToMore } from '@/lib/navigation';
import { Button } from '@/components/ui/button';

export default function Insights() {
  const { insights, transactions, formatAmount } = useApp();
  const navigate = useNavigate();

  // Calculate some basic insights
  const totalIncome = transactions
    .filter(t => t.type === 'income')
    .reduce((sum, t) => sum + t.amount, 0);

  const totalExpenses = transactions
    .filter(t => t.type === 'expense')
    .reduce((sum, t) => sum + t.amount, 0);

  const savingsRate = totalIncome > 0 ? ((totalIncome - totalExpenses) / totalIncome) * 100 : 0;

  const getIconForType = (type: string) => {
    switch (type) {
      case 'anomaly': return AlertTriangle;
      case 'tip': return Lightbulb;
      case 'pattern': return BarChart2;
      case 'warning': return AlertTriangle;
      default: return Sparkles;
    }
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'high': return 'text-expense bg-expense/10 border-expense/30';
      case 'medium': return 'text-warning bg-warning/10 border-warning/30';
      case 'low': return 'text-primary bg-primary/10 border-primary/30';
      default: return 'text-primary bg-primary/10 border-primary/30';
    }
  };

  return (
    <AppLayout>
      <Seo title="AI Spending Insights — FinTrack" description="AI-powered analysis of your spending patterns with anomaly detection and personalised tips to save more each month." path="/insights" noindex />
      <div className="px-4 pt-6 pb-4 space-y-6">
        {/* Header */}
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => goBackToMore(navigate)} className="shrink-0" aria-label="Back to More">
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-primary to-primary/60 flex items-center justify-center">
            <Sparkles className="w-6 h-6 text-primary-foreground" />
          </div>
          <div>
            <h1 className="text-2xl font-display font-bold">AI Insights</h1>
            <p className="text-muted-foreground text-sm">Powered by smart analysis</p>
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-2 gap-4">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="glass-card p-4"
          >
            <TrendingUp className="w-5 h-5 text-income mb-2" />
            <p className="text-2xl font-display font-bold text-income">
              {savingsRate.toFixed(1)}%
            </p>
            <p className="text-xs text-muted-foreground">Savings Rate</p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="glass-card p-4"
          >
            <BarChart2 className="w-5 h-5 text-primary mb-2" />
            <p className="text-2xl font-display font-bold">
              {transactions.length}
            </p>
            <p className="text-xs text-muted-foreground">Transactions Analyzed</p>
          </motion.div>
        </div>

        {/* Insights List */}
        <div className="space-y-4">
          <h2 className="font-display font-semibold text-lg">Your Insights</h2>

          {insights.length > 0 ? (
            insights.map((insight, index) => {
              const Icon = getIconForType(insight.type);

              return (
                <motion.div
                  key={insight.id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.1 }}
                  className="glass-card p-4"
                >
                  <div className="flex gap-4">
                    <div className={cn(
                      'w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border',
                      getSeverityColor(insight.severity)
                    )}>
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <p className="font-semibold">{insight.title}</p>
                        <span className={cn(
                          'text-xs px-2 py-0.5 rounded-full capitalize',
                          getSeverityColor(insight.severity)
                        )}>
                          {insight.type}
                        </span>
                      </div>
                      <p className="text-sm text-muted-foreground">
                        {insight.description}
                      </p>
                    </div>
                  </div>
                </motion.div>
              );
            })
          ) : (
            <div className="glass-card p-8 text-center">
              <Sparkles className="w-12 h-12 mx-auto text-muted-foreground mb-3" />
              <p className="text-muted-foreground">No insights yet</p>
              <p className="text-sm text-muted-foreground">
                Add more transactions to get personalized insights
              </p>
            </div>
          )}
        </div>

        {/* Tips Section */}
        <div className="glass-card p-5">
          <h3 className="font-display font-semibold mb-3 flex items-center gap-2">
            <Lightbulb className="w-5 h-5 text-warning" />
            Quick Tips
          </h3>
          <ul className="space-y-3 text-sm text-muted-foreground">
            <li className="flex items-start gap-2">
              <span className="text-primary mt-1">•</span>
              Track your daily expenses to identify spending patterns
            </li>
            <li className="flex items-start gap-2">
              <span className="text-primary mt-1">•</span>
              Set budgets for categories where you tend to overspend
            </li>
            <li className="flex items-start gap-2">
              <span className="text-primary mt-1">•</span>
              Review your transactions weekly for better financial awareness
            </li>
            <li className="flex items-start gap-2">
              <span className="text-primary mt-1">•</span>
              Aim for a savings rate of at least 20% of your income
            </li>
          </ul>
        </div>
      </div>
    </AppLayout>
  );
}
