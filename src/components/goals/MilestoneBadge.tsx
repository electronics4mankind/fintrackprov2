import { motion } from 'framer-motion';
import { Star, Trophy, Sparkles, Crown } from 'lucide-react';

interface MilestoneBadgeProps {
  milestone: 25 | 50 | 75 | 100;
  achieved: boolean;
  compact?: boolean;
}

const milestoneConfig = {
  25: { 
    icon: Star, 
    label: 'Getting Started', 
    color: 'from-blue-400 to-blue-600',
    bgColor: 'bg-blue-500/10',
    textColor: 'text-blue-400'
  },
  50: { 
    icon: Sparkles, 
    label: 'Halfway There', 
    color: 'from-purple-400 to-purple-600',
    bgColor: 'bg-purple-500/10',
    textColor: 'text-purple-400'
  },
  75: { 
    icon: Trophy, 
    label: 'Almost Done', 
    color: 'from-orange-400 to-orange-600',
    bgColor: 'bg-orange-500/10',
    textColor: 'text-orange-400'
  },
  100: { 
    icon: Crown, 
    label: 'Goal Complete!', 
    color: 'from-yellow-400 to-yellow-600',
    bgColor: 'bg-yellow-500/10',
    textColor: 'text-yellow-400'
  },
};

export function MilestoneBadge({ milestone, achieved, compact = false }: MilestoneBadgeProps) {
  const config = milestoneConfig[milestone];
  const Icon = config.icon;

  if (compact) {
    return (
      <motion.div
        initial={achieved ? { scale: 0 } : { scale: 1 }}
        animate={{ scale: 1 }}
        className={`w-8 h-8 rounded-full flex items-center justify-center ${
          achieved ? `bg-gradient-to-br ${config.color}` : 'bg-muted/20'
        }`}
      >
        <Icon className={`w-4 h-4 ${achieved ? 'text-white' : 'text-muted-foreground/50'}`} />
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={achieved ? { scale: 0, rotate: -180 } : {}}
      animate={{ scale: 1, rotate: 0 }}
      transition={{ type: "spring", stiffness: 200, damping: 15 }}
      className={`flex items-center gap-2 px-3 py-1.5 rounded-full ${
        achieved ? config.bgColor : 'bg-muted/10'
      }`}
    >
      <Icon className={`w-4 h-4 ${achieved ? config.textColor : 'text-muted-foreground/50'}`} />
      <span className={`text-xs font-medium ${achieved ? config.textColor : 'text-muted-foreground/50'}`}>
        {milestone}%
      </span>
    </motion.div>
  );
}

export function MilestoneTracker({ progress }: { progress: number }) {
  const milestones: (25 | 50 | 75 | 100)[] = [25, 50, 75, 100];
  
  return (
    <div className="flex items-center justify-between gap-2">
      {milestones.map((milestone) => (
        <MilestoneBadge 
          key={milestone} 
          milestone={milestone} 
          achieved={progress >= milestone}
          compact
        />
      ))}
    </div>
  );
}
