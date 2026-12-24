import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

import { startOfDay } from '@/domain/cycle';

const DAY_MS = 24 * 60 * 60 * 1000;

export function useToday(): number {
  const [today, setToday] = useState(() => startOfDay(Date.now()));

  useEffect(() => {
    const refresh = () => setToday(startOfDay(Date.now()));
    const timer = setTimeout(refresh, today + DAY_MS - Date.now() + 1000);
    const sub = AppState.addEventListener('change', (s) => s === 'active' && refresh());
    return () => {
      clearTimeout(timer);
      sub.remove();
    };
  }, [today]);

  return today;
}
