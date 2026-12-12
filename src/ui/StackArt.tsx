import Svg, { Path, Rect, G, Circle } from 'react-native-svg';
import { c } from './kit';

export function StackArt() {
  return (
    <Svg width="100%" height={120} viewBox="0 0 144 132">
      <Circle cx="80" cy="67" r="57" fill="#2E6251" />
      <G stroke="#0D352A" strokeWidth={2.5}>
        <Rect
          x={55}
          y={23}
          width={69}
          height={91}
          rx={11}
          transform="rotate(18 89 68)"
          fill={c.gold}
        />
        <Rect
          x={40}
          y={20}
          width={69}
          height={91}
          rx={11}
          transform="rotate(4 74 65)"
          fill={c.mint}
        />
        <G transform="rotate(-12 58 63)">
          <Rect x={20} y={17} width={73} height={94} rx={11} fill="#FFFCEB" />
          <Path d="M54 75Q54 56 68 43" fill="none" strokeWidth={3} />
          <Path
            d="M56 66Q30 66 34 43Q55 44 56 66ZM59 55Q55 30 79 32Q79 53 59 55Z"
            fill="#97C878"
          />
          <Path
            d="M38 83H75M44 91H69"
            strokeLinecap="round"
            strokeWidth={3}
            stroke="#92B49A"
          />
        </G>
      </G>
      <Path
        d="M111 4Q111 20 126 20Q111 21 111 36Q110 21 96 20Q110 20 111 4M23 87Q23 99 35 99Q23 99 23 111Q22 99 11 99Q22 99 23 87"
        fill={c.lime}
      />
      <Circle cx="8" cy="64" r={3} fill={c.gold} />
    </Svg>
  );
}
