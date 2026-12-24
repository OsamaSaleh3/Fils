import { useLocalSearchParams } from 'expo-router';

import { RecurringSheet } from '@/features/recurring/RecurringSheet';

export default function CommitmentRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <RecurringSheet id={Number(id)} />;
}
