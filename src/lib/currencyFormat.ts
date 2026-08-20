// Shared currency formatting utilities used across UI and exports.
// jsPDF helvetica (WinAnsi) can't render many symbols (₹, ₨, ৳, ₦, etc.) —
// they render as "¹". CSV opened in Excel without a BOM shows "â‚¹".
// This module normalizes those cases so every export uses the same logic.

const WINANSI_SAFE = /^[\x20-\x7E€£¥¢]+$/;

/** Safe symbol for legacy encodings (jsPDF, CSV without BOM). */
export const safeCurrencySymbol = (symbol: string, code: string): string => {
  if (!symbol && !code) return ''; // explicit "no prefix" mode
  return WINANSI_SAFE.test(symbol) ? symbol : `${code} `;
};

/** Formats an amount with a currency prefix — safe for PDFs and CSV. */
export const formatSafeAmount = (
  amount: number,
  symbol: string,
  code: string
): string => {
  const prefix = safeCurrencySymbol(symbol, code);
  const abs = Math.abs(amount).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return amount < 0 ? `-${prefix}${abs}` : `${prefix}${abs}`;
};

/** Currency label used in report headers, e.g. "CURRENCY - INR". */
export const formatCurrencyLabel = (code: string): string => `${code}`;

/** Formats a date range, e.g. "01 Jul 2026 — 31 Jul 2026". */
export const formatPeriod = (from: Date, to: Date): string => {
  const fmt = (d: Date) =>
    d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
  return `${fmt(from)} — ${fmt(to)}`;
};
