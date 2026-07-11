import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { Transaction, Budget, User, Currency, CURRENCIES, AIInsight } from '@/types';
import { supabase } from '@/integrations/supabase/client';
import { Session } from '@supabase/supabase-js';
import { handleSessionExpired } from '@/lib/authStorage';
import { setCustomCategories as setResolverCustom } from '@/lib/categoryResolver';

interface AppContextType {
  user: User | null;
  session: Session | null;
  setUser: (user: User | null) => void;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<{ success: boolean; error?: string; message?: string }>;
  signup: (name: string, email: string, password: string, phone?: string) => Promise<{ success: boolean; error?: string; message?: string }>;
  logout: () => Promise<void>;
  transactions: Transaction[];
  addTransaction: (transaction: Omit<Transaction, 'id'>) => Promise<void>;
  updateTransaction: (id: string, transaction: Partial<Transaction>) => Promise<void>;
  deleteTransaction: (id: string) => Promise<void>;
  deleteTransactions: (ids: string[]) => Promise<void>;
  budgets: Budget[];
  addBudget: (budget: Omit<Budget, 'id'>) => Promise<void>;
  updateBudget: (id: string, budget: Partial<Budget>) => Promise<void>;
  currency: Currency;
  setCurrency: (currency: Currency) => void;
  insights: AIInsight[];
  formatAmount: (amount: number) => string;
  refreshTransactions: () => Promise<void>;
  refreshAllUserData: () => Promise<void>;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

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
  const [session, setSession] = useState<Session | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [currency, setCurrencyState] = useState<Currency>(CURRENCIES.find(c => c.code === 'INR') || CURRENCIES[0]);
  const [insights] = useState<AIInsight[]>(sampleInsights);

  const buildUserFromSession = (authUser: Session['user']): User => ({
    id: authUser.id,
    name: authUser.user_metadata?.name?.trim() || authUser.email?.split('@')[0] || 'User',
    email: authUser.email || '',
    currency,
    createdAt: new Date(authUser.created_at),
  });

  // Initialize auth state
  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      setSession(session);
      if (session?.user) {
        setUser(buildUserFromSession(session.user));
        setTimeout(() => loadUserProfile(session.user.id), 0);
      } else {
        setUser(null);
        setTransactions([]);
        setBudgets([]);
        // Session expired / signed out → purge any cached auth & profile
        // data and bounce back to splash so the app starts clean.
        if (event === 'SIGNED_OUT') {
          handleSessionExpired(`auth event: ${event}`);
        } else if (event === 'TOKEN_REFRESHED' && !session) {
          handleSessionExpired('token refresh failed');
        }
      }
    });

    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      if (session?.user) {
        setUser(buildUserFromSession(session.user));
        setTimeout(() => loadUserProfile(session.user.id), 0);
      }
      setIsLoading(false);
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);


  // Load transactions when user changes
  useEffect(() => {
    if (session?.user) {
      refreshTransactions();
      loadBudgets();
      loadCustomCategories();
    } else {
      setTransactions([]);
      setBudgets([]);
      setResolverCustom([]);
    }
  }, [session]);

  const loadCustomCategories = async () => {
    if (!session?.user) return;
    const { data } = await supabase
      .from('custom_categories')
      .select('id, type, label, icon')
      .eq('user_id', session.user.id);
    if (data) {
      setResolverCustom(
        data.map((r) => ({
          id: r.id,
          type: r.type as 'income' | 'expense',
          label: r.label,
          icon: r.icon,
        })),
      );
    }
  };

  const loadUserProfile = async (userId: string) => {
    const { data } = await supabase
      .from('profiles')
      .select('currency_code, name')
      .eq('user_id', userId)
      .maybeSingle();
    
    if (data) {
      if (data.currency_code) {
        const userCurrency = CURRENCIES.find(c => c.code === data.currency_code);
        if (userCurrency) {
          setCurrencyState(userCurrency);
        }
      }
      // Update user name from profile (preserves original case)
      if (data.name) {
        setUser(prev => prev ? { ...prev, name: data.name! } : prev);
      }
    }
  };

  const refreshTransactions = async () => {
    if (!session?.user) return;
    
    const { data, error } = await supabase
      .from('transactions')
      .select('*')
      .eq('user_id', session.user.id)
      .order('date', { ascending: false });
    
    if (data && !error) {
      setTransactions(data.map(t => ({
        id: t.id,
        type: t.type as 'income' | 'expense',
        amount: Number(t.amount),
        category: t.category as any,
        description: t.description,
        remarks: t.remarks || undefined,
        date: new Date(t.date),
        creditFrom: t.credit_from || undefined,
        debitTo: t.debit_to || undefined,
        isRecurring: t.is_recurring || false,
        recurringFrequency: t.recurring_frequency as any,
      })));
    }
  };

  const refreshAllUserData = async () => {
    if (!session?.user) return;
    await refreshTransactions();
    await loadBudgets();
  };

  const loadBudgets = async () => {
    if (!session?.user) return;
    
    const { data, error } = await supabase
      .from('budgets')
      .select('*')
      .eq('user_id', session.user.id);
    
    if (data && !error) {
      setBudgets(data.map(b => ({
        id: b.id,
        category: b.category as any,
        limit: Number(b.budget_limit),
        spent: Number(b.spent),
        month: b.month,
      })));
    }
  };

  const login = async (email: string, password: string): Promise<{ success: boolean; error?: string; message?: string }> => {
    const normalizedEmail = email.trim().toLowerCase();

    const { error } = await supabase.auth.signInWithPassword({
      email: normalizedEmail,
      password,
    });
    
    if (error) {
      if (error.message.toLowerCase().includes('invalid login credentials')) {
        return { success: false, error: 'Invalid email or password. Please check your credentials and try again.' };
      }
      if (error.message.toLowerCase().includes('email not confirmed')) {
        return { success: false, error: 'Please verify your email address before logging in.' };
      }
      return { success: false, error: error.message };
    }
    return { success: true, message: 'You have successfully logged in.' };
  };

  const signup = async (name: string, email: string, password: string, phone?: string): Promise<{ success: boolean; error?: string; message?: string }> => {
    const normalizedEmail = email.trim().toLowerCase();
    const trimmedName = name.trim();
    const trimmedPhone = phone?.trim();
    const redirectUrl = `${window.location.origin}/`;
    
    const { data, error } = await supabase.auth.signUp({
      email: normalizedEmail,
      password,
      options: {
        emailRedirectTo: redirectUrl,
        data: { name: trimmedName, phone_number: trimmedPhone }
      }
    });
    
    if (error) {
      if (error.message.toLowerCase().includes('already registered')) {
        return { success: false, error: 'This email is already registered. Please log in or use Forgot Password.' };
      }
      return { success: false, error: error.message };
    }

    if (data.user) {
      const { data: existingProfile } = await supabase
        .from('profiles')
        .select('id')
        .eq('user_id', data.user.id)
        .maybeSingle();

      if (existingProfile) {
        await supabase
          .from('profiles')
          .update({ name: trimmedName, phone_number: trimmedPhone, email: normalizedEmail })
          .eq('user_id', data.user.id);
      } else {
        await supabase
          .from('profiles')
          .insert({
            user_id: data.user.id,
            name: trimmedName,
            email: normalizedEmail,
            phone_number: trimmedPhone,
          });
      }
    }

    if (!data.session) {
      return {
        success: true,
        message: 'Account created. Please verify your email, then log in.',
      };
    }

    return { success: true, message: 'Your account has been created successfully.' };
  };

  const logout = async () => {
    try {
      await supabase.auth.signOut({ scope: 'local' });
    } catch {
      /* ignore */
    }
    setUser(null);
    setSession(null);
    setTransactions([]);
    setBudgets([]);
  };

  const addTransaction = async (transaction: Omit<Transaction, 'id'>) => {
    if (!session?.user) return;

    const { error } = await supabase.from('transactions').insert({
      user_id: session.user.id,
      type: transaction.type,
      amount: transaction.amount,
      category: transaction.category,
      description: transaction.description,
      remarks: transaction.remarks,
      date: transaction.date.toISOString(),
      credit_from: transaction.creditFrom,
      debit_to: transaction.debitTo,
      is_recurring: transaction.isRecurring,
      recurring_frequency: transaction.recurringFrequency,
    });

    if (!error) {
      await refreshTransactions();
      
      // Update budget spent if expense
      if (transaction.type === 'expense') {
        const month = new Date(transaction.date).toISOString().slice(0, 7);
        const budget = budgets.find(b => b.category === transaction.category && b.month === month);
        if (budget) {
          await supabase.from('budgets')
            .update({ spent: budget.spent + transaction.amount })
            .eq('id', budget.id);
          await loadBudgets();
        }
      }
    }
  };

  const updateTransaction = async (id: string, updates: Partial<Transaction>) => {
    if (!session?.user) return;

    const updateData: any = {};
    if (updates.type !== undefined) updateData.type = updates.type;
    if (updates.amount !== undefined) updateData.amount = updates.amount;
    if (updates.category !== undefined) updateData.category = updates.category;
    if (updates.description !== undefined) updateData.description = updates.description;
    if (updates.remarks !== undefined) updateData.remarks = updates.remarks;
    if (updates.date !== undefined) updateData.date = updates.date instanceof Date ? updates.date.toISOString() : updates.date;
    if (updates.creditFrom !== undefined) updateData.credit_from = updates.creditFrom;
    if (updates.debitTo !== undefined) updateData.debit_to = updates.debitTo;
    if (updates.isRecurring !== undefined) updateData.is_recurring = updates.isRecurring;
    if (updates.recurringFrequency !== undefined) updateData.recurring_frequency = updates.recurringFrequency;

    const { error } = await supabase
      .from('transactions')
      .update(updateData)
      .eq('id', id)
      .eq('user_id', session.user.id);

    if (!error) {
      await refreshTransactions();
    }
  };

  const deleteTransaction = async (id: string) => {
    if (!session?.user) return;

    const { error } = await supabase
      .from('transactions')
      .delete()
      .eq('id', id)
      .eq('user_id', session.user.id);

    if (!error) {
      await refreshTransactions();
    }
  };

  const deleteTransactions = async (ids: string[]) => {
    if (!session?.user) return;

    const { error } = await supabase
      .from('transactions')
      .delete()
      .in('id', ids)
      .eq('user_id', session.user.id);

    if (!error) {
      await refreshTransactions();
    }
  };

  const addBudget = async (budget: Omit<Budget, 'id'>) => {
    if (!session?.user) return;

    const { error } = await supabase.from('budgets').insert({
      user_id: session.user.id,
      category: budget.category,
      budget_limit: budget.limit,
      spent: budget.spent,
      month: budget.month,
    });

    if (!error) {
      await loadBudgets();
    }
  };

  const updateBudget = async (id: string, updates: Partial<Budget>) => {
    if (!session?.user) return;

    const updateData: any = {};
    if (updates.category !== undefined) updateData.category = updates.category;
    if (updates.limit !== undefined) updateData.budget_limit = updates.limit;
    if (updates.spent !== undefined) updateData.spent = updates.spent;
    if (updates.month !== undefined) updateData.month = updates.month;

    const { error } = await supabase
      .from('budgets')
      .update(updateData)
      .eq('id', id)
      .eq('user_id', session.user.id);

    if (!error) {
      await loadBudgets();
    }
  };

  const setCurrency = async (newCurrency: Currency) => {
    setCurrencyState(newCurrency);
    
    if (session?.user) {
      await supabase
        .from('profiles')
        .update({ currency_code: newCurrency.code })
        .eq('user_id', session.user.id);
    }
  };

  const formatAmount = (amount: number) => {
    return `${currency.symbol}${amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  return (
    <AppContext.Provider
      value={{
        user,
        session,
        setUser,
        isAuthenticated: !!session,
        isLoading,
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
        refreshTransactions,
        refreshAllUserData,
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
