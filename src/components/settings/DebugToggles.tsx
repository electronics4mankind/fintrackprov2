import { useEffect, useState } from 'react';
import { Switch } from '@/components/ui/switch';
import { Bug } from 'lucide-react';
import { toast } from 'sonner';

const CAT_KEY = 'debug_categories';
const BUILD_KEY = 'debug_build_diagnostics';

const read = (k: string) => {
  try { return localStorage.getItem(k) === '1'; } catch { return false; }
};
const write = (k: string, v: boolean) => {
  try { v ? localStorage.setItem(k, '1') : localStorage.removeItem(k); } catch {}
};

export const DebugToggles = () => {
  const [cats, setCats] = useState(false);
  const [build, setBuild] = useState(false);

  useEffect(() => {
    setCats(read(CAT_KEY));
    setBuild(read(BUILD_KEY));
  }, []);

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <Bug className="w-5 h-5 text-primary" />
        <h3 className="font-semibold">Developer Diagnostics</h3>
      </div>

      <div className="flex items-center justify-between">
        <div className="pr-3">
          <p className="text-sm font-medium">Category resolver logging</p>
          <p className="text-xs text-muted-foreground">
            Log custom-category snapshot references to the browser console.
          </p>
        </div>
        <Switch
          checked={cats}
          onCheckedChange={(v) => { setCats(v); write(CAT_KEY, v); }}
        />
      </div>

      <div className="flex items-center justify-between">
        <div className="pr-3">
          <p className="text-sm font-medium">Non-minified build diagnostics</p>
          <p className="text-xs text-muted-foreground">
            Prefer full React error messages. Applies to the next build
            (set <code className="text-[10px]">VITE_DEBUG_BUILD=1</code>).
          </p>
        </div>
        <Switch
          checked={build}
          onCheckedChange={(v) => {
            setBuild(v);
            write(BUILD_KEY, v);
            toast(v ? 'Debug build preference enabled' : 'Debug build preference disabled', {
              description: 'Rebuild the app for this change to take effect.',
            });
          }}
        />
      </div>
    </div>
  );
};
