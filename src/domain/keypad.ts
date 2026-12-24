import { parseAmount, type Fils } from './money';

export type KeypadKey = '0' | '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | '.' | 'del';

const MAX_INT_DIGITS = 5;
const MAX_DECIMALS = 3;

export function pressKey(current: string, key: KeypadKey): string {
  if (key === 'del') return current.slice(0, -1);
  const [intPart = '', decPart] = current.split('.');
  if (key === '.') return decPart === undefined ? (intPart || '0') + '.' : current;
  if (decPart !== undefined) return decPart.length < MAX_DECIMALS ? current + key : current;
  if (intPart === '0') return key;
  return intPart.length < MAX_INT_DIGITS ? current + key : current;
}

export function displayAmount(current: string): string {
  const [intPart = '', decPart = ''] = current.split('.');
  return `${intPart || '0'}.${decPart.padEnd(MAX_DECIMALS, '0')}`;
}

export function keypadFils(current: string): Fils {
  return parseAmount(current || '0') ?? 0;
}
