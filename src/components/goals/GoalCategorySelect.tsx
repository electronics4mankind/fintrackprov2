import type { ElementType } from 'react';
import {
  Shield,
  Plane,
  Home,
  GraduationCap,
  Car,
  Gift,
  Heart,
  Briefcase,
  Sparkles,
  Target,
} from 'lucide-react';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';
export interface GoalCategory {
  id: string;
  label: string;
  icon: ElementType;
  color: string;
}

export const GOAL_CATEGORIES: GoalCategory[] = [
  { id: 'emergency', label: 'Emergency', icon: Shield, color: '#ef4444' },
  { id: 'travel', label: 'Travel', icon: Plane, color: '#3b82f6' },
  { id: 'home', label: 'Home', icon: Home, color: '#f59e0b' },
  { id: 'education', label: 'Education', icon: GraduationCap, color: '#8b5cf6' },
  { id: 'vehicle', label: 'Vehicle', icon: Car, color: '#06b6d4' },
  { id: 'gift', label: 'Gift', icon: Gift, color: '#ec4899' },
  { id: 'health', label: 'Health', icon: Heart, color: '#22c55e' },
  { id: 'business', label: 'Business', icon: Briefcase, color: '#6366f1' },
  { id: 'luxury', label: 'Luxury', icon: Sparkles, color: '#d946ef' },
  { id: 'general', label: 'General', icon: Target, color: '#64748b' },
];

interface GoalCategorySelectProps {
  value: string;
  onChange: (category: GoalCategory) => void;
}

export function GoalCategorySelect({ value, onChange }: GoalCategorySelectProps) {
  return (
    <div className="space-y-2">
      <Label>Category</Label>
      <div className="grid grid-cols-5 gap-2">
        {GOAL_CATEGORIES.map((category) => {
          const Icon = category.icon;
          const isSelected = value === category.id;
          
          return (
            <button
              key={category.id}
              type="button"
              onClick={() => onChange(category)}
              className={cn(
                "flex flex-col items-center gap-1 p-2 rounded-xl transition-all",
                isSelected 
                  ? "ring-2 ring-primary bg-primary/10" 
                  : "bg-muted/50 hover:bg-muted"
              )}
            >
              <div 
                className="w-8 h-8 rounded-lg flex items-center justify-center"
                style={{ backgroundColor: `${category.color}20` }}
              >
                <Icon className="w-4 h-4" style={{ color: category.color }} />
              </div>
              <span className="text-[10px] font-medium text-center leading-tight">
                {category.label}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function getCategoryById(id: string): GoalCategory {
  return GOAL_CATEGORIES.find(c => c.id === id) || GOAL_CATEGORIES[GOAL_CATEGORIES.length - 1];
}