import { memo } from 'react';
import { StyleSheet, View } from 'react-native';

import { colors } from '../theme';

interface Props {
  value: number;
  color?: string;
  trackColor?: string;
  height?: number;
}

export const ProgressBar = memo(function ProgressBar({
  value,
  color = colors.brand,
  trackColor = colors.track,
  height = 6,
}: Props) {
  const pct = Math.max(0, Math.min(1, value)) * 100;
  return (
    <View style={[styles.track, { height, borderRadius: height / 2, backgroundColor: trackColor }]}>
      <View
        style={{
          width: `${pct}%`,
          height: '100%',
          borderRadius: height / 2,
          backgroundColor: color,
        }}
      />
    </View>
  );
});

const styles = StyleSheet.create({
  track: { overflow: 'hidden', width: '100%' },
});
