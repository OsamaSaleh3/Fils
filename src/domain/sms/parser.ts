import { dinarsToFils, parseAmount, type Fils } from '../money';

export type SmsKind = 'purchase' | 'refund' | 'atm' | 'transfer' | 'salary' | 'deposit' | 'info';

export interface ParsedSms {
  kind: SmsKind;
  amountFils: Fils | null;
  merchantRaw: string | null;
  foreignAmount?: string;
}

const ARABIC_DIGITS = /[٠-٩۰-۹]/g;

export function normalizeSms(body: string): string {
  return body
    .replace(ARABIC_DIGITS, (d) => String(((d.charCodeAt(0) - 0x0660) % 0x90) % 10))
    .replace(/٫/g, '.')
    .replace(/٬/g, ',')
    .replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069\u061c\ufeff]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

const NUM = String.raw`(\d{1,3}(?:,\d{3})+(?:\.\d+)?|\d+(?:\.\d+)?)`;
const JOD = String.raw`(?:JOD|JD)(?![A-Za-z])|د\.أ|د\.ا|دينار(?:\s+[اأ]ردني)?|دنانير`;
const FOREIGN = String.raw`(?:USD|EUR|GBP|SAR|AED|KWD|QAR|BHD|OMR|EGP|TRY|ILS)(?![A-Za-z])|\$|€|£|دولار|يورو|ريال|درهم|جنيه|ليرة`;
const CUR = `(?:${JOD}|${FOREIGN})`;
const MONEY_RE = new RegExp(
  String.raw`(${JOD}|${FOREIGN})\s*${NUM}|${NUM}\s*(${JOD}|${FOREIGN})`,
  'gi',
);
const JOD_RE = new RegExp(`^(?:${JOD})`, 'i');
const AMOUNT_WORD_RE = new RegExp(
  String.raw`(?:بمبلغ|مبلغ|بقيمة|قيمتها|قيمة|amount|amt|of|for)\s*:?\s*${NUM}(?![\d/:-])`,
  'i',
);
const BALANCE_BEFORE =
  /(?:balance|\bbal\b\.?|الرصيد|رصيد|المتوفر|المتاح|remaining|available|\bavl\b|limit|الحد|السقف|outstanding)[^\d]{0,24}$/i;

interface MoneyHit {
  fils: Fils;
  jod: boolean;
  written: string;
  isBalance: boolean;
}

function toFils(raw: string): Fils | null {
  const exact = parseAmount(raw);
  if (exact !== null) return exact;
  const loose = parseFloat(raw.replace(/,/g, ''));
  return Number.isFinite(loose) && loose >= 0 ? dinarsToFils(loose) : null;
}

function findAmounts(text: string): MoneyHit[] {
  const hits: MoneyHit[] = [];
  let lastEnd = -1;
  for (const m of text.matchAll(MONEY_RE)) {
    const index = m.index ?? 0;
    if (index < lastEnd) continue;
    lastEnd = index + m[0].length;
    const fils = toFils(m[2] ?? m[3] ?? '');
    if (fils === null) continue;
    hits.push({
      fils,
      jod: JOD_RE.test(m[1] ?? m[4] ?? ''),
      written: m[0].trim(),
      isBalance: BALANCE_BEFORE.test(text.slice(Math.max(0, index - 40), index)),
    });
  }
  return hits;
}

function transactionAmount(text: string): { fils: Fils | null; foreign?: string } {
  const hits = findAmounts(text).filter((h) => !h.isBalance);
  const jod = hits.find((h) => h.jod);
  if (jod) return { fils: jod.fils };
  const foreign = hits[0];
  if (foreign) return { fils: null, foreign: foreign.written };
  const word = AMOUNT_WORD_RE.exec(text);
  return { fils: word?.[1] ? toFils(word[1]) : null };
}

const has = (re: RegExp, text: string) => re.test(text);
const firstAt = (re: RegExp, text: string) => re.exec(text)?.index ?? Infinity;

const SECRET =
  /\botp\b|one[- ]time|verification|activation code|رمز التحقق|رمز التفعيل|الرمز السري|كلمة (?:السر|المرور)|password|do not share|don'?t share|لا تشارك|عدم الإفصاح|عدم مشاركة/i;
const DECLINED =
  /declined|rejected|unsuccessful|failed|not (?:been )?(?:completed|successful|processed)|insufficient|مرفوض|تم رفض|لم تتم|لم يتم|غير ناجح|فشل|غير كاف/i;
const NOTICE =
  /offer|promo|\bwin\b|discount|cashback|enjoy|welcome|congratulations|activated|has been linked|reminder|\bdue\b|will be|عرض|اربح|مبروك|مرحبا|تفعيل|تم ربط|تذكير|مستحق|سيتم|\d\s*%/i;
const DONE = /success|has been|have been|\bwas\b|approved|completed|تم |بنجاح/i;
const REFUND =
  /refund|revers|cancel+ed|chargeback|استرجاع|استرداد|عكس|إلغاء|الغاء|مرتجع|ارجاع|إرجاع/i;
const SALARY = /salary|payroll|راتب|رواتب/i;

const MY_ACCOUNT = String.raw`(?:رقم\s*|no\.?\s*)?(?:\d*\*+\d+|[xX]{3,}\d+)`;
const TO_MY_ACCOUNT = String.raw`(?:لحساب|(?:إلى|الى)\s?(?:حساب)?|(?:to|into)\s+(?:a\/c|acc(?:oun)?t)\.?)\s*${MY_ACCOUNT}`;
const FROM_MY_ACCOUNT = String.raw`(?:من\s?(?:حساب)?|from\s+(?:a\/c|acc(?:oun)?t)?\.?)\s*${MY_ACCOUNT}`;

const CLEARLY_IN = new RegExp(
  String.raw`واردة|وارد\b|\bincoming\b|receiv|credit(?:ed)?(?!\s*card)|إيداع|ايداع|deposit|استلام|استلمت|top(?:ped)?[- ]?up|شحن|إضافة|اضافة|أضيف|اضيف|دائن|(?:إلى|الى|ل)\s?(?:حسابكم|حسابك|محفظتك|محفظتكم|بطاقتك)|(?:to|into) your (?:account|wallet|card)|` +
    TO_MY_ACCOUNT,
  'i',
);
const CLEARLY_OUT = new RegExp(
  String.raw`صادرة|صادر\b|\boutgoing\b|debit(?:ed)?(?!\s*card)|deducted|خصم|شراء|purchase|سحب|withdraw|\bpaid\b|payment to|\bsent\b|card transaction|\bpos\b|من\s?(?:حسابكم|حسابك|محفظتك|بطاقتك|بطاقتكم)|from your (?:account|wallet|card)|` +
    FROM_MY_ACCOUNT,
  'i',
);
const LEANS_OUT =
  /payment|\bpay\b|spent|charged|\bused\b|fees?\b|مشتريات|دفع(?!ة)|تسديد|سداد|رسوم|اقتطاع|فاتورة|مدين/i;
const LEANS_IN = /transfer(?:red)? from(?!\s+(?:your|ur)\b)|حوالة من|تحويل من(?!\s+حساب)/i;

const ATM = /\batm\b|withdraw|cash ?out|سحب|صراف/i;
const TRANSFER = /transfer|cliq|كليك|تحويل|حوالة|دفعة|send money|wallet to wallet|p2p/i;
const SENDS_TO =
  /\bto\b(?!\s+(?:your|ur)\b)|لحساب(?!كم|ك\b)|(?:إلى|الى)\s(?!حسابكم|حسابك|محفظتك)|لصالح/i;
const COMES_FROM = /\bfrom\b(?!\s+(?:your|ur)\b)|من\s(?!حسابكم|حسابك|محفظتك|بطاقتك)/i;
const BILL_OR_SHOP = /payment to|purchase|bill|شراء|فاتورة|تسديد|سداد/i;

type Direction = 'in' | 'out' | null;

export function direction(text: string): Direction {
  const inAt = firstAt(CLEARLY_IN, text);
  const outAt = firstAt(CLEARLY_OUT, text);
  if (inAt !== outAt) return inAt < outAt ? 'in' : 'out';

  if (has(TRANSFER, text)) {
    if (has(SENDS_TO, text)) return 'out';
    if (has(COMES_FROM, text)) return 'in';
  }
  const leanIn = firstAt(LEANS_IN, text);
  const leanOut = firstAt(LEANS_OUT, text);
  if (leanIn !== leanOut) return leanIn < leanOut ? 'in' : 'out';
  return null;
}

function classify(text: string, amount: Fils | null, foreign: boolean): SmsKind {
  if (has(SECRET, text) || has(DECLINED, text)) return 'info';
  if (amount === 0) return 'info';
  const dir = direction(text);
  const moves = dir !== null || has(TRANSFER, text) || has(REFUND, text) || has(SALARY, text);
  if (has(NOTICE, text) && !(moves && has(DONE, text))) return 'info';
  if (!moves) return amount === null && !foreign ? 'info' : 'purchase';
  if (has(REFUND, text)) return 'refund';
  if (has(SALARY, text) && dir !== 'out') return 'salary';
  if (dir === 'in') return 'deposit';
  if (has(ATM, text)) return 'atm';
  if (has(TRANSFER, text) && !has(BILL_OR_SHOP, text)) return 'transfer';
  return 'purchase';
}

const STOP_WORDS = [
  'on',
  'at',
  'with',
  'for',
  'was',
  'is',
  'has',
  'have',
  'current',
  'avl',
  'available',
  'balance',
  'ref',
  'reference',
  'card',
  'via',
  'using',
  'successful',
  'approved',
  'from your',
  'to your',
  'to card',
  'credited',
  'debited',
  'بتاريخ',
  'تاريخ',
  'الساعة',
  'الرصيد',
  'رصيد',
  'بمبلغ',
  'بقيمة',
  'من حساب',
  'من بطاقت',
  'رقم',
  'المرجع',
  'عبر',
  'بنجاح',
  'بواسطة',
  'إلى',
  'الى',
  'لحساب',
  'في حساب',
  'وإرجاعها',
  'وارجاعها',
];
const MONTHS = 'jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec';
const STOP = String.raw`(?=\s+(?:${STOP_WORDS.join('|')})(?=[\s.,:،]|$)|\s*[,،(;|]|\.\s|\.$|\s+\d{1,4}[/-]\d{1,2}(?!\d)|\s+\d{1,2}[-\s](?:${MONTHS})|\s+\d{1,2}:\d{2}|\s+${NUM}\s*${CUR}|\s+${CUR}\s*\d|$)`;
const STOP_AR_PERSON = STOP.replace('(?=\\s+(?:', '(?=\\s+(?:من|');

const anchor = (prefix: string, stop = STOP) => new RegExp(`${prefix}\\s+(.+?)${stop}`, 'i');

const NOT_MINE = String.raw`(?!\s+(?:your|ur|acc|account|card|wallet)\b)`;
const AR_FROM = String.raw`من(?!\s+(?:حساب|بطاقت|خلال|قبل))`;
const LABEL = anchor(
  String.raw`(?:merchant(?: name)?|التاجر|اسم التاجر|location|beneficiary|المستفيد|sender|المرسل|description|الوصف|payee)\s*:`,
);

const PATTERNS: Record<Exclude<SmsKind, 'info'>, RegExp[]> = {
  purchase: [
    LABEL,
    anchor(String.raw`(?:\b(?:to|at)|@)(?!\s+\d{1,2}:)${NOT_MINE}`),
    anchor('(?:لدى|عند|في محل|لصالح|لدي)'),
    anchor(AR_FROM),
    anchor(String.raw`\bfrom${NOT_MINE}`),
  ],
  refund: [
    LABEL,
    anchor(String.raw`\b(?:from|at|by)(?!\s+\d{1,2}:)${NOT_MINE}`),
    anchor(`(?:لدى|عند|${AR_FROM})`),
  ],
  atm: [
    LABEL,
    anchor('(?:لدى|صراف|عند)'),
    anchor(String.raw`\bat(?!\s+\d{1,2}:)${NOT_MINE}`),
    anchor(String.raw`\batm`),
  ],
  transfer: [
    LABEL,
    anchor('(?:لحساب|إلى|الى|لصالح)', STOP_AR_PERSON),
    anchor(String.raw`\bto${NOT_MINE}`),
  ],
  salary: [LABEL, anchor(String.raw`\bfrom${NOT_MINE}`), anchor(AR_FROM)],
  deposit: [LABEL, anchor(String.raw`\bfrom${NOT_MINE}`), anchor(AR_FROM)],
};

const MASK = /\d+\*+\d+|\*{2,}\d*|[xX]{3,}\d+/g;

function cleanParty(value: string): string | null {
  let s = value
    .replace(MASK, ' ')
    .replace(new RegExp(CUR, 'gi'), ' ')
    .replace(/\s+/g, ' ')
    .replace(/^[\s:,.\-–]+|[\s:,.\-–،]+$/g, '')
    .trim();
  const compact = s.replace(/\s+/g, '');
  if (/^JO\d{2}[A-Z]{4}\d{10,}$/i.test(compact)) return compact.toUpperCase();
  if (/^\+?\d[\d\s]{6,}$/.test(s)) s = s.replace(/\s+/g, '');
  const meaningful = /[A-Za-z\u0600-\u06ff]/.test(s) || /^\+?\d{7,}$/.test(s);
  return meaningful && s.length >= 2 ? s : null;
}

const NOISE_TOKENS =
  /^(?:jo|jod|jd|usd|ref|ast|am|pm|on|at|to|by|from|current|balance|card|pos|atm|otp)$/i;

function longestLatinName(text: string, capsOnly: boolean): string | null {
  const stripped = text
    .replace(MONEY_RE, ' ')
    .replace(MASK, ' ')
    .replace(/\b(?:REF|Ref|Reference)\s*:?\s*\d+/g, ' ')
    .replace(/\d{1,4}[/-]\d{1,2}[/-]\d{1,4}/g, ' ')
    .replace(/\d{1,2}:\d{2}(?::\d{2})?/g, ' ');
  const runs = capsOnly
    ? (stripped.match(/[A-Z][A-Z0-9'&.\-/]*(?: [A-Z0-9][A-Z0-9'&.\-/]*)*/g) ?? [])
    : (stripped.match(/[A-Za-z][A-Za-z0-9'&.\-/ ]*[A-Za-z0-9]/g) ?? []);
  let best: string | null = null;
  for (const run of runs) {
    const words = run.split(' ').filter((w) => w && !NOISE_TOKENS.test(w));
    const candidate = words.join(' ').replace(/[.\-/]+$/, '');
    if (candidate.replace(/[^A-Za-z]/g, '').length < 3) continue;
    if (!best || candidate.length > best.length) best = candidate;
  }
  return best;
}

function findParty(kind: Exclude<SmsKind, 'info'>, text: string): string | null {
  for (const re of PATTERNS[kind]) {
    const m = re.exec(text);
    const party = m?.[1] ? cleanParty(m[1]) : null;
    if (party) return party;
  }
  return longestLatinName(text, !/[\u0600-\u06ff]/.test(text));
}

export function parseSms(body: string): ParsedSms {
  const text = normalizeSms(body);
  const { fils: amountFils, foreign } = transactionAmount(text);
  const kind = classify(text, amountFils, foreign !== undefined);
  if (kind === 'info') return { kind, amountFils, merchantRaw: null };

  let merchantRaw = findParty(kind, text);
  if (kind === 'atm' && merchantRaw && !/^atm\b/i.test(merchantRaw))
    merchantRaw = `ATM ${merchantRaw}`;
  return foreign
    ? { kind, amountFils, merchantRaw, foreignAmount: foreign }
    : { kind, amountFils, merchantRaw };
}

export function isTransaction(parsed: ParsedSms): boolean {
  return parsed.kind !== 'info';
}

export function smsFingerprint(sender: string | null, receivedAt: number, body: string): string {
  const input = `${sender ?? ''}|${receivedAt}|${body}`;
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < input.length; i++) {
    const c = input.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 2654435761);
    h2 = Math.imul(h2 ^ c, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (h2 >>> 0).toString(16).padStart(8, '0') + (h1 >>> 0).toString(16).padStart(8, '0');
}
