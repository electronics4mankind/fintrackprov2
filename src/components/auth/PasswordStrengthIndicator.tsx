import { useMemo } from 'react';
import { getPasswordStrength } from '@/lib/security';
import { cn } from '@/lib/utils';

interface PasswordStrengthIndicatorProps {
  password: string;
  className?: string;
}

export function PasswordStrengthIndicator({ password, className }: PasswordStrengthIndicatorProps) {
  const strength = useMemo(() => getPasswordStrength(password), [password]);
  
  if (!password) return null;
  
  const colorMap = {
    weak: 'bg-destructive',
    fair: 'bg-orange-500',
    good: 'bg-yellow-500',
    strong: 'bg-green-500',
  };
  
  const widthMap = {
    weak: 'w-1/4',
    fair: 'w-2/4',
    good: 'w-3/4',
    strong: 'w-full',
  };
  
  return (
    <div className={cn('space-y-2', className)}>
      <div className="h-1.5 bg-muted rounded-full overflow-hidden">
        <div 
          className={cn(
            'h-full transition-all duration-300 rounded-full',
            colorMap[strength.label],
            widthMap[strength.label]
          )} 
        />
      </div>
      <div className="flex items-center justify-between text-xs">
        <span className={cn(
          'font-medium capitalize',
          strength.label === 'weak' && 'text-destructive',
          strength.label === 'fair' && 'text-orange-500',
          strength.label === 'good' && 'text-yellow-600',
          strength.label === 'strong' && 'text-green-500',
        )}>
          {strength.label}
        </span>
        {strength.feedback.length > 0 && (
          <span className="text-muted-foreground">
            {strength.feedback[0]}
          </span>
        )}
      </div>
    </div>
  );
}
