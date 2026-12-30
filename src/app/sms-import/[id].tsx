import { useLocalSearchParams } from 'expo-router';

import type { IncomeKind } from '@/domain/categories';
import { SmsImportSheet } from '@/features/sms/SmsImportSheet';

export default function SmsImportRoute() {
  const { id, type, name, kind } = useLocalSearchParams<{
    id: string;
    type?: string;
    name?: string;
    kind?: string;
  }>();
  return (
    <SmsImportSheet
      key={id}
      smsId={Number(id)}
      type={type === 'income' ? 'income' : 'expense'}
      name={name ?? ''}
      kind={(kind as IncomeKind | undefined) ?? null}
    />
  );
}
