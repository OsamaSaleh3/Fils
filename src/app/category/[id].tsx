import { useLocalSearchParams } from 'expo-router';

import { CategorySheet } from '@/features/categories/CategorySheet';

export default function CategoryRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <CategorySheet id={id} />;
}
