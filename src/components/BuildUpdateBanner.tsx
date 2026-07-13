import { useEffect, useState } from 'react';
import { RefreshCw, X } from 'lucide-react';
import { subscribeBuildUpdate, acceptBuildUpdate } from '@/lib/buildVersionCheck';
import { emitBeforeReload } from '@/lib/reloadState';

export const BuildUpdateBanner = () => {
  const [show, setShow] = useState(false);

  useEffect(() => subscribeBuildUpdate(() => setShow(true)), []);

  if (!show) return null;

  const reload = () => {
    acceptBuildUpdate();
    emitBeforeReload();
    window.location.reload();
  };

  return (
    <div className="fixed top-3 left-1/2 -translate-x-1/2 z-[100] max-w-md w-[92%]">
      <div className="glass-card px-4 py-3 flex items-center gap-3 shadow-lg border border-primary/30">
        <RefreshCw className="w-4 h-4 text-primary shrink-0" />
        <p className="text-sm flex-1">A new version of the app is available.</p>
        <button
          onClick={reload}
          className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-primary text-primary-foreground hover:opacity-90"
        >
          Reload now
        </button>
        <button
          onClick={() => setShow(false)}
          aria-label="Dismiss"
          className="text-muted-foreground hover:text-foreground"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
