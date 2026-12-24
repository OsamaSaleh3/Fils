import { useLocalSearchParams } from 'expo-router';

import { MerchantEditSheet } from '@/features/merchants/MerchantEditSheet';

export default function MerchantRoute() {
  const { raw, expenseId, smsId } = useLocalSearchParams<{
    raw: string;
    expenseId?: string;
    smsId?: string;
  }>();
  return (
    <MerchantEditSheet
      raw={raw ?? ''}
      expenseId={expenseId ? Number(expenseId) : null}
      smsId={smsId ? Number(smsId) : null}
    />
  );
}
