import { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import { Search as SearchIcon, Filter, X } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { AppLayout } from '@/components/layout/AppLayout';
import { TransactionCard } from '@/components/transactions/TransactionCard';
import { useApp } from '@/contexts/AppContext';
import { getCategoryLabel } from '@/lib/categoryResolver';
import { RouteSeo } from '@/components/Seo';

export default function Search() {
  const { transactions } = useApp();
  const [query, setQuery] = useState('');

  const searchResults = useMemo(() => {
    if (!query.trim()) return [];

    const searchTerm = query.toLowerCase();
    return transactions.filter(t =>
      t.description.toLowerCase().includes(searchTerm) ||
      t.remarks?.toLowerCase().includes(searchTerm) ||
      getCategoryLabel(t.category).toLowerCase().includes(searchTerm) ||
      t.creditFrom?.toLowerCase().includes(searchTerm) ||
      t.debitTo?.toLowerCase().includes(searchTerm)
    ).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [query, transactions]);

  return (
    <AppLayout>
      <RouteSeo path="/search" />
      <div className="px-4 pt-6 pb-4 space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-display font-bold mb-4">Search</h1>
          
          <div className="relative">
            <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
            <Input
              placeholder="Search transactions..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="pl-10 pr-10 h-12 bg-white/5 border-white/10 text-lg"
              autoFocus
            />
            {query && (
              <button
                onClick={() => setQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-full hover:bg-white/10"
              >
                <X className="w-4 h-4 text-muted-foreground" />
              </button>
            )}
          </div>
        </div>

        {/* Results */}
        {query.trim() ? (
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground">
              {searchResults.length} result{searchResults.length !== 1 ? 's' : ''} for "{query}"
            </p>
            
            {searchResults.length > 0 ? (
              searchResults.map((transaction, index) => (
                <motion.div
                  key={transaction.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.03 }}
                >
                  <TransactionCard transaction={transaction} />
                </motion.div>
              ))
            ) : (
              <div className="glass-card p-8 text-center">
                <SearchIcon className="w-12 h-12 mx-auto text-muted-foreground mb-3" />
                <p className="text-muted-foreground">No transactions found</p>
                <p className="text-sm text-muted-foreground">Try a different search term</p>
              </div>
            )}
          </div>
        ) : (
          <div className="glass-card p-8 text-center">
            <SearchIcon className="w-12 h-12 mx-auto text-muted-foreground mb-3" />
            <p className="text-muted-foreground">Search your transactions</p>
            <p className="text-sm text-muted-foreground">
              Find by description, category, source, or notes
            </p>
          </div>
        )}
      </div>
    </AppLayout>
  );
}
