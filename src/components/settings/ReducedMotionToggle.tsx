import { useEffect, useState } from 'react';
import { Accessibility } from 'lucide-react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  getReducedMotion,
  setReducedMotion,
  subscribeReducedMotion,
  type ReducedMotionMode,
} from '@/lib/reducedMotion';

export function ReducedMotionToggle() {
  const [mode, setMode] = useState<ReducedMotionMode>(getReducedMotion());
  useEffect(() => subscribeReducedMotion(setMode), []);

  return (
    <div className="flex items-center justify-between gap-3">
      <div className="flex items-center gap-3">
        <Accessibility className="w-5 h-5 text-primary" />
        <div>
          <p className="font-medium">Reduced motion</p>
          <p className="text-sm text-muted-foreground">
            Disables rainbow running lights & animated borders
          </p>
        </div>
      </div>
      <Select
        value={mode}
        onValueChange={(v) => setReducedMotion(v as ReducedMotionMode)}
      >
        <SelectTrigger className="w-[130px]">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="system">System</SelectItem>
          <SelectItem value="on">On</SelectItem>
          <SelectItem value="off">Off</SelectItem>
        </SelectContent>
      </Select>
    </div>
  );
}
