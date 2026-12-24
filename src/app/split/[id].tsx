import { useLocalSearchParams } from 'expo-router';

import { CashSplitSheet } from '@/features/transactions/CashSplitSheet';

export default function SplitRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <CashSplitSheet id={id === 'all' ? 'all' : Number(id)} />;
}
