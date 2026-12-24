import { useLocalSearchParams } from 'expo-router';

import { BudgetLimitSheet } from '@/features/budgets/BudgetLimitSheet';

export default function BudgetLimitRoute() {
  const { category } = useLocalSearchParams<{ category: string }>();
  return <BudgetLimitSheet categoryId={category} />;
}
