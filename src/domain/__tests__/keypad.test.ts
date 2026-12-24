import { describe, expect, it } from '@jest/globals';

import { displayAmount, keypadFils, pressKey, type KeypadKey } from '../keypad';

const type = (keys: KeypadKey[]) => keys.reduce(pressKey, '');

describe('pressKey', () => {
  it('builds an amount', () => expect(type(['1', '2', '.', '5'])).toBe('12.5'));
  it('starts with 0 when the first key is the decimal point', () =>
    expect(type(['.', '7', '5'])).toBe('0.75'));
  it('allows only one decimal point', () => expect(type(['1', '.', '.', '2'])).toBe('1.2'));
  it('stops at three decimals', () => expect(type(['1', '.', '2', '3', '4', '5'])).toBe('1.234'));
  it('stops at five whole digits', () =>
    expect(type(['9', '9', '9', '9', '9', '9'])).toBe('99999'));
  it('drops leading zeros', () => expect(type(['0', '0', '7'])).toBe('7'));
  it('deletes the last character', () => expect(type(['1', '.', '5', 'del', 'del'])).toBe('1'));
  it('ignores delete on empty input', () => expect(pressKey('', 'del')).toBe(''));
});

describe('displayAmount / keypadFils', () => {
  it.each([
    ['', '0.000', 0],
    ['12', '12.000', 12000],
    ['12.5', '12.500', 12500],
    ['0.', '0.000', 0],
    ['3.075', '3.075', 3075],
  ])('%p shows %s = %d fils', (text, shown, fils) => {
    expect(displayAmount(text)).toBe(shown);
    expect(keypadFils(text)).toBe(fils);
  });
});
