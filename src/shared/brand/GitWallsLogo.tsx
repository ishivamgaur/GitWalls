import Svg, { Rect, ClipPath, Defs, G } from 'react-native-svg';

type LogoMarkProps = {
  size?: number;
};

const GRID = [
  ['#161b22', '#006d32', '#0e4429', '#0e4429', '#161b22'],
  ['#39d353', '#39d353', '#161b22', '#006d32', '#39d353'],
  ['#006d32', '#161b22', '#006d32', '#26a641', '#006d32'],
  ['#26a641', '#0e4429', '#39d353', '#39d353', '#26a641'],
  ['#0e4429', '#161b22', '#26a641', '#161b22', '#161b22']
];

export function GitWallsLogoMark({ size = 64 }: LogoMarkProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 108 108" fill="none">
      <Defs>
        <ClipPath id="squircle">
          <Rect width="108" height="108" rx="28" />
        </ClipPath>
      </Defs>
      <G clipPath="url(#squircle)">
        <Rect width="108" height="108" fill="#0B1612" />
        {GRID.map((row, y) => 
          row.map((color, x) => (
            <Rect 
              key={`${x}-${y}`}
              x={27 + x * 11.25} 
              y={27 + y * 11.25} 
              width="9" 
              height="9" 
              rx="2" 
              fill={color} 
            />
          ))
        )}
      </G>
    </Svg>
  );
}
