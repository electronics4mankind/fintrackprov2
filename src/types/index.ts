export type TransactionType = 'income' | 'expense';

export type Category =
  // Income
  | 'salary'
  | 'consultancy'
  | 'freelance'
  | 'investment'
  | 'gift'
  | 'borrowed'
  // Needs (expense)
  | 'food'
  | 'groceries'
  | 'rent'
  | 'local_travel'
  | 'transport'
  | 'utilities'
  | 'health'
  | 'health_insurance'
  | 'health_insurance_emi'
  | 'life_insurance'
  | 'insurance'
  | 'education'
  // Wants (expense)
  | 'entertainment'
  | 'shopping'
  | 'clothing'
  | 'outing'
  | 'books'
  | 'gadgets_emi'
  // Investment (expense bucket)
  | 'sip_emi'
  | 'fd'
  | 'fd_emi'
  | 'ppf'
  | 'ppf_emi'
  | 'savings'
  // Loans / EMI (legacy)
  | 'credit_card_emi'
  | 'home_loan_emi'
  | 'personal_loan_emi'
  | 'other';

export interface Transaction {
  id: string;
  type: TransactionType;
  amount: number;
  category: Category;
  description: string;
  remarks?: string;
  date: Date;
  creditFrom?: string;
  debitTo?: string;
  isRecurring?: boolean;
  recurringFrequency?: 'daily' | 'weekly' | 'monthly' | 'yearly';
}

export interface Budget {
  id: string;
  category: Category;
  limit: number;
  spent: number;
  month: string; // YYYY-MM format
}

export interface User {
  id: string;
  name: string;
  email: string;
  currency: Currency;
  createdAt: Date;
}

export interface Currency {
  code: string;
  symbol: string;
  name: string;
}

export interface AIInsight {
  id: string;
  type: 'anomaly' | 'tip' | 'pattern' | 'warning';
  title: string;
  description: string;
  severity: 'low' | 'medium' | 'high';
  date: Date;
  category?: Category;
  amount?: number;
}

export interface DateRange {
  from: Date;
  to: Date;
}

export const CURRENCIES: Currency[] = [
  { code: 'USD', symbol: '$', name: 'US Dollar' },
  { code: 'EUR', symbol: '€', name: 'Euro' },
  { code: 'GBP', symbol: '£', name: 'British Pound' },
  { code: 'INR', symbol: '₹', name: 'Indian Rupee' },
  { code: 'JPY', symbol: '¥', name: 'Japanese Yen' },
  { code: 'AUD', symbol: 'A$', name: 'Australian Dollar' },
  { code: 'CAD', symbol: 'C$', name: 'Canadian Dollar' },
  { code: 'CHF', symbol: 'CHF', name: 'Swiss Franc' },
  { code: 'CNY', symbol: '¥', name: 'Chinese Yuan' },
  { code: 'KRW', symbol: '₩', name: 'South Korean Won' },
];

export const CATEGORY_INFO: Record<Category, { label: string; icon: string; color: string }> = {
  // Income
  salary: { label: 'Salary', icon: 'Briefcase', color: 'text-emerald-400' },
  consultancy: { label: 'Consultancy Charge', icon: 'Briefcase', color: 'text-emerald-300' },
  freelance: { label: 'Freelance', icon: 'Laptop', color: 'text-blue-400' },
  investment: { label: 'Investment Return', icon: 'TrendingUp', color: 'text-purple-400' },
  gift: { label: 'Gift', icon: 'Gift', color: 'text-pink-400' },
  borrowed: { label: 'Borrowed', icon: 'Users', color: 'text-sky-400' },
  // Needs
  food: { label: 'Food & Dining', icon: 'Utensils', color: 'text-orange-400' },
  groceries: { label: 'Groceries', icon: 'ShoppingBag', color: 'text-orange-300' },
  rent: { label: 'Rent', icon: 'Home', color: 'text-amber-400' },
  local_travel: { label: 'Local Travel', icon: 'MapPin', color: 'text-violet-400' },
  transport: { label: 'Transport', icon: 'Car', color: 'text-cyan-400' },
  utilities: { label: 'Utilities', icon: 'Zap', color: 'text-yellow-400' },
  health: { label: 'Health', icon: 'Heart', color: 'text-green-400' },
  health_insurance: { label: 'Health Insurance', icon: 'Shield', color: 'text-green-300' },
  health_insurance_emi: { label: 'Health Insurance EMI', icon: 'Shield', color: 'text-green-500' },
  life_insurance: { label: 'Life Insurance', icon: 'Shield', color: 'text-teal-300' },
  insurance: { label: 'Insurance', icon: 'Shield', color: 'text-teal-400' },
  education: { label: 'Education', icon: 'GraduationCap', color: 'text-indigo-400' },
  // Wants
  entertainment: { label: 'Entertainment', icon: 'Film', color: 'text-red-400' },
  shopping: { label: 'Shopping', icon: 'ShoppingBag', color: 'text-rose-400' },
  clothing: { label: 'Clothing', icon: 'ShoppingBag', color: 'text-pink-300' },
  outing: { label: 'Outing', icon: 'MapPin', color: 'text-fuchsia-300' },
  books: { label: 'Books', icon: 'GraduationCap', color: 'text-indigo-300' },
  gadgets_emi: { label: 'Electronic Gadgets EMI', icon: 'CreditCard', color: 'text-cyan-300' },
  // Investment
  sip_emi: { label: 'SIP-EMI', icon: 'TrendingUp', color: 'text-purple-300' },
  fd: { label: 'FD', icon: 'PiggyBank', color: 'text-lime-400' },
  fd_emi: { label: 'FD-EMI', icon: 'PiggyBank', color: 'text-lime-300' },
  ppf: { label: 'PPF', icon: 'PiggyBank', color: 'text-emerald-400' },
  ppf_emi: { label: 'PPF-EMI', icon: 'PiggyBank', color: 'text-emerald-300' },
  savings: { label: 'Savings', icon: 'PiggyBank', color: 'text-lime-400' },
  // Loans / EMI (legacy)
  credit_card_emi: { label: 'Credit Card EMI', icon: 'CreditCard', color: 'text-fuchsia-400' },
  home_loan_emi: { label: 'Home Loan EMI', icon: 'Building', color: 'text-orange-500' },
  personal_loan_emi: { label: 'Personal Loan EMI', icon: 'Wallet', color: 'text-cyan-500' },
  other: { label: 'Other', icon: 'MoreHorizontal', color: 'text-gray-400' },
};
