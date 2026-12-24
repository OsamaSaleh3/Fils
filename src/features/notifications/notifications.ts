import {
  AndroidImportance,
  cancelScheduledNotificationAsync,
  getAllScheduledNotificationsAsync,
  getPermissionsAsync,
  requestPermissionsAsync,
  SchedulableTriggerInputTypes,
  scheduleNotificationAsync,
  setNotificationChannelAsync,
  setNotificationHandler,
} from 'expo-notifications';

import { formatFils, type Fils } from '@/domain/money';

const CHANNEL = 'reminders';
const REMINDER_HOUR = 9;

let configured = false;

export async function configureNotifications(): Promise<void> {
  if (configured) return;
  configured = true;
  setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: false,
      shouldSetBadge: false,
    }),
  });
  await setNotificationChannelAsync(CHANNEL, {
    name: 'تذكيرات وتنبيهات',
    importance: AndroidImportance.DEFAULT,
  });
}

export async function ensureNotificationPermission(): Promise<boolean> {
  const current = await getPermissionsAsync();
  if (current.granted) return true;
  if (!current.canAskAgain) return false;
  return (await requestPermissionsAsync()).granted;
}

export interface Reminder {
  id: number;
  name: string;
  amountFils: Fils;
  dueAt: number;
}

export async function scheduleReminders(
  reminders: readonly Reminder[],
  now = Date.now(),
): Promise<void> {
  const scheduled = await getAllScheduledNotificationsAsync();
  await Promise.all(
    scheduled
      .filter((n) => n.content.data?.type === 'recurring')
      .map((n) => cancelScheduledNotificationAsync(n.identifier)),
  );
  for (const r of reminders) {
    const at = new Date(r.dueAt);
    at.setHours(REMINDER_HOUR, 0, 0, 0);
    if (at.getTime() <= now) continue;
    await scheduleNotificationAsync({
      content: {
        title: `${r.name} مستحق اليوم`,
        body: `${formatFils(r.amountFils)} د.أ · افتح Fils لتسجّل الدفعة`,
        data: { type: 'recurring', recurringId: r.id },
      },
      trigger: { type: SchedulableTriggerInputTypes.DATE, date: at, channelId: CHANNEL },
    });
  }
}

export async function cancelReminders(): Promise<void> {
  await scheduleReminders([]);
}

export async function showNow(title: string, body: string): Promise<void> {
  await scheduleNotificationAsync({ content: { title, body }, trigger: { channelId: CHANNEL } });
}
