import { memo, type ComponentProps } from 'react';

import { acceptsAmountInput } from '@/domain/money';
import { TextField } from '@/ui/components/TextField';

export function guardAmount(onChange: (text: string) => void): (text: string) => void {
  return (text) => {
    if (acceptsAmountInput(text)) onChange(text);
  };
}

type Props = Omit<ComponentProps<typeof TextField>, 'numeric' | 'onChangeText'> & {
  onChangeText: (text: string) => void;
};

export const AmountField = memo(function AmountField({ onChangeText, ...rest }: Props) {
  return <TextField numeric {...rest} onChangeText={guardAmount(onChangeText)} />;
});
