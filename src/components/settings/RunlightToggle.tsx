import { useEffect, useState } from 'react';
import { Sparkles } from 'lucide-react';
import { Switch } from '@/components/ui/switch';
import { getRunlights, setRunlights, subscribeRunlights } from '@/lib/runlights';

export function RunlightToggle() {
  const [on, setOn] = useState(getRunlights() === 'on');

  useEffect(() => subscribeRunlights((s) => setOn(s === 'on')), []);

  return (
    <div className="flex items-center justify-between">
      <div className="flex items-center gap-3">
        <Sparkles className="w-5 h-5 text-primary" />
        <div>
          <p className="font-medium">Rainbow running lights</p>
          <p className="text-sm text-muted-foreground">
            Animated border glow on cards across the app
          </p>
        </div>
      </div>
      <Switch
        checked={on}
        onCheckedChange={(v) => setRunlights(v ? 'on' : 'off')}
        aria-label="Toggle rainbow running lights"
      />
    </div>
  );
}
