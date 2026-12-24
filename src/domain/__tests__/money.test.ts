import { describe, expect, it } from '@jest/globals';

import { formatFils, formatSignedFils, parseAmount } from '../money';

describe('formatFils', () => {
  it.each([
    [0, '0.000'],
    [5, '0.005'],
    [12345, '12.345'],
    [1234567, '1,234.567'],
    [-500, '-0.500'],
    [950000, '950.000'],
  ])('%d → %s', (fils, text) => {
    expect(formatFils(fils)).toBe(text);
  });

  it('adds explicit signs', () => {
    expect(formatSignedFils(25000)).toBe('+25.000');
    expect(formatSignedFils(-7990)).toBe('−7.990');
    expect(formatSignedFils(0)).toBe('0.000');
  });
});

describe('parseAmount', () => {
  it.each([
    ['12.5', 12500],
    ['0.1', 100],
    ['0.075', 75],
    ['1,204.330', 1204330],
    ['7', 7000],
    ['7.', 7000],
    [' 42.350 ', 42350],
  ])('%s → %d', (text, fils) => {
    expect(parseAmount(text)).toBe(fils);
  });

  it.each(['', 'abc', '1.2345', '-5', '1.2.3', '99999999'])('rejects %p', (text) => {
    expect(parseAmount(text)).toBeNull();
  });
});
