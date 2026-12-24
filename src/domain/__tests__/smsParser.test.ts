import { describe, expect, it } from '@jest/globals';

import { normalizeSms, parseSms, smsFingerprint } from '../sms/parser';

const cases: [string, string, ReturnType<typeof parseSms>][] = [
  [
    'card purchase',
    'Successful card Transaction by 400000******1111 with amount 00.875 JOD to SAMPLE OPTICS On 2025-03-02 at 14:22:07 AST current balance 212.000 JOD.',
    { kind: 'purchase', amountFils: 875, merchantRaw: 'SAMPLE OPTICS' },
  ],
  [
    'bill payment',
    'Successful payment to SampleTel with amount: JOD 14.350. Current balance: JOD 88.000.',
    { kind: 'purchase', amountFils: 14350, merchantRaw: 'SampleTel' },
  ],
  [
    'bill payment, two-word biller',
    'Successful payment to Sample Water with amount: JOD 9.120. Current balance: JOD 47.000.',
    { kind: 'purchase', amountFils: 9120, merchantRaw: 'Sample Water' },
  ],
  [
    'transfer to a phone number',
    'Successful transfer of JOD45.000 to 00962790000001 Current balance JOD118.000.',
    { kind: 'transfer', amountFils: 45000, merchantRaw: '00962790000001' },
  ],
  [
    'transfer with double space',
    'Successful transfer of  JOD1.500 to 00962790000002 Current balance JOD27.500.',
    { kind: 'transfer', amountFils: 1500, merchantRaw: '00962790000002' },
  ],
  [
    'transfer to a wallet alias',
    'Successful transfer of JOD12.000 to TESTWALLET Current balance JOD54.000.',
    { kind: 'transfer', amountFils: 12000, merchantRaw: 'TESTWALLET' },
  ],
  [
    'received from an IBAN split by a line break',
    'Successfully received 3.000 JOD from JO00TEST0000000000\n000000000011 Current balance JOD81.000 JOD.',
    { kind: 'deposit', amountFils: 3000, merchantRaw: 'JO00TEST0000000000000000000011' },
  ],
  [
    'received, amount and currency split across lines',
    'Successfully received 100.000\nJOD from JO00TEST2020000020000000000002 Current balance JOD120.000 JOD.',
    { kind: 'deposit', amountFils: 100000, merchantRaw: 'JO00TEST2020000020000000000002' },
  ],

  [
    'purchase, Arabic',
    'JO\nتم قيد حركة شراء من حسابكم 900*1234 من SAMPLE CAFE بمبلغ JOD 3.500 بتاريخ 05/03/2025 18:40. الرصيد 742.000 دينار اردني.',
    { kind: 'purchase', amountFils: 3500, merchantRaw: 'SAMPLE CAFE' },
  ],
  [
    'purchase, merchant with a dash',
    'JO\nتم قيد حركة شراء من حسابكم 900*1234 من SAMPLE GRILL HOUSE - JA بمبلغ JOD 5.250 بتاريخ 06/03/2025 20:10. الرصيد 736.750 دينار اردني.',
    { kind: 'purchase', amountFils: 5250, merchantRaw: 'SAMPLE GRILL HOUSE - JA' },
  ],
  [
    'CliQ payment to an account (لحساب ... من)',
    'JO\nتم قيد دفعة كليك 35.000JOD لحساب TEST PERSON ONE من 900*1234 الرصيد 610.000JOD',
    { kind: 'transfer', amountFils: 35000, merchantRaw: 'TEST PERSON ONE' },
  ],
  [
    'CliQ payment, from-account first (من حساب ... إلى)',
    'JO\nتم قيد دفعة كليك بمبلغ 3.750JOD من حساب 900*1234 إلى TEST PERSON NUMBER TWO الرصيد 506.250JOD',
    { kind: 'transfer', amountFils: 3750, merchantRaw: 'TEST PERSON NUMBER TWO' },
  ],
  [
    'CliQ payment, shop account name',
    'JO\nتم قيد دفعة كليك 22.000JOD لحساب Sample Corner shop من 900*1234 الرصيد 488.000JOD',
    { kind: 'transfer', amountFils: 22000, merchantRaw: 'Sample Corner shop' },
  ],
  [
    'cash withdrawal, Arabic',
    'JO\nتم قيد حركة سحب بمبلغ JOD 70.000 من حسابكم 900*1234 لدى Sample Town Br بتاريخ 09/03/2025 الساعة 11:45. الرصيد المتوفر 418.250. REF 000000000001',
    { kind: 'atm', amountFils: 70000, merchantRaw: 'ATM Sample Town Br' },
  ],

  [
    'debit, Arabic with دينار',
    'تم خصم مبلغ 6.250 دينار من بطاقتك المنتهية بـ 4821 لدى SNABEL REST AMMAN بتاريخ 20-12-2026',
    { kind: 'purchase', amountFils: 6250, merchantRaw: 'SNABEL REST AMMAN' },
  ],
  [
    'card purchase, English with available balance',
    'Purchase of JOD 7.990 at PAYPAL *NFLX7781 on card ***4821. Avl bal JOD 1,196.340',
    { kind: 'purchase', amountFils: 7990, merchantRaw: 'PAYPAL *NFLX7781' },
  ],
  [
    'salary deposit',
    'تم إيداع راتب بقيمة 950.000 دينار في حسابك من ACME TECH LLC',
    { kind: 'salary', amountFils: 950000, merchantRaw: 'ACME TECH LLC' },
  ],
  [
    'ATM withdrawal with ATM in the name',
    'تم سحب مبلغ 60.000 دينار من صراف ATM ARAB BANK SWEIFIEH بتاريخ 20-12-2026',
    { kind: 'atm', amountFils: 60000, merchantRaw: 'ATM ARAB BANK SWEIFIEH' },
  ],
  [
    'incoming CliQ',
    'استلمت حوالة CliQ بمبلغ 20.000 دينار من SARA M',
    { kind: 'deposit', amountFils: 20000, merchantRaw: 'SARA M' },
  ],
  [
    'outgoing CliQ',
    'تم تحويل مبلغ 15.000 دينار عبر CliQ إلى MOHAMMAD K',
    { kind: 'transfer', amountFils: 15000, merchantRaw: 'MOHAMMAD K' },
  ],
  [
    'reversal',
    'تم عكس عملية بمبلغ 18.500 دينار لدى BURGER MAKER ABDOUN وإرجاعها لبطاقتك المنتهية بـ 4821',
    { kind: 'refund', amountFils: 18500, merchantRaw: 'BURGER MAKER ABDOUN' },
  ],
  [
    'English refund',
    'Refund of JOD 12.000 from ZARA CITY MALL credited to card ***4821.',
    { kind: 'refund', amountFils: 12000, merchantRaw: 'ZARA CITY MALL' },
  ],
  [
    'balance printed before the amount',
    'Your balance is JOD 500.000. Purchase of JOD 3.250 at CAREEM RIDE.',
    { kind: 'purchase', amountFils: 3250, merchantRaw: 'CAREEM RIDE' },
  ],
  [
    'Arabic-Indic digits and direction marks',
    '\u200fتم قيد حركة شراء من حسابكم ٩٠٠*١٢٣٤ من \u200eSAMPLE W MART\u200f بمبلغ JOD ١٫٧٥٠ بتاريخ ١٠/٠٣/٢٠٢٥',
    { kind: 'purchase', amountFils: 1750, merchantRaw: 'SAMPLE W MART' },
  ],
  [
    'Arabic name order scrambled: falls back to the Latin name',
    'JO تم قيد حركة شراء SAMPLE BOOK CORNER LLC بمبلغ JOD 2.450 بتاريخ 14/03/2025 09:05 الرصيد 321.000 دينار اردني.',
    { kind: 'purchase', amountFils: 2450, merchantRaw: 'SAMPLE BOOK CORNER LLC' },
  ],

  [
    'debited, English, card masked with X',
    'Your card XXXX4821 has been debited with JOD 15.750 at CARREFOUR CITY MALL on 21-Dec-2026. Available balance JOD 410.000',
    { kind: 'purchase', amountFils: 15750, merchantRaw: 'CARREFOUR CITY MALL' },
  ],
  [
    'labelled fields',
    'POS Purchase\nAmount: JOD 9.500\nMerchant: SHAWARMA REEM\nCard: ***4821\nBal: JOD 220.000',
    { kind: 'purchase', amountFils: 9500, merchantRaw: 'SHAWARMA REEM' },
  ],
  [
    'used for, with @',
    'Card ending 4821 used for JD 3.000 @ TALABAT JORDAN 21/12 14:05',
    { kind: 'purchase', amountFils: 3000, merchantRaw: 'TALABAT JORDAN' },
  ],
  [
    'foreign currency with JOD equivalent',
    'Purchase of USD 10.00 (JOD 7.090) at SPOTIFY STOCKHOLM on card ***4821',
    { kind: 'purchase', amountFils: 7090, merchantRaw: 'SPOTIFY STOCKHOLM' },
  ],
  [
    'foreign currency only',
    'Purchase of USD 12.99 at AMAZON MKTPLACE on card ***4821',
    {
      kind: 'purchase',
      amountFils: null,
      merchantRaw: 'AMAZON MKTPLACE',
      foreignAmount: 'USD 12.99',
    },
  ],
  [
    'amount with no currency',
    'تمت عملية شراء بمبلغ 2.250 لدى ZAIN SHOP بنجاح',
    { kind: 'purchase', amountFils: 2250, merchantRaw: 'ZAIN SHOP' },
  ],
  [
    'credited to account, English',
    'Your account has been credited with JOD 250.000 from MOHAMMAD ALI. Balance JOD 640.000',
    { kind: 'deposit', amountFils: 250000, merchantRaw: 'MOHAMMAD ALI' },
  ],
  [
    'debit card receives money',
    'Your Debit Card ***4821 was credited with JOD 20.000 from SAMI K',
    { kind: 'deposit', amountFils: 20000, merchantRaw: 'SAMI K' },
  ],
  [
    'incoming CliQ, Arabic',
    'تم قيد حوالة كليك واردة بمبلغ 35.000 دينار من OMAR SAMI الى حسابكم',
    { kind: 'deposit', amountFils: 35000, merchantRaw: 'OMAR SAMI' },
  ],
  [
    'transfer from your account to a person',
    'Transfer of JOD 50.000 from your account to LINA HASSAN was successful.',
    { kind: 'transfer', amountFils: 50000, merchantRaw: 'LINA HASSAN' },
  ],
  [
    'bill payment, Arabic',
    'تم تسديد فاتورة كهرباء بقيمة 31.400 د.أ لصالح JEPCO',
    { kind: 'purchase', amountFils: 31400, merchantRaw: 'JEPCO' },
  ],
  [
    'ATM, English',
    'ATM withdrawal of JOD 40.000 at HOUSING BANK ABDALI on 21/12/2026. Avl Bal JOD 300.000',
    { kind: 'atm', amountFils: 40000, merchantRaw: 'ATM HOUSING BANK ABDALI' },
  ],
  [
    'thousands separator',
    'Purchase of JOD 1,250.000 at IKEA AMMAN',
    { kind: 'purchase', amountFils: 1250000, merchantRaw: 'IKEA AMMAN' },
  ],
  [
    'English with no anchor word: capitals name',
    'POS JOD 5.000 CAREEM HALA 21/12/2026',
    { kind: 'purchase', amountFils: 5000, merchantRaw: 'CAREEM HALA' },
  ],
];

describe('parseSms: transactions', () => {
  it.each(cases)('%s', (_name, body, expected) => {
    expect(parseSms(body)).toEqual(expected);
  });
});

describe('parseSms: messages that are not transactions', () => {
  it.each([
    [
      'verification code',
      "Verification code (رمز التحقق) 10101 يستخدم هذا الرمز السري لمرة واحدة فقط، يرجى عدم الإفصاح عنه لأي جهة This code is only valid for one time, please don't share it with anyone",
    ],
    [
      'card activation',
      'Your Zain Cash card 400000******1111 linked to wallet 0790000000 has been activated.',
    ],
    [
      'zero fee notice',
      'Enjoy the new virtual card! Issuance fees of JOD00.000 have been deducted. The remaining balance is JOD24.500. Reference: (0000000000001).',
    ],
    ['plain text', 'رصيدك الحالي غير متوفر'],
    [
      'OTP that mentions a purchase',
      'Your OTP for purchase of JOD 25.000 at AMAZON is 482913. Do not share it.',
    ],
    ['declined', 'Transaction of JOD 30.000 at NOON was declined due to insufficient funds.'],
    ['declined, Arabic', 'تم رفض عملية شراء بمبلغ 12.000 دينار لدى CAREEM'],
    ['promotion with amounts', 'Enjoy 20% cashback on purchases above JOD 50 this weekend!'],
    ['due reminder', 'Reminder: your credit card payment of JOD 120.000 is due on 25/12/2026.'],
    ['balance only', 'Your available balance is JOD 410.200'],
  ])('%s', (_name, body) => {
    expect(parseSms(body).kind).toBe('info');
  });

  it('keeps a real fee as spending', () => {
    expect(
      parseSms('Card issuance fees of JOD 2.000 have been deducted. Balance JOD 10.000').kind,
    ).toBe('purchase');
  });

  it('reports an unreadable amount instead of guessing', () => {
    expect(parseSms('تم قيد حركة شراء لدى CAREEM')).toEqual({
      kind: 'purchase',
      amountFils: null,
      merchantRaw: 'CAREEM',
    });
  });
});

describe('normalizeSms', () => {
  it('converts digits and removes direction marks', () =>
    expect(normalizeSms('\u200f١٢٫٥\u200e  JOD\n')).toBe('12.5 JOD'));
});

describe('smsFingerprint', () => {
  it('is stable and distinguishes inputs', () => {
    const a = smsFingerprint('ArabBank', 1, 'hello');
    expect(smsFingerprint('ArabBank', 1, 'hello')).toBe(a);
    expect(smsFingerprint('ArabBank', 2, 'hello')).not.toBe(a);
    expect(a).toMatch(/^[0-9a-f]{16}$/);
  });
});
