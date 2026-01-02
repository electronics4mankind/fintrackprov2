import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { Transaction, Budget, User, Currency, CURRENCIES, AIInsight } from '@/types';

interface AppContextType {
  user: User | null;
  setUser: (user: User | null) => void;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<boolean>;
  signup: (name: string, email: string, password: string) => Promise<boolean>;
  logout: () => void;
  transactions: Transaction[];
  addTransaction: (transaction: Omit<Transaction, 'id'>) => void;
  updateTransaction: (id: string, transaction: Partial<Transaction>) => void;
  deleteTransaction: (id: string) => void;
  deleteTransactions: (ids: string[]) => void;
  budgets: Budget[];
  addBudget: (budget: Omit<Budget, 'id'>) => void;
  updateBudget: (id: string, budget: Partial<Budget>) => void;
  currency: Currency;
  setCurrency: (currency: Currency) => void;
  insights: AIInsight[];
  formatAmount: (amount: number) => string;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

const generateId = () => Math.random().toString(36).substr(2, 9);

// Sample data for demo
const sampleTransactions: Transaction[] = [
  {
    id: '1',
    type: 'income',
    amount: 5000,
    category: 'salary',
    description: 'Monthly Salary',
    date: new Date(2026, 0, 1),
    creditFrom: 'ABC Company',
  },
  {
    id: '2',
    type: 'expense',
    amount: 1200,
    category: 'rent',
    description: 'Monthly Rent',
    date: new Date(2026, 0, 2),
    debitTo: 'Landlord',
  },
  {
    id: '3',
    type: 'expense',
    amount: 150,
    category: 'food',
    description: 'Grocery Shopping',
    date: new Date(2026, 0, 2),
    debitTo: 'Supermarket',
  },
  {
    id: '4',
    type: 'expense',
    amount: 50,
    category: 'transport',
    description: 'Fuel',
    date: new Date(2026, 0, 2),
    debitTo: 'Gas Station',
  },
  {
    id: '5',
    type: 'income',
    amount: 500,
    category: 'freelance',
    description: 'Web Design Project',
    date: new Date(2025, 11, 28),
    creditFrom: 'Client XYZ',
  },
];

const sampleBudgets: Budget[] = [
  { id: '1', category: 'food', limit: 500, spent: 150, month: '2026-01' },
  { id: '2', category: 'transport', limit: 200, spent: 50, month: '2026-01' },
  { id: '3', category: 'entertainment', limit: 300, spent: 0, month: '2026-01' },
  { id: '4', category: 'shopping', limit: 400, spent: 0, month: '2026-01' },
];

const sampleInsights: AIInsight[] = [
  {
    id: '1',
    type: 'tip',
    title: 'Great Start to the Month!',
    description: 'Your spending is 30% below budget. Keep it up to maximize savings.',
    severity: 'low',
    date: new Date(),
  },
  {
    id: '2',
    type: 'pattern',
    title: 'Consistent Income',
    description: 'Your income has been stable over the past 3 months. Consider increasing your savings rate.',
    severity: 'low',
    date: new Date(),
  },
];

export function AppProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [currency, setCurrency] = useState<Currency>(CURRENCIES[0]);
  const [insights] = useState<AIInsight[]>(sampleInsights);

  useEffect(() => {
    const savedUser = localStorage.getItem('fintrack_user');
    const savedCurrency = localStorage.getItem('fintrack_currency');
    const savedTransactions = localStorage.getItem('fintrack_transactions');
    const savedBudgets = localStorage.getItem('fintrack_budgets');

    if (savedUser) {
      setUser(JSON.parse(savedUser));
    }
    if (savedCurrency) {
      setCurrency(JSON.parse(savedCurrency));
    }
    if (savedTransactions) {
      const parsed = JSON.parse(savedTransactions);
      setTransactions(parsed.map((t: any) => ({ ...t, date: new Date(t.date) })));
    }
    if (savedBudgets) {
      setBudgets(JSON.parse(savedBudgets));
    }
  }, []);

  useEffect(() => {
    localStorage.setItem('fintrack_currency', JSON.stringify(currency));
  }, [currency]);

  useEffect(() => {
    if (transactions.length > 0) {
      localStorage.setItem('fintrack_transactions', JSON.stringify(transactions));
    }
  }, [transactions]);

  useEffect(() => {
    if (budgets.length > 0) {
      localStorage.setItem('fintrack_budgets', JSON.stringify(budgets));
    }
  }, [budgets]);

  const login = async (email: string, password: string): Promise<boolean> => {
    // Simulated login - in production, this would call an API
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    const newUser: User = {
      id: generateId(),
      name: email.split('@')[0],
      email,
      currency: CURRENCIES[0],
      createdAt: new Date(),
    };
    
    setUser(newUser);
    setTransactions(sampleTransactions);
    setBudgets(sampleBudgets);
    localStorage.setItem('fintrack_user', JSON.stringify(newUser));
    return true;
  };

  const signup = async (name: string, email: string, password: string): Promise<boolean> => {
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    const newUser: User = {
      id: generateId(),
      name,
      email,
      currency: CURRENCIES[0],
      createdAt: new Date(),
    };
    
    setUser(newUser);
    setTransactions([]);
    setBudgets([]);
    localStorage.setItem('fintrack_user', JSON.stringify(newUser));
    return true;
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem('fintrack_user');
  };

  const addTransaction = (transaction: Omit<Transaction, 'id'>) => {
    const newTransaction = { ...transaction, id: generateId() };
    setTransactions(prev => [newTransaction, ...prev]);

    // Update budget spent if expense
    if (transaction.type === 'expense') {
      const month = new Date(transaction.date).toISOString().slice(0, 7);
      setBudgets(prev => prev.map(b => 
        b.category === transaction.category && b.month === month
          ? { ...b, spent: b.spent + transaction.amount }
          : b
      ));
    }
  };

  const updateTransaction = (id: string, updates: Partial<Transaction>) => {
    setTransactions(prev => prev.map(t => t.id === id ? { ...t, ...updates } : t));
  };

  const deleteTransaction = (id: string) => {
    setTransactions(prev => prev.filter(t => t.id !== id));
  };

  const deleteTransactions = (ids: string[]) => {
    setTransactions(prev => prev.filter(t => !ids.includes(t.id)));
  };

  const addBudget = (budget: Omit<Budget, 'id'>) => {
    setBudgets(prev => [...prev, { ...budget, id: generateId() }]);
  };

  const updateBudget = (id: string, updates: Partial<Budget>) => {
    setBudgets(prev => prev.map(b => b.id === id ? { ...b, ...updates } : b));
  };

  const formatAmount = (amount: number) => {
    return `${currency.symbol}${amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  return (
    <AppContext.Provider
      value={{
        user,
        setUser,
        isAuthenticated: !!user,
        login,
        signup,
        logout,
        transactions,
        addTransaction,
        updateTransaction,
        deleteTransaction,
        deleteTransactions,
        budgets,
        addBudget,
        updateBudget,
        currency,
        setCurrency,
        insights,
        formatAmount,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
}
