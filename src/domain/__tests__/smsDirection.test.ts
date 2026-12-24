import { describe, expect, it } from '@jest/globals';

import { parseSms } from '../sms/parser';

const incoming = [
  'تم قيد حوالة كليك واردة بمبلغ 50.000JOD من OMAR SAMI الى حسابكم 900*1234 الرصيد 1000.000JOD',
  'تم قيد دفعة كليك واردة 25.000JOD من حساب SARA ALI الى حسابكم 900*1234 الرصيد 950.000JOD',
  'تم استلام دفعة كليك 25.000JOD من SARA ALI الرصيد 950.000JOD',
  'تم إيداع مبلغ 100.000 دينار في حسابكم 900*1234 الرصيد 1100.000 دينار',
  'تم قيد حركة ايداع بمبلغ JOD 100.000 الى حسابكم 900*1234 بتاريخ 01/12/2026. الرصيد 1100.000 دينار اردني.',
  'تم قيد حوالة واردة بمبلغ JOD 300.000 لحسابكم 900*1234 من AHMAD ALI. الرصيد 1300.000',
  'تم تحويل مبلغ 40.000 دينار الى حسابكم من MOHAMMAD K',
  'تم قيد راتب بمبلغ JOD 900.000 لحسابكم 900*1234',
  'Successfully received 2.000 JOD from JO00TEST1010000010162620520101 Current balance JOD75.000 JOD.',
  'You have received JOD 15.000 from 0790000003. Current balance JOD 40.000',
  'Successful transfer of JOD10.000 from SAMIJO Current balance JOD65.000.',
  'Your account 1234 was credited with JOD 250.000 on 01/12/2026. Balance JOD 640.000',
  'Credit transaction of JOD 20.000 to your account. Available balance JOD 300.000',
  'Incoming CliQ transfer JOD 12.000 from LINA H',
  'CliQ: You received JOD 12.000 from LINA H',
  'Cash deposit of JOD 200.000 at ARAB BANK ABDALI',
  'Salary of JOD 900.000 has been credited to your account',
  'تم إضافة 10.000 دينار إلى محفظتك من OMAR',
  'تم شحن محفظتك بمبلغ 20.000 دينار',
  'Your wallet has been topped up with JOD 20.000',
  'تم قيد دفعة كليك 60.000JOD لحساب 900*1234 من RANA SAMI HASAN الرصيد 1500.000JOD',
  'تم قيد دفعة كليك 60.000JOD لحساب رقم 900*1234 من OMAR SAMI',
  'تم قيد دفعة كليك بمبلغ 20.000JOD الى حساب 900*1234 من LINA H الرصيد 100.000JOD',
  'CliQ payment of JOD 15.000 to account ***1234 from LINA H',
];
const outgoing = [
  'تم قيد دفعة كليك 60.000JOD لحساب SARA AHMAD ALI من 900*1234 الرصيد 900.000JOD',
  'تم قيد حركة شراء من حسابكم 900*1234 من NALU COFFEE بمبلغ JOD 4.000 بتاريخ 01/12/2026 21:24. الرصيد 960.000 دينار اردني.',
  'Successful transfer of JOD60.000 to 00962790000004 Current balance JOD73.000.',
  'تم تحويل مبلغ 15.000 دينار من حسابكم الى MOHAMMAD K',
  'Your account was debited with JOD 30.000 for transfer to OMAR. Balance JOD 100.000',
  'تم قيد حوالة صادرة بمبلغ JOD 50.000 من حسابكم الى AHMAD',
  'Successful payment to Umniah with amount: JOD 20.880. Current balance: JOD 59.000.',
  'تم سحب مبلغ 60.000 دينار من صراف ATM ARAB BANK',
  'Outgoing CliQ transfer JOD 12.000 to LINA H',
  'تم قيد دفعة كليك بمبلغ 296.000JOD من حساب 900*1234 إلى Hala Fadi Omar الرصيد 1204.000JOD',
  'تم قيد دفعة كليك 10.000JOD من 900*1234 لحساب OMAR SAMI',
  'CliQ payment of JOD 15.000 from account ***1234 to LINA H',
];

describe('direction: the party is the other person', () => {
  it.each([
    [
      'تم قيد دفعة كليك 60.000JOD لحساب 900*1234 من RANA SAMI HASAN الرصيد 1500.000JOD',
      'deposit',
      60000,
      'RANA SAMI HASAN',
    ],
    [
      'تم قيد دفعة كليك بمبلغ 296.000JOD من حساب 900*1234 إلى Hala Fadi Omar الرصيد 1204.000JOD',
      'transfer',
      296000,
      'Hala Fadi Omar',
    ],
  ])('%s', (body, kind, amountFils, merchantRaw) => {
    expect(parseSms(body)).toMatchObject({ kind, amountFils, merchantRaw });
  });
});

const INCOME_KINDS = ['deposit', 'salary'];

describe('direction: incoming money is income', () => {
  it.each(incoming)('%s', (body) => expect(INCOME_KINDS).toContain(parseSms(body).kind));
});

describe('direction: outgoing money is spending', () => {
  it.each(outgoing)('%s', (body) => {
    const { kind } = parseSms(body);
    expect(INCOME_KINDS).not.toContain(kind);
    expect(kind).not.toBe('info');
  });
});
