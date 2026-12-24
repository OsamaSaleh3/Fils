import * as BackgroundTask from 'expo-background-task';
import * as TaskManager from 'expo-task-manager';

import { prepareDatabase } from '@/db/prepare';
import { runDueBackup } from '@/features/backup/backup';
import { configureNotifications, showNow } from '@/features/notifications/notifications';
import { isSmsAutoReadOn, syncReceivedSms } from '@/features/sms/autoImport';

const TASK = 'fils-daily';

TaskManager.defineTask(TASK, async () => {
  try {
    await prepareDatabase();
    if (isSmsAutoReadOn()) syncReceivedSms();
    if (runDueBackup()) {
      await configureNotifications();
      await showNow(
        'انعملت النسخة الاحتياطية',
        'انحفظت نسخة من بيانات الشهر اللي خلص بالمجلد اللي اخترته',
      );
    }
    return BackgroundTask.BackgroundTaskResult.Success;
  } catch (e) {
    console.error('Background task failed', e);
    return BackgroundTask.BackgroundTaskResult.Failed;
  }
});

export async function registerBackgroundWork(): Promise<void> {
  const status = await BackgroundTask.getStatusAsync();
  if (status !== BackgroundTask.BackgroundTaskStatus.Available) return;
  if (await TaskManager.isTaskRegisteredAsync(TASK)) return;
  await BackgroundTask.registerTaskAsync(TASK, { minimumInterval: 12 * 60 });
}
