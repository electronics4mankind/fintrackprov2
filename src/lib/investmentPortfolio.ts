export interface InvestmentAmounts {
  invested_amount: number;
  current_value: number;
  monthly_contribution: number;
}

export interface InvestmentSummary {
  investedAmount: number;
  currentValue: number;
  monthlyContribution: number;
  gainLoss: number;
  gainLossPercent: number;
}

export function calculateInvestmentSummary(rows: InvestmentAmounts[]): InvestmentSummary {
  const totals = rows.reduce(
    (summary, row) => ({
      investedAmount: summary.investedAmount + Number(row.invested_amount),
      currentValue: summary.currentValue + Number(row.current_value),
      monthlyContribution: summary.monthlyContribution + Number(row.monthly_contribution),
    }),
    { investedAmount: 0, currentValue: 0, monthlyContribution: 0 },
  );

  const gainLoss = totals.currentValue - totals.investedAmount;

  return {
    ...totals,
    gainLoss,
    gainLossPercent: totals.investedAmount > 0 ? (gainLoss / totals.investedAmount) * 100 : 0,
  };
}