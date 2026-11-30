// Single source of truth for per-route head metadata.
// Used by <RouteSeo />, the in-app SEO checker page, the build-time
// JSON-LD/metadata validator and the automated OG/Twitter tests.

export const BASE_URL = 'https://fintrackv10.lovable.app';
export const SITE_NAME = 'FinTrack';

export interface SeoRouteMeta {
  path: string;
  title: string;
  description: string;
  /** Authenticated / utility routes are excluded from indexing. */
  noindex?: boolean;
  /** Structured data attached to this route, if any. */
  schema?: string;
}

export const SEO_ROUTES: SeoRouteMeta[] = [
  {
    path: '/',
    title: 'FinTrack — Personal Finance & Expense Tracker',
    description:
      'Track income and expenses, set budgets and savings goals, and get AI insights with professional PDF, Excel and CSV reports.',
    schema: 'WebSite',
  },
  {
    path: '/auth',
    title: 'Sign In or Create Account — FinTrack',
    description:
      'Log in to FinTrack or create a free account to start tracking expenses, budgets and savings goals securely.',
  },
  {
    path: '/forgot-password',
    title: 'Reset Your Password — FinTrack',
    description:
      'Request a secure password reset link for your FinTrack account and regain access to your finance dashboard.',
    noindex: true,
  },
  {
    path: '/reset-password',
    title: 'Choose a New Password — FinTrack',
    description: 'Set a new, strong password for your FinTrack account.',
    noindex: true,
  },
  {
    path: '/dashboard',
    title: 'Financial Dashboard — FinTrack',
    description:
      'Your money at a glance: balance, monthly income and expenses, category breakdown and recent transactions in FinTrack.',
    noindex: true,
  },
  {
    path: '/reports',
    title: 'Financial Reports & Exports — FinTrack',
    description:
      'Generate professional financial reports and export your transactions as PDF, Excel, CSV or JSON for any date range.',
    noindex: true,
  },
  {
    path: '/budgets',
    title: 'Monthly Budgets — FinTrack',
    description:
      'Set monthly spending limits per category and track how much of each budget you have used this month.',
    noindex: true,
  },
  {
    path: '/search',
    title: 'Search Transactions — FinTrack',
    description:
      'Find any transaction fast by description, category, remarks or counterparty across your whole ledger.',
    noindex: true,
  },
  {
    path: '/settings',
    title: 'Settings & Preferences — FinTrack',
    description:
      'Manage your currency, notifications, appearance, security and data export preferences in FinTrack.',
    noindex: true,
  },
  {
    path: '/insights',
    title: 'AI Spending Insights — FinTrack',
    description:
      'AI-powered analysis of your spending patterns with anomaly detection and personalised tips to save more each month.',
    noindex: true,
  },
  {
    path: '/recurring',
    title: 'Recurring Transactions — FinTrack',
    description:
      'Manage subscriptions, EMIs and other repeating payments with reminders before each due date.',
    noindex: true,
  },
  {
    path: '/profile',
    title: 'Your Profile — FinTrack',
    description: 'Update your name, phone number and profile photo for your FinTrack account.',
    noindex: true,
  },
  {
    path: '/savings-goals',
    title: 'Savings Goals Tracker — FinTrack',
    description:
      'Create savings goals with targets and dates, log contributions and watch your progress rings fill up.',
    noindex: true,
  },
  {
    path: '/other-accounts',
    title: 'Other Accounts — FinTrack',
    description:
      'Track balances, credits and debits for your other bank accounts, kept separate from your main dashboard and reports.',
    noindex: true,
  },
  {
    path: '/emergency-fund',
    title: 'Emergency Fund Planner — FinTrack',
    description:
      'Build a safety net by tracking how many months of expenses your emergency fund covers.',
    noindex: true,
  },
  {
    path: '/investments',
    title: 'Investment Portfolio — FinTrack',
    description:
      'Track PPF, EPF, SIP, Gold ETF and other investments with portfolio values, returns and monthly contributions.',
    noindex: true,
  },
  {
    path: '/import-sms',
    title: 'Import Transactions from SMS — FinTrack',
    description:
      'Detect bank transactions from your SMS inbox, review and edit them, then add them to your ledger.',
    noindex: true,
  },
  {
    path: '/spending-goals',
    title: 'Spending Goals — FinTrack',
    description: 'Set category spending targets and track how well you stay within them each month.',
    noindex: true,
  },
  {
    path: '/upcoming',
    title: 'Upcoming Payments — FinTrack',
    description:
      'See scheduled payments due soon and convert them into ledger entries once they are paid.',
    noindex: true,
  },
  {
    path: '/categories',
    title: 'Manage Categories — FinTrack',
    description: 'Create, rename and organise your own income and expense categories in FinTrack.',
    noindex: true,
  },
  {
    path: '/notifications',
    title: 'Notification History — FinTrack',
    description: 'Review budget alerts, recurring reminders and monthly summaries FinTrack sent you.',
    noindex: true,
  },
  {
    path: '/seo-check',
    title: 'SEO Checker — FinTrack',
    description: 'In-app SEO audit of route metadata, headings, button names and structured data.',
    noindex: true,
  },
  {
    path: '/about',
    title: 'About FinTrack — Personal Finance Companion',
    description:
      'Learn about FinTrack: our story, our mission for accessible money management, and the secure, AI-powered tools we build.',
    schema: 'Organization',
  },
  {
    path: '/faq',
    title: 'FinTrack FAQ — Common Questions Answered',
    description:
      'Answers to the most common questions about FinTrack: accounts, data security, reports, budgets and AI insights.',
    schema: 'FAQPage',
  },
  {
    path: '/terms',
    title: 'Terms & Conditions — FinTrack',
    description:
      'The terms that govern your use of FinTrack, including account responsibilities, licensing and limitation of liability.',
  },
  {
    path: '/privacy',
    title: 'Privacy Policy — FinTrack',
    description:
      'How FinTrack collects, stores and protects your personal financial data, and the choices you have over it.',
  },
  {
    path: '/contact',
    title: 'Contact FinTrack Support',
    description:
      'Get in touch with the FinTrack team for support, feedback or questions about your personal finance tracking.',
  },
  {
    path: '/help',
    title: 'Help Center — FinTrack Guides & Support',
    description:
      'Guides, tutorials and support resources for tracking expenses, budgets, savings goals and reports in FinTrack.',
  },
];

export const getSeoRoute = (path: string): SeoRouteMeta | undefined =>
  SEO_ROUTES.find((r) => r.path === path);

export const canonicalFor = (path: string): string => `${BASE_URL}${path}`;

export const TITLE_MAX = 60;
export const DESCRIPTION_MAX = 160;
