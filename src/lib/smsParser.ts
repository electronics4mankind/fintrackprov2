// Best-effort SMS parser for Indian bank/UPI/credit-card alerts.
// Extracts amount, direction (debit/credit), merchant/counterparty, and date.

export type ParsedDirection = 'expense' | 'income' | 'unknown';

export interface ParsedSMS {
  amount: number | null;
  direction: ParsedDirection;
  counterparty: string | null;
  bank: string | null;
  rawDate: Date;
  body: string;
  address: string;
}

const DEBIT_HINTS = /\b(debited|debit|spent|paid|withdrawn|purchase|sent|txn of|transferred to|payment of)\b/i;
const CREDIT_HINTS = /\b(credited|credit|received|deposited|refund|cashback|salary|added)\b/i;
const BANK_HINTS = /\b(HDFC|ICICI|SBI|AXIS|KOTAK|YES|IDFC|PNB|BOB|CANARA|UNION|INDUSIND|RBL|FEDERAL|HSBC|CITI|AU |IDBI|UCO|IOB|AMEX|BOI|PAYTM|PHONEPE|GPAY|GOOGLEPAY|UPI)\b/i;

function parseAmount(body: string): number | null {
  // Match Rs. / INR / ₹ followed by number, optional commas/decimals
  const re = /(?:rs\.?|inr|₹)\s*([0-9]+(?:,[0-9]+)*(?:\.[0-9]+)?)/i;
  const m = body.match(re);
  if (m) return Number(m[1].replace(/,/g, ''));
  // Fallback: "amount of 1234.50"
  const m2 = body.match(/amount\s+(?:of\s+)?([0-9]+(?:,[0-9]+)*(?:\.[0-9]+)?)/i);
  if (m2) return Number(m2[1].replace(/,/g, ''));
  return null;
}

function parseCounterparty(body: string): string | null {
  // Common patterns:  "to MERCHANT" / "at MERCHANT" / "from PERSON" / "VPA name@bank"
  const patterns: RegExp[] = [
    /\bto\s+([A-Z0-9 &._-]{2,40})(?:\s+on|\s+via|\s+ref|\s+UPI|\.|,|$)/i,
    /\bat\s+([A-Z0-9 &._-]{2,40})(?:\s+on|\s+via|\.|,|$)/i,
    /\bfrom\s+([A-Z0-9 &._-]{2,40})(?:\s+on|\s+via|\s+ref|\.|,|$)/i,
    /VPA\s+([A-Za-z0-9._-]+@[A-Za-z]+)/i,
  ];
  for (const re of patterns) {
    const m = body.match(re);
    if (m) return m[1].trim().replace(/\s+/g, ' ');
  }
  return null;
}

function parseBank(address: string, body: string): string | null {
  const m = (address + ' ' + body).match(BANK_HINTS);
  return m ? m[1].toUpperCase().trim() : null;
}

export function parseSMS(address: string, body: string, rawDate: Date): ParsedSMS {
  const amount = parseAmount(body);
  let direction: ParsedDirection = 'unknown';
  if (DEBIT_HINTS.test(body)) direction = 'expense';
  else if (CREDIT_HINTS.test(body)) direction = 'income';

  return {
    amount,
    direction,
    counterparty: parseCounterparty(body),
    bank: parseBank(address, body),
    rawDate,
    body,
    address,
  };
}

// Heuristic: only treat SMS with amount + debit/credit hint as transaction-ish
export function isLikelyTransactionSMS(p: ParsedSMS): boolean {
  return p.amount !== null && p.amount > 0 && p.direction !== 'unknown';
}
