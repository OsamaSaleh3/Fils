import { migrate } from 'drizzle-orm/expo-sqlite/migrator';

import migrations from '../../drizzle/migrations';
import { db } from './client';
import { seed } from './seed';

let ready: Promise<void> | null = null;

export function prepareDatabase(): Promise<void> {
  ready ??= migrate(db, migrations).then(() => seed(db));
  return ready;
}
