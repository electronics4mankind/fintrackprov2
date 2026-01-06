import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';

interface QuickAddModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  goalName: string;
  onAdd: (amount: number, notes: string) => void;
  formatAmount: (amount: number) => string;
}

const quickAmounts = [100, 500, 1000, 2500, 5000];

export function QuickAddModal({ open, onOpenChange, goalName, onAdd, formatAmount }: QuickAddModalProps) {
  const [amount, setAmount] = useState('');
  const [notes, setNotes] = useState('');

  const handleSubmit = () => {
    const numAmount = parseFloat(amount);
    if (numAmount > 0) {
      onAdd(numAmount, notes);
      setAmount('');
      setNotes('');
      onOpenChange(false);
    }
  };

  const handleQuickAdd = (quickAmount: number) => {
    setAmount(quickAmount.toString());
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-card border-white/10">
        <DialogHeader>
          <DialogTitle className="font-display">Add to {goalName}</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {/* Quick Amount Buttons */}
          <div className="space-y-2">
            <Label className="text-muted-foreground">Quick add</Label>
            <div className="flex flex-wrap gap-2">
              {quickAmounts.map((quickAmount) => (
                <Button
                  key={quickAmount}
                  variant={amount === quickAmount.toString() ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => handleQuickAdd(quickAmount)}
                >
                  +{formatAmount(quickAmount)}
                </Button>
              ))}
            </div>
          </div>

          {/* Custom Amount */}
          <div className="space-y-2">
            <Label htmlFor="customAmount">Custom amount</Label>
            <Input
              id="customAmount"
              type="number"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="Enter amount"
              min="0"
              step="0.01"
            />
          </div>

          {/* Notes */}
          <div className="space-y-2">
            <Label htmlFor="notes">Notes (optional)</Label>
            <Textarea
              id="notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g., Birthday gift, Monthly savings..."
              rows={2}
            />
          </div>

          {/* Actions */}
          <div className="flex gap-3 pt-2">
            <Button variant="outline" onClick={() => onOpenChange(false)} className="flex-1">
              Cancel
            </Button>
            <Button 
              onClick={handleSubmit} 
              className="flex-1"
              disabled={!amount || parseFloat(amount) <= 0}
            >
              Add Funds
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}