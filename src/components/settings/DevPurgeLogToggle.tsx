import { useEffect, useState } from 'react';
import { Bug } from 'lucide-react';
import { Switch } from '@/components/ui/switch';
import {
  getPurgeLogVisible,
  setPurgeLogVisible,
  subscribePurgeLogVisible,
} from '@/lib/purgeLogVisibility';

export function DevPurgeLogToggle() {
  const [on, setOn] = useState(getPurgeLogVisible());
  useEffect(() => subscribePurgeLogVisible(setOn), []);

  return (
    <div className="flex items-center justify-between">
      <div className="flex items-center gap-3">
        <Bug className="w-5 h-5 text-primary" />
        <div>
          <p className="font-medium">Purge status log panel</p>
          <p className="text-sm text-muted-foreground">
            Floating developer panel for cache wipe events
          </p>
        </div>
      </div>
      <Switch
        checked={on}
        onCheckedChange={setPurgeLogVisible}
        aria-label="Toggle purge status log panel"
      />
    </div>
  );
}
