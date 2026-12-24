import { memo } from 'react';
import Svg, { Path } from 'react-native-svg';

import { iconPaths, type AppIconName } from '../icons';
import { colors } from '../theme';

interface Props {
  name: AppIconName;
  size?: number;
  color?: string;
  strokeWidth?: number;
}

export const Icon = memo(function Icon({
  name,
  size = 20,
  color = colors.ink,
  strokeWidth = 1.8,
}: Props) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d={iconPaths[name]}
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
});
