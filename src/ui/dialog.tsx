import { Modal, Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { create } from 'zustand';

import { AppText } from './components/AppText';
import { Button } from './components/Button';
import { colors, radius, space } from './theme';

export type DialogTone = 'primary' | 'secondary' | 'danger';

export interface DialogAction {
  label: string;
  tone?: DialogTone;
  onPress?: () => void;
}

export interface DialogOptions {
  title: string;
  message?: string;
  actions?: DialogAction[];
  cancelIndex?: number;
}

interface DialogState {
  current: DialogOptions | null;
  queue: DialogOptions[];
  show: (d: DialogOptions) => void;
  close: () => void;
}

const useDialogStore = create<DialogState>((set) => ({
  current: null,
  queue: [],
  show: (d) => set((s) => (s.current ? { queue: [...s.queue, d] } : { current: d })),
  close: () => set((s) => ({ current: s.queue[0] ?? null, queue: s.queue.slice(1) })),
}));

export const showDialog = (d: DialogOptions) => useDialogStore.getState().show(d);

export const confirmDelete = (
  title: string,
  message: string,
  onDelete: () => void,
  label = 'احذف',
) =>
  showDialog({
    title,
    message,
    actions: [
      { label, tone: 'danger', onPress: onDelete },
      { label: 'إلغاء', tone: 'secondary' },
    ],
    cancelIndex: 1,
  });

export const showError = (title: string, message?: string) =>
  showDialog({ title, message, actions: [{ label: 'تمام', tone: 'primary' }], cancelIndex: 0 });

const VARIANT = { primary: 'primary', secondary: 'soft', danger: 'dangerSolid' } as const;

export function DialogHost() {
  const { current, close } = useDialogStore();
  const { height } = useWindowDimensions();
  if (!current) return null;

  const actions = current.actions?.length
    ? current.actions
    : [{ label: 'تمام', tone: 'primary' as const }];
  const run = (a: DialogAction | undefined) => {
    close();
    a?.onPress?.();
  };
  const cancel = () => {
    if (current.cancelIndex !== undefined) run(actions[current.cancelIndex]);
  };

  return (
    <Modal
      transparent
      visible
      animationType="fade"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={cancel}
    >
      <Pressable style={styles.backdrop} onPress={cancel} accessible={false}>
        <Pressable style={[styles.card, { maxHeight: height * 0.85 }]} accessibilityRole="alert">
          <ScrollView contentContainerStyle={styles.body} bounces={false}>
            <AppText size={18} weight="700">
              {current.title}
            </AppText>
            {current.message ? (
              <AppText size={15} color={colors.inkSoft} style={styles.message}>
                {current.message}
              </AppText>
            ) : null}
          </ScrollView>
          <View style={styles.actions}>
            {actions.map((a, i) => (
              <Button
                key={`${a.label}-${i}`}
                label={a.label}
                variant={VARIANT[a.tone ?? 'secondary']}
                onPress={() => run(a)}
                style={styles.action}
              />
            ))}
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: colors.scrim,
    alignItems: 'center',
    justifyContent: 'center',
    padding: space.xl,
  },
  card: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: colors.surface,
    borderRadius: radius.sheet,
    padding: space.xl,
    gap: space.xl,
  },
  body: { gap: space.sm },
  message: { lineHeight: 24 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  action: { flexGrow: 1, flexBasis: 120 },
});
