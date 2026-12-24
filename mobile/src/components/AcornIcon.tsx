import Svg, { Path } from 'react-native-svg';

import { colors } from '@/theme/tokens';

interface IconProps {
  size?: number;
  color?: string;
}

export function AcornIcon({ size = 18, color = colors.terracotta }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" accessible={false}>
      <Path
        d="M12 3.2C12 4.6 12.6 5.6 13.7 6.2"
        stroke={colors.textEspresso}
        strokeWidth={1.8}
        strokeLinecap="round"
      />
      <Path
        d="M5.4 10.5C5.4 7.7 8.3 6 12 6C15.7 6 18.6 7.7 18.6 10.5C18.6 11.1 18.1 11.5 17.5 11.5H6.5C5.9 11.5 5.4 11.1 5.4 10.5Z"
        fill={colors.textEspresso}
      />
      <Path
        d="M6.8 11.5H17.2V13.4C17.2 17.2 14.9 19.9 12 20.8C9.1 19.9 6.8 17.2 6.8 13.4V11.5Z"
        fill={color}
      />
    </Svg>
  );
}
