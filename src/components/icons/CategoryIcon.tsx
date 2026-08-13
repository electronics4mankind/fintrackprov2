import {
  Briefcase,
  Laptop,
  TrendingUp,
  Gift,
  Utensils,
  Car,
  Zap,
  Film,
  ShoppingBag,
  Heart,
  GraduationCap,
  Home,
  Shield,
  PiggyBank,
  MoreHorizontal,
  Users,
  MapPin,
  CreditCard,
  Building,
  Wallet,
  LucideIcon,
} from 'lucide-react';
import { Category } from '@/types';
import { cn } from '@/lib/utils';
import { getCategoryInfo } from '@/lib/categoryResolver';

const iconMap: Record<string, LucideIcon> = {
  Briefcase,
  Laptop,
  TrendingUp,
  Gift,
  Utensils,
  Car,
  Zap,
  Film,
  ShoppingBag,
  Heart,
  GraduationCap,
  Home,
  Shield,
  PiggyBank,
  MoreHorizontal,
  Users,
  MapPin,
  CreditCard,
  Building,
  Wallet,
};

interface CategoryIconProps {
  category: Category | string;
  className?: string;
  size?: 'sm' | 'md' | 'lg';
  showBackground?: boolean;
}

export function CategoryIcon({ 
  category, 
  className, 
  size = 'md',
  showBackground = false 
}: CategoryIconProps) {
  // Resolves built-in and custom (c_*) categories, always returning a
  // safe fallback so an unknown category can never crash the app.
  const info = getCategoryInfo(category);
  const Icon = iconMap[info.icon] || MoreHorizontal;

  const sizeClasses = {
    sm: 'w-4 h-4',
    md: 'w-5 h-5',
    lg: 'w-6 h-6',
  };

  const bgSizeClasses = {
    sm: 'w-8 h-8',
    md: 'w-10 h-10',
    lg: 'w-12 h-12',
  };

  if (showBackground) {
    return (
      <div className={cn(
        'rounded-xl flex items-center justify-center bg-white/5',
        bgSizeClasses[size],
        className
      )}>
        <Icon className={cn(sizeClasses[size], info.color)} />
      </div>
    );
  }

  return <Icon className={cn(sizeClasses[size], info.color, className)} />;
}
