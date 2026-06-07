import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { LogOut, Loader2 } from 'lucide-react';
import { useApp } from '@/contexts/AppContext';
import { useNavigate } from 'react-router-dom';

interface Props {
  open: boolean;
  onOpenChange: (o: boolean) => void;
}

export function LogoutConfirmDialog({ open, onOpenChange }: Props) {
  const { logout } = useApp();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);

  const handleConfirm = async () => {
    setBusy(true);
    try {
      await logout(); // purges tokens + cached profile, redirects via window.location
    } finally {
      setBusy(false);
      onOpenChange(false);
      navigate('/auth');
    }
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !busy && onOpenChange(o)}>
      <DialogContent className="bg-card border-border">
        <DialogHeader>
          <DialogTitle className="font-display flex items-center gap-2">
            <LogOut className="w-5 h-5 text-expense" />
            Log out of FinTrack?
          </DialogTitle>
          <DialogDescription>
            You will be signed out and returned to the login page. The following
            will be cleared from this device:
          </DialogDescription>
        </DialogHeader>
        <ul className="text-sm text-muted-foreground list-disc pl-5 space-y-1">
          <li>Authentication tokens (Supabase session)</li>
          <li>Cached profile, transactions, and budgets</li>
          <li>Tab session marker (forces a blank cold-start next launch)</li>
        </ul>
        <DialogFooter className="gap-2 sm:gap-2">
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={busy}>
            Cancel
          </Button>
          <Button
            onClick={handleConfirm}
            disabled={busy}
            className="bg-expense hover:bg-expense/90 text-expense-foreground"
          >
            {busy ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <LogOut className="w-4 h-4 mr-2" />}
            Log out & clear data
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
