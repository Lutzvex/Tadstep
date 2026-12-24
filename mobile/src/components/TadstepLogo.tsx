import { Image, type ImageStyle, type StyleProp } from 'react-native';

const TADSTEP_LOGO_SOURCE = require('../../assets/images/tadstep-logo.png');

export interface TadstepLogoProps {
  size?: number;
  style?: StyleProp<ImageStyle>;
}

export function TadstepLogo({ size = 32, style }: TadstepLogoProps) {
  return (
    <Image
      source={TADSTEP_LOGO_SOURCE}
      resizeMode="contain"
      accessibilityRole="image"
      accessibilityLabel="Tadstep logo"
      style={[{ width: size, height: size }, style]}
    />
  );
}
