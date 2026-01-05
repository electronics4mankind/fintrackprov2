import { useCallback, useRef } from 'react';
import confetti from 'canvas-confetti';

export function useConfetti() {
  const lastMilestoneRef = useRef<Record<string, number>>({});

  const celebrateMilestone = useCallback((milestone: number) => {
    const colors = {
      25: ['#3b82f6', '#60a5fa', '#93c5fd'],
      50: ['#8b5cf6', '#a78bfa', '#c4b5fd'],
      75: ['#f97316', '#fb923c', '#fdba74'],
      100: ['#eab308', '#facc15', '#fde047'],
    };

    const selectedColors = colors[milestone as keyof typeof colors] || colors[100];

    // Initial burst
    confetti({
      particleCount: milestone === 100 ? 150 : 80,
      spread: milestone === 100 ? 100 : 70,
      origin: { y: 0.6 },
      colors: selectedColors,
    });

    // Side bursts for 100%
    if (milestone === 100) {
      setTimeout(() => {
        confetti({
          particleCount: 50,
          angle: 60,
          spread: 55,
          origin: { x: 0 },
          colors: selectedColors,
        });
        confetti({
          particleCount: 50,
          angle: 120,
          spread: 55,
          origin: { x: 1 },
          colors: selectedColors,
        });
      }, 200);
    }
  }, []);

  const checkAndCelebrate = useCallback((goalId: string, oldProgress: number, newProgress: number) => {
    const milestones = [25, 50, 75, 100];
    
    for (const milestone of milestones) {
      // Check if we just crossed this milestone
      if (oldProgress < milestone && newProgress >= milestone) {
        // Check if we haven't celebrated this milestone for this goal recently
        const lastCelebrated = lastMilestoneRef.current[`${goalId}-${milestone}`];
        const now = Date.now();
        
        if (!lastCelebrated || now - lastCelebrated > 5000) {
          lastMilestoneRef.current[`${goalId}-${milestone}`] = now;
          celebrateMilestone(milestone);
          return milestone; // Return the milestone we're celebrating
        }
      }
    }
    return null;
  }, [celebrateMilestone]);

  return { celebrateMilestone, checkAndCelebrate };
}
