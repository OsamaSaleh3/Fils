import { useEffect, useMemo } from 'react';
import { AppState } from 'react-native';

import { updateWidget } from '@modules/fils-widget';
import { onSmsQueued } from '@modules/sms-receiver';
import { alertDecision, alertFlags } from '@/domain/budget';
import { runDueBackup } from '@/features/backup/backup';
import { useBudgets } from '@/features/budgets/queries';
import {
  cancelReminders,
  configureNotifications,
  scheduleReminders,
  showNow,
} from '@/features/notifications/notifications';
import { useRecurring } from '@/features/recurring/queries';
import { getSetting, setSetting, useSetting } from '@/features/settings/settings';
import { isSmsAutoReadOn, syncReceivedSms, syncSmsCaptureSwitch } from '@/features/sms/autoImport';
import { fixMisreadIncome, reparsePending } from '@/features/sms/repository';
import { useToday } from '@/ui/hooks/useToday';
import { toast } from '@/ui/toast';

import { registerBackgroundWork } from './task';

function catchUp() {
  try {
    if (isSmsAutoReadOn()) {
      const queued = syncReceivedSms();
      if (queued) toast(queued === 1 ? 'وصلت رسالة بنك جديدة' : `وصلت ${queued} رسائل بنك جديدة`);
    }
    if (runDueBackup()) toast('انعملت نسخة احتياطية للشهر اللي خلص');
  } catch (e) {
    console.error('Catch-up failed', e);
  }
}

export function AppServices() {
  useEffect(() => {
    syncSmsCaptureSwitch();
    try {
      reparsePending();
      const fixed = fixMisreadIncome();
      if (fixed)
        toast(
          fixed === 1
            ? 'صحّحنا حركة كانت مسجّلة مصروف وهي دخل'
            : `صحّحنا ${fixed} حركات كانت مسجّلة مصروف وهي دخل`,
        );
    } catch (e) {
      console.error('Re-reading SMS failed', e);
    }
    configureNotifications().catch(console.error);
    registerBackgroundWork().catch(console.error);
    catchUp();
    const appState = AppState.addEventListener('change', (s) => s === 'active' && catchUp());
    const sms = onSmsQueued(catchUp);
    return () => {
      appState.remove();
      sms?.remove();
    };
  }, []);

  return (
    <>
      <ReminderScheduler />
      <BudgetAlertNotifier />
      <WidgetUpdater />
    </>
  );
}

function ReminderScheduler() {
  const today = useToday();
  const items = useRecurring(today);
  const enabled = useSetting('notifyRecurring') !== '0';
  const key = useMemo(
    () => items.map((r) => `${r.id}:${r.dueAt}:${r.amountFils}:${r.name}`).join('|'),
    [items],
  );

  useEffect(() => {
    const work = enabled
      ? scheduleReminders(
          items.map((r) => ({ id: r.id, name: r.name, amountFils: r.amountFils, dueAt: r.dueAt })),
        )
      : cancelReminders();
    work.catch(console.error);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, enabled]);
  return null;
}

function WidgetUpdater() {
  const { spent, budget, cycle, ready } = useBudgets();
  useEffect(() => {
    if (ready) updateWidget(spent, budget, cycle.end);
  }, [spent, budget, cycle.end, ready]);
  return null;
}

function BudgetAlertNotifier() {
  const { alert, cycle, lines, ready } = useBudgets();
  const enabled = useSetting('notifyBudget') !== '0';
  const flags = alertFlags(lines).join(',');

  useEffect(() => {
    if (!ready || !enabled) return;
    const { notify, store } = alertDecision(
      getSetting('lastBudgetAlert'),
      cycle.start,
      flags ? flags.split(',') : [],
    );
    if (store !== getSetting('lastBudgetAlert')) setSetting('lastBudgetAlert', store);
    if (notify && alert) showNow('تنبيه الميزانية', alert).catch(console.error);
  }, [alert, enabled, cycle.start, flags, ready]);
  return null;
}
