import { Smartphone, ShieldAlert } from 'lucide-react';
import { Capacitor } from '@capacitor/core';

/**
 * Blocks the app when it is not running inside the native
 * Capacitor shell (Android/iOS). Allows the Lovable preview
 * (id-preview*.lovable.app) so the app can still be edited & QA'd.
 */
export function WebBlock({ children }: { children: React.ReactNode }) {
  const isNative = Capacitor.isNativePlatform();
  const host = typeof window !== 'undefined' ? window.location.hostname : '';
  const isPreview =
    host.endsWith('.lovable.app') ||
    host.endsWith('.lovableproject.com') ||
    host === 'localhost' ||
    host === '127.0.0.1';

  if (isNative || isPreview) return <>{children}</>;

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-gradient-to-br from-slate-950 via-slate-900 to-emerald-950 px-6">
      <div className="max-w-md w-full text-center space-y-6 p-8 rounded-3xl border border-emerald-500/20 bg-slate-900/60 backdrop-blur-xl shadow-2xl">
        <div className="mx-auto w-20 h-20 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center">
          <ShieldAlert className="w-10 h-10 text-emerald-400" />
        </div>
        <div className="space-y-2">
          <h1 className="text-2xl font-bold text-white">Mobile App Only</h1>
          <p className="text-slate-300 text-sm leading-relaxed">
            FinTrack is available exclusively on Android &amp; iOS.
            The web version has been disabled to keep your financial data secure.
          </p>
        </div>
        <div className="flex items-center justify-center gap-2 text-emerald-400 text-sm">
          <Smartphone className="w-4 h-4" />
          <span>Please open FinTrack on your mobile device</span>
        </div>
        <p className="text-xs text-slate-500 pt-4 border-t border-white/5">
          © 2026 Syed Safiur Rahaman. Conceptualized &amp; Developed with AI-Assisted Coding. ❤️
        </p>
      </div>
    </div>
  );
}
