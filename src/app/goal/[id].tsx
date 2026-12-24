import { useLocalSearchParams } from 'expo-router';

import { GoalSheet } from '@/features/goals/GoalSheet';

export default function GoalRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <GoalSheet id={Number(id)} />;
}
