import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { startOfDay } from '@/domain/cycle';
import { monthGrid, MONTHS } from '@/domain/dates';

import { AppText } from '@/ui/components/AppText';
import { Icon } from '@/ui/components/Icon';
import { colors, radius, space } from '@/ui/theme';

const DAY_INITIALS = ['س', 'ح', 'ن', 'ث', 'ر', 'خ', 'ج'];

interface Props {
  value: number;
  max: number;
  onPick: (year: number, month: number, day: number) => void;
}

export function DatePicker({ value, max, onPick }: Props) {
  const picked = new Date(value);
  const [view, setView] = useState({ year: picked.getFullYear(), month: picked.getMonth() });
  const last = new Date(max);
  const atLatest = view.year === last.getFullYear() && view.month === last.getMonth();
  const maxDay = startOfDay(max);

  const shift = (by: number) =>
    setView(({ year, month }) => {
      const d = new Date(year, month + by, 1);
      return { year: d.getFullYear(), month: d.getMonth() };
    });

  return (
    <View style={styles.box}>
      <View style={styles.head}>
        <Pressable
          onPress={() => shift(-1)}
          accessibilityRole="button"
          accessibilityLabel="الشهر السابق"
          style={styles.arrow}
        >
          <Icon name="chevronBack" size={18} color={colors.inkSoft} strokeWidth={2.2} />
        </Pressable>
        <AppText size={15} weight="600">
          {`${MONTHS[view.month] ?? ''} ${view.year}`}
        </AppText>
        <Pressable
          onPress={() => shift(1)}
          disabled={atLatest}
          accessibilityRole="button"
          accessibilityLabel="الشهر التالي"
          style={styles.arrow}
        >
          <Icon
            name="chevronForward"
            size={18}
            color={atLatest ? colors.disabled : colors.inkSoft}
            strokeWidth={2.2}
          />
        </Pressable>
      </View>
      <View style={styles.week}>
        {DAY_INITIALS.map((d) => (
          <AppText key={d} size={12} color={colors.muted} style={styles.cellText}>
            {d}
          </AppText>
        ))}
      </View>
      {monthGrid(view.year, view.month).map((week, w) => (
        <View key={w} style={styles.week}>
          {week.map((day, i) => {
            if (day === null) return <View key={i} style={styles.cell} />;
            const at = new Date(view.year, view.month, day).getTime();
            const future = at > maxDay;
            const selected = startOfDay(value) === at;
            return (
              <Pressable
                key={i}
                disabled={future}
                onPress={() => onPick(view.year, view.month, day)}
                accessibilityRole="button"
                accessibilityState={{ selected, disabled: future }}
                style={[styles.cell, selected && styles.selected]}
              >
                <AppText
                  size={14}
                  weight={selected ? '600' : '400'}
                  color={selected ? colors.surface : future ? colors.disabled : colors.ink}
                  style={styles.cellText}
                >
                  {day}
                </AppText>
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { backgroundColor: colors.bg, borderRadius: radius.lg, padding: space.sm, gap: 2 },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  arrow: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  week: { flexDirection: 'row' },
  cell: { flex: 1, height: 38, alignItems: 'center', justifyContent: 'center', borderRadius: 19 },
  cellText: { textAlign: 'center' },
  selected: { backgroundColor: colors.brand },
});
