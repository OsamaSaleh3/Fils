import { PermissionsAndroid } from 'react-native';

import {
  drainPendingSms,
  hasSmsPermission,
  isAvailable,
  readInbox,
  setSmsCapture,
} from '@modules/sms-receiver';
import { getSetting, setSetting } from '@/features/settings/settings';

import { queueSms } from './repository';

const DAY_MS = 24 * 60 * 60 * 1000;
export const INBOX_DAYS = 30;

export const smsReadingAvailable = isAvailable;

export function isSmsAutoReadOn(): boolean {
  return getSetting('smsAutoRead') === '1' && hasSmsPermission();
}

export function syncReceivedSms(): number {
  let queued = 0;
  for (const sms of drainPendingSms()) {
    if (queueSms({ sender: sms.sender, receivedAt: sms.receivedAt, body: sms.body })) queued++;
  }
  return queued;
}

export async function importInbox(days = INBOX_DAYS, now = Date.now()): Promise<number> {
  const messages = await readInbox(now - days * DAY_MS);
  let queued = 0;
  for (const sms of messages) {
    if (queueSms({ sender: sms.sender, receivedAt: sms.receivedAt, body: sms.body })) queued++;
  }
  return queued;
}

export async function enableSmsAutoRead(): Promise<boolean> {
  if (!isAvailable) return false;
  const result = await PermissionsAndroid.requestMultiple([
    PermissionsAndroid.PERMISSIONS.RECEIVE_SMS,
    PermissionsAndroid.PERMISSIONS.READ_SMS,
  ]);
  const granted = Object.values(result).every((r) => r === PermissionsAndroid.RESULTS.GRANTED);
  if (granted) {
    setSetting('smsAutoRead', '1');
    setSmsCapture(true);
  }
  return granted;
}

export function disableSmsAutoRead(): void {
  setSetting('smsAutoRead', '0');
  setSmsCapture(false);
}

export function syncSmsCaptureSwitch(): void {
  setSmsCapture(isSmsAutoReadOn());
}
