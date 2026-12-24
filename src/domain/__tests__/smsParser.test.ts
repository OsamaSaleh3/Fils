import { describe, expect, it } from '@jest/globals';

import { normalizeSms, parseSms, smsFingerprint } from '../sms/parser';

const cases: [string, string, ReturnType<typeof parseSms>][] = [
  [
    'card purchase',
    'Successful card Transaction by 528508******1111 with amount 00.660 JOD to AMMAN VISION On 2026-10-31 at 10:50:43 AST current balance 134.000 JOD.',
    { kind: 'purchase', amountFils: 660, merchantRaw: 'AMMAN VISION' },
  ],
  [
    'bill payment',
    'Successful payment to Umniah with amount: JOD 20.880. Current balance: JOD 59.000.',
    { kind: 'purchase', amountFils: 20880, merchantRaw: 'Umniah' },
  ],
  [
    'bill payment, two-word biller',
    'Successful payment to Miyahuna Amman with amount: JOD 6.480. Current balance: JOD 31.000.',
    { kind: 'purchase', amountFils: 6480, merchantRaw: 'Miyahuna Amman' },
  ],
  [
    'transfer to a phone number',
    'Successful transfer of JOD60.000 to 00962790000001 Current balance JOD73.000.',
    { kind: 'transfer', amountFils: 60000, merchantRaw: '00962790000001' },
  ],
  [
    'transfer with double space',
    'Successful transfer of  JOD1.000 to 00962790000002 Current balance JOD30.000.',
    { kind: 'transfer', amountFils: 1000, merchantRaw: '00962790000002' },
  ],
  [
    'transfer to a wallet alias',
    'Successful transfer of JOD10.000 to SAMIJO Current balance JOD65.000.',
    { kind: 'transfer', amountFils: 10000, merchantRaw: 'SAMIJO' },
  ],
  [
    'received from an IBAN split by a line break',
    'Successfully received 2.000 JOD from JO00TEST1010000010\n162620520101 Current balance JOD75.000 JOD.',
    { kind: 'deposit', amountFils: 2000, merchantRaw: 'JO00TEST1010000010162620520101' },
  ],
  [
    'received, amount and currency split across lines',
    'Successfully received 100.000\nJOD from JO00TEST2020000020000000000002 Current balance JOD120.000 JOD.',
    { kind: 'deposit', amountFils: 100000, merchantRaw: 'JO00TEST2020000020000000000002' },
  ],

  [
    'purchase, Arabic',
    'JO\nتم قيد حركة شراء من حسابكم 900*1234 من NALU COFFEE بمبلغ JOD 4.000 بتاريخ 01/12/2026 21:24. الرصيد 960.000 دينار اردني.',
    { kind: 'purchase', amountFils: 4000, merchantRaw: 'NALU COFFEE' },
  ],
  [
    'purchase, merchant with a dash',
    'JO\nتم قيد حركة شراء من حسابكم 900*1234 من AL SEERAN RESTAURANT - JA بمبلغ JOD 4.100 بتاريخ 01/12/2026 00:16. الرصيد 961.000 دينار اردني.',
    { kind: 'purchase', amountFils: 4100, merchantRaw: 'AL SEERAN RESTAURANT - JA' },
  ],
  [
    'CliQ payment to an account (لحساب ... من)',
    'JO\nتم قيد دفعة كليك 60.000JOD لحساب SARA AHMAD ALI من 900*1234 الرصيد 900.000JOD',
    { kind: 'transfer', amountFils: 60000, merchantRaw: 'SARA AHMAD ALI' },
  ],
  [
    'CliQ payment, from-account first (من حساب ... إلى)',
    'JO\nتم قيد دفعة كليك بمبلغ 2.450JOD من حساب 900*1234 إلى KAREEM ZAID ADEL NOUR الرصيد 969.000JOD',
    { kind: 'transfer', amountFils: 2450, merchantRaw: 'KAREEM ZAID ADEL NOUR' },
  ],
  [
    'CliQ payment, shop account name',
    'JO\nتم قيد دفعة كليك 40.000JOD لحساب Tamer Nabil shop من 900*1234 الرصيد 940.000JOD',
    { kind: 'transfer', amountFils: 40000, merchantRaw: 'Tamer Nabil shop' },
  ],
  [
    'cash withdrawal, Arabic',
    'JO\nتم قيد حركة سحب بمبلغ JOD 85.000 من حسابكم 900*1234 لدى Sport City Br بتاريخ 08/12/2026 الساعة 09:19. الرصيد المتوفر 862.070. REF 003081847862',
    { kind: 'atm', amountFils: 85000, merchantRaw: 'ATM Sport City Br' },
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
    '\u200fتم قيد حركة شراء من حسابكم ٥٠٠*٠١٤٧ من \u200eMECCA W MADI\u200f بمبلغ JOD ١٫٠٠٠ بتاريخ ٠٧/١٢/٢٠٢٦',
    { kind: 'purchase', amountFils: 1000, merchantRaw: 'MECCA W MADI' },
  ],
  [
    'Arabic name order scrambled: falls back to the Latin name',
    'JO تم قيد حركة شراء FIKR AI HUB AND STUDY HOU بمبلغ JOD 3.750 بتاريخ 06/12/2026 11:20 الرصيد 954.000 دينار اردني.',
    { kind: 'purchase', amountFils: 3750, merchantRaw: 'FIKR AI HUB AND STUDY HOU' },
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
      "Verification code (رمز التحقق) 66642 يستخدم هذا الرمز السري لمرة واحدة فقط، يرجى عدم الإفصاح عنه لأي جهة This code is only valid for one time, please don't share it with anyone",
    ],
    [
      'card activation',
      'Your Zain Cash card 528508******1111 linked to wallet 0790000000 has been activated.',
    ],
    [
      'zero fee notice',
      'Enjoy the new virtual card! Issuance fees of JOD00.000 have been deducted. The remaining balance is JOD16.231. Reference: (3923753336052).',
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
