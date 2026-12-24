import { useLocalSearchParams } from 'expo-router';

import { TransactionDetailSheet } from '@/features/transactions/TransactionDetailSheet';

export default function TransactionRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <TransactionDetailSheet id={Number(id)} />;
}
