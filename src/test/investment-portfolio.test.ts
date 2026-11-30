import { describe, expect, it } from 'vitest';
import { calculateInvestmentSummary } from '@/lib/investmentPortfolio';

describe('calculateInvestmentSummary', () => {
  it('totals invested value, current value, monthly contributions, and return', () => {
    const summary = calculateInvestmentSummary([
      { invested_amount: 100000, current_value: 118000, monthly_contribution: 5000 },
      { invested_amount: 25000, current_value: 23000, monthly_contribution: 2500 },
    ]);

    expect(summary).toEqual({
      investedAmount: 125000,
      currentValue: 141000,
      monthlyContribution: 7500,
      gainLoss: 16000,
      gainLossPercent: 12.8,
    });
  });

  it('returns a zero percentage when there is no invested principal', () => {
    const summary = calculateInvestmentSummary([
      { invested_amount: 0, current_value: 200, monthly_contribution: 0 },
    ]);

    expect(summary.gainLoss).toBe(200);
    expect(summary.gainLossPercent).toBe(0);
  });
});