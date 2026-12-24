import { NativeModule, requireOptionalNativeModule, type EventSubscription } from 'expo';

export interface NativeSms {
  sender: string;
  body: string;
  receivedAt: number;
}

declare class FilsSmsModule extends NativeModule<{ onSmsQueued: () => void }> {
  hasPermission(): boolean;
  setEnabled(enabled: boolean): void;
  drainPending(): NativeSms[];
  readInbox(sinceMs: number, limit: number): Promise<NativeSms[]>;
}

const native = requireOptionalNativeModule<FilsSmsModule>('FilsSms');

export const isAvailable = native !== null;

export function hasSmsPermission(): boolean {
  return native?.hasPermission() ?? false;
}

export function setSmsCapture(enabled: boolean): void {
  native?.setEnabled(enabled);
}

export function drainPendingSms(): NativeSms[] {
  return native?.drainPending() ?? [];
}

export function readInbox(sinceMs: number, limit = 300): Promise<NativeSms[]> {
  return native?.readInbox(sinceMs, limit) ?? Promise.resolve([]);
}

export function onSmsQueued(listener: () => void): EventSubscription | null {
  return native?.addListener('onSmsQueued', listener) ?? null;
}
