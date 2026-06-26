import Svg, { Defs, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

import { colors } from '../theme/tokens';

type LogoMarkProps = {
  size?: number;
};

export function GitWallsLogoMark({ size = 64 }: LogoMarkProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64" fill="none">
      <Defs>
        <LinearGradient id="shell" x1="8" y1="6" x2="56" y2="58">
          <Stop offset="0" stopColor="#12251D" />
          <Stop offset="0.55" stopColor="#07110D" />
          <Stop offset="1" stopColor="#040706" />
        </LinearGradient>
        <LinearGradient id="accent" x1="16" y1="14" x2="49" y2="50">
          <Stop offset="0" stopColor={colors.accentStrong} />
          <Stop offset="1" stopColor={colors.accent} />
        </LinearGradient>
      </Defs>

      <Rect x="5" y="5" width="54" height="54" rx="13" fill="url(#shell)" />

      <Path
        d="M15 18C15 13.6 18.6 10 23 10H43L53 20V46C53 50.4 49.4 54 45 54H23C18.6 54 15 50.4 15 46V18Z"
        fill="#07110D"
      />
      <Rect
        x="15.8"
        y="10.8"
        width="36.4"
        height="42.4"
        rx="7.2"
        stroke="#2C4C3F"
        strokeWidth="1.6"
      />
      <Path d="M43 10L53 20H45C43.9 20 43 19.1 43 18V10Z" fill={colors.accent} />
      <Path d="M45 20H53L43 10V18C43 19.1 43.9 20 45 20Z" fill={colors.accentStrong} opacity="0.55" />

      <G fill="#123324">
        <Rect x="21" y="23" width="5.8" height="5.8" rx="1.5" />
        <Rect x="29" y="23" width="5.8" height="5.8" rx="1.5" />
        <Rect x="37" y="23" width="5.8" height="5.8" rx="1.5" />
        <Rect x="21" y="31" width="5.8" height="5.8" rx="1.5" />
        <Rect x="29" y="31" width="5.8" height="5.8" rx="1.5" />
        <Rect x="37" y="31" width="5.8" height="5.8" rx="1.5" />
        <Rect x="21" y="39" width="5.8" height="5.8" rx="1.5" />
        <Rect x="37" y="39" width="5.8" height="5.8" rx="1.5" />
      </G>
      <Rect x="21" y="23" width="5.8" height="5.8" rx="1.5" fill="#1F8F58" />
      <Rect x="37" y="23" width="5.8" height="5.8" rx="1.5" fill="#1F8F58" />
      <Rect x="21" y="31" width="5.8" height="5.8" rx="1.5" fill={colors.accent} />
      <Rect x="29" y="35" width="5.8" height="5.8" rx="1.5" fill={colors.accentStrong} />
      <Rect x="37" y="31" width="5.8" height="5.8" rx="1.5" fill={colors.accent} />
      <Rect x="21" y="39" width="5.8" height="5.8" rx="1.5" fill={colors.accentStrong} />
      <Rect x="37" y="39" width="5.8" height="5.8" rx="1.5" fill={colors.accentStrong} />

      <Path
        d="M19 47H43"
        stroke="url(#accent)"
        strokeLinecap="round"
        strokeWidth="3.2"
      />
    </Svg>
  );
}
