import type { Category, MerchantRule, SmsMessage } from '@/db/schema';
import type { IconName } from '@/domain/categories';
import { findRefundTarget, type ExpenseLike } from '@/domain/sms/matching';
import { resolveMerchant } from '@/domain/sms/merchants';
import { parseSms, type SmsKind } from '@/domain/sms/parser';

export type Tone = 'neutral' | 'income' | 'info' | 'warn' | 'danger';

export type ReviewAction =
  | { type: 'import'; name: string; categoryId: string }
  | { type: 'ignore'; toast: string }
  | { type: 'defineMerchant' }
  | { type: 'refund'; expenseId: number; name: string }
  | { type: 'income'; kind: 'salary' | 'transfer' | 'refund'; name: string }
  | { type: 'cash'; name: string };

export interface ReviewItem {
  sms: SmsMessage;
  tag: { label: string; tone: Tone };
  title: string;
  subtitle: string;
  subtitleTone: 'muted' | 'warn' | 'danger';
  icon: IconName | 'question';
  iconTone: Tone;
  primary: { label: string; action: ReviewAction; style: 'soft' | 'dark' | 'brand' };
  secondary: { label: string; action: ReviewAction };
  ready: { name: string; categoryId: string } | null;
  editable: boolean;
}

const TAGS: Record<Exclude<SmsKind, 'info'>, { label: string; tone: Tone }> = {
  purchase: { label: 'شراء', tone: 'neutral' },
  salary: { label: 'راتب', tone: 'income' },
  deposit: { label: 'إيداع', tone: 'income' },
  refund: { label: 'استرجاع', tone: 'info' },
  atm: { label: 'سحب نقدي', tone: 'warn' },
  transfer: { label: 'تحويل', tone: 'warn' },
};

const IGNORE: ReviewItem['secondary'] = {
  label: 'تجاهل',
  action: { type: 'ignore', toast: 'تم تجاهل الرسالة' },
};

type ReviewKind = Exclude<SmsKind, 'info'>;

function reviewKind(stored: string): ReviewKind {
  if (stored === 'cliq') return 'transfer';
  return stored in TAGS ? (stored as ReviewKind) : 'purchase';
}

function foreignNote(body: string): string | null {
  const foreign = parseSms(body).foreignAmount;
  return foreign ? `المبلغ بعملة أجنبية (${foreign})، سجّله يدوي بالدينار` : null;
}

export function buildReviewItems(
  pending: readonly SmsMessage[],
  rules: readonly MerchantRule[],
  expenses: readonly (ExpenseLike & { name: string })[],
  categoriesById: ReadonlyMap<string, Category>,
  dayLabel: (ms: number) => string,
): ReviewItem[] {
  const label = (id: string) => categoriesById.get(id)?.label ?? 'أخرى';
  const iconOf = (id: string) => (categoriesById.get(id)?.icon ?? 'more') as IconName;

  return pending.map((sms): ReviewItem => {
    const kind = reviewKind(sms.kind);
    const raw = sms.merchantRaw;

    if (sms.amountFils === null) {
      return {
        sms,
        tag: TAGS[kind],
        title: raw ?? 'رسالة بنك',
        subtitle: foreignNote(sms.body) ?? 'ما قدرنا نقرأ المبلغ من الرسالة',
        subtitleTone: 'warn',
        icon: 'question',
        iconTone: 'warn',
        primary: { label: 'تجاهل', action: IGNORE.action, style: 'dark' },
        secondary: { label: '', action: IGNORE.action },
        ready: null,
        editable: false,
      };
    }

    if (kind === 'purchase') {
      const r = resolveMerchant(raw, rules);
      if (r.how === 'none') {
        return {
          sms,
          tag: TAGS.purchase,
          title: raw ?? 'ما قدرنا نقرأ التاجر',
          subtitle: 'تاجر جديد، حدّد اسمه وفئته',
          subtitleTone: 'warn',
          icon: 'question',
          iconTone: 'warn',
          primary: { label: 'حدّد التاجر', action: { type: 'defineMerchant' }, style: 'dark' },
          secondary: IGNORE,
          ready: null,
          editable: true,
        };
      }
      return {
        sms,
        tag: TAGS.purchase,
        title: r.name,
        subtitle: `${label(r.categoryId)} · ${r.how === 'rule' ? 'حسب قاعدتك' : 'تخمين، اكبس لتعدّل'}`,
        subtitleTone: 'muted',
        icon: iconOf(r.categoryId),
        iconTone: 'neutral',
        primary: {
          label: 'استيراد',
          action: { type: 'import', name: r.name, categoryId: r.categoryId },
          style: 'soft',
        },
        secondary: IGNORE,
        ready: { name: r.name, categoryId: r.categoryId },
        editable: true,
      };
    }

    if (kind === 'refund') {
      const target = findRefundTarget(sms, expenses);
      return {
        sms,
        tag: TAGS.refund,
        title: target ? target.name : (raw ?? 'استرجاع'),
        subtitle: target
          ? `استرجاع لمصروف ${dayLabel(target.occurredAt)}`
          : 'ما لقينا المصروف الأصلي',
        subtitleTone: 'muted',
        icon: 'income',
        iconTone: 'info',
        primary: target
          ? {
              label: 'شيل المصروف',
              action: { type: 'refund', expenseId: target.id, name: target.name },
              style: 'dark',
            }
          : {
              label: 'سجّل كدخل',
              action: { type: 'income', kind: 'refund', name: `استرجاع ${raw ?? ''}`.trim() },
              style: 'dark',
            },
        secondary: IGNORE,
        ready: null,
        editable: false,
      };
    }

    if (kind === 'salary' || kind === 'deposit') {
      const salary = kind === 'salary';
      return {
        sms,
        tag: TAGS[kind],
        title: salary ? 'راتب' : raw ? `من ${raw}` : 'إيداع',
        subtitle: salary ? `من ${raw ?? 'جهة العمل'}` : 'دخل · تحويل وارد',
        subtitleTone: 'muted',
        icon: 'income',
        iconTone: 'income',
        primary: {
          label: salary ? 'سجّل الراتب' : 'سجّل كدخل',
          action: salary
            ? { type: 'income', kind: 'salary', name: 'راتب' }
            : { type: 'income', kind: 'transfer', name: raw ? `تحويل من ${raw}` : 'تحويل وارد' },
          style: 'brand',
        },
        secondary: IGNORE,
        ready: null,
        editable: false,
      };
    }

    const atm = kind === 'atm';
    const name = atm ? 'سحب نقدي' : `تحويل إلى ${raw ?? ''}`.trim();
    return {
      sms,
      tag: TAGS[kind],
      title: name,
      subtitle: atm ? (raw ?? 'صراف') : 'ما فيه اسم محل، وزّعه على فئة',
      subtitleTone: 'muted',
      icon: 'cash',
      iconTone: 'warn',
      primary: { label: 'سجّل ووزّع', action: { type: 'cash', name }, style: 'dark' },
      secondary: IGNORE,
      ready: null,
      editable: false,
    };
  });
}
