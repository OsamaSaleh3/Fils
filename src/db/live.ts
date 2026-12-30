import { getTableConfig, type SQLiteTable } from 'drizzle-orm/sqlite-core';
import { addDatabaseChangeListener } from 'expo-sqlite';
import { useEffect, useState, type DependencyList } from 'react';

export interface Live<T> {
  data: T[];
  ready: boolean;
}

function tableName(query: PromiseLike<unknown>): string | null {
  try {
    const { config } = query as unknown as { config: { table: SQLiteTable } };
    return getTableConfig(config.table).name;
  } catch {
    return null;
  }
}

export function useLiveQuery<T>(query: PromiseLike<T[]>, deps: DependencyList = []): Live<T> {
  const key = JSON.stringify(deps);
  const [state, setState] = useState<{ key: string | null; data: T[] }>({ key: null, data: [] });

  useEffect(() => {
    let active = true;
    const run = () =>
      query.then(
        (data) => active && setState({ key, data }),
        (e: unknown) => console.error('Live query failed', e),
      );
    run();
    const name = tableName(query);
    const listener = name
      ? addDatabaseChangeListener(({ tableName: changed }) => changed === name && run())
      : null;
    return () => {
      active = false;
      listener?.remove();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return { data: state.data, ready: state.key === key };
}
