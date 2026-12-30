export type Fils = number;

export const FILS_PER_DINAR = 1000;
const MAX_INT_DIGITS = 7;

function groupThousands(digits: string): string {
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

export function formatFils(amount: Fils): string {
  const sign = amount < 0 ? '-' : '';
  const abs = Math.abs(Math.trunc(amount));
  const dinars = Math.floor(abs / FILS_PER_DINAR);
  const fils = abs % FILS_PER_DINAR;
  return `${sign}${groupThousands(String(dinars))}.${String(fils).padStart(3, '0')}`;
}

export function formatSignedFils(amount: Fils): string {
  if (amount === 0) return formatFils(0);
  return (amount > 0 ? '+' : '−') + formatFils(Math.abs(amount));
}

export function parseAmount(input: string): Fils | null {
  const text = input.trim().replace(/,/g, '');
  const match = /^(\d+)(?:\.(\d{0,3}))?$/.exec(text);
  if (!match) return null;
  const intPart = match[1] ?? '0';
  const decPart = match[2] ?? '';
  if (intPart.replace(/^0+/, '').length > MAX_INT_DIGITS) return null;
  return Number(intPart) * FILS_PER_DINAR + Number(decPart.padEnd(3, '0'));
}

export function dinarsToFils(dinars: number): Fils {
  return Math.round(dinars * FILS_PER_DINAR);
}

export function acceptsAmountInput(text: string): boolean {
  return !/[.٫][0-9٠-٩]{4,}/.test(text);
}
