import React from 'react';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

/** Unscroll's icon set: 24 px grid, 2 px stroke, round ends. */
export type IconName =
  | 'reelsOff'
  | 'reels'
  | 'explore'
  | 'search'
  | 'suggested'
  | 'ads'
  | 'profile'
  | 'stories'
  | 'messages'
  | 'likes'
  | 'feed'
  | 'hide'
  | 'grayscale'
  | 'lock'
  | 'timer'
  | 'back'
  | 'settings'
  | 'chevronLeft'
  | 'chevronRight'
  | 'info'
  | 'photo'
  | 'check'
  | 'eye';

export default function Icon({
  name,
  size = 24,
  color,
  strokeWidth = 2,
}: {
  name: IconName;
  size?: number;
  color: string;
  strokeWidth?: number;
}) {
  const p = { fill: 'none', stroke: color, strokeWidth, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" accessibilityElementsHidden importantForAccessibility="no">
      {draw(name, p, color)}
    </Svg>
  );
}

type P = { fill: string; stroke: string; strokeWidth: number; strokeLinecap: 'round'; strokeLinejoin: 'round' };

function draw(name: IconName, p: P, color: string) {
  switch (name) {
    case 'reelsOff':
      return (
        <>
          <Rect x="3" y="3" width="18" height="18" rx="4" {...p} />
          <Path d="m10 9 5 3-5 3z" {...p} />
          <Path d="M4 4l16 16" {...p} />
        </>
      );
    case 'reels':
      return (
        <>
          <Rect x="3" y="3" width="18" height="18" rx="4" {...p} />
          <Path d="m10 9 5 3-5 3z" {...p} />
        </>
      );
    case 'explore':
      return (
        <>
          <Circle cx="12" cy="12" r="9" {...p} />
          <Path d="m15.5 8.5-2 5-5 2 2-5z" {...p} />
        </>
      );
    case 'search':
      return (
        <>
          <Circle cx="11" cy="11" r="7" {...p} />
          <Path d="m20 20-3.5-3.5" {...p} />
        </>
      );
    case 'suggested':
      return <Path d="M12 3l2.4 5.3L20 9l-4.2 3.8L17 18.5 12 15.6 7 18.5l1.2-5.7L4 9l5.6-.7z" {...p} />;
    case 'ads':
      return (
        <>
          <Path d="M3 10v4h4l6 5V5L7 10z" {...p} />
          <Path d="M17 9a4 4 0 0 1 0 6" {...p} />
        </>
      );
    case 'profile':
      return (
        <>
          <Circle cx="12" cy="8" r="4" {...p} />
          <Path d="M4 21c0-4 3.6-6.5 8-6.5s8 2.5 8 6.5" {...p} />
        </>
      );
    case 'stories':
      return (
        <>
          <Circle cx="12" cy="12" r="9" {...p} strokeDasharray="4 3" />
          <Circle cx="12" cy="12" r="4.5" {...p} />
        </>
      );
    case 'messages':
      return <Path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z" {...p} />;
    case 'likes':
      return <Path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" {...p} />;
    case 'feed':
      return (
        <>
          <Rect x="4" y="3" width="16" height="7" rx="2" {...p} />
          <Rect x="4" y="14" width="16" height="7" rx="2" {...p} />
        </>
      );
    case 'hide':
      return (
        <>
          <Path d="M3 3l18 18" {...p} />
          <Path d="M10.6 5.1A9.8 9.8 0 0 1 12 5c5 0 9 4.5 10 7a12 12 0 0 1-2.4 3.4M6.6 6.6A12.6 12.6 0 0 0 2 12c1 2.5 5 7 10 7a9.6 9.6 0 0 0 5.4-1.6" {...p} />
        </>
      );
    case 'eye':
      return (
        <>
          <Path d="M2 12c1-2.5 5-7 10-7s9 4.5 10 7c-1 2.5-5 7-10 7S3 14.5 2 12z" {...p} />
          <Circle cx="12" cy="12" r="3" {...p} />
        </>
      );
    case 'grayscale':
      return (
        <>
          <Circle cx="12" cy="12" r="9" {...p} />
          <Path d="M12 3a9 9 0 0 0 0 18z" {...p} fill={color} />
        </>
      );
    case 'lock':
      return (
        <>
          <Rect x="5" y="11" width="14" height="10" rx="2" {...p} />
          <Path d="M8 11V7a4 4 0 0 1 8 0v4" {...p} />
        </>
      );
    case 'timer':
      return (
        <>
          <Circle cx="12" cy="13" r="8" {...p} />
          <Path d="M12 9v4l2.5 2.5M9 2h6" {...p} />
        </>
      );
    case 'back':
      return (
        <>
          <Path d="M9 14 4 9l5-5" {...p} />
          <Path d="M4 9h11a5 5 0 0 1 0 10h-3" {...p} />
        </>
      );
    case 'settings':
      return (
        <>
          <Path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12" {...p} />
          <Circle cx="16" cy="6" r="2" {...p} />
          <Circle cx="10" cy="12" r="2" {...p} />
          <Circle cx="18" cy="18" r="2" {...p} />
        </>
      );
    case 'chevronLeft':
      return <Path d="m15 18-6-6 6-6" {...p} />;
    case 'chevronRight':
      return <Path d="m9 18 6-6-6-6" {...p} />;
    case 'info':
      return (
        <>
          <Circle cx="12" cy="12" r="9" {...p} />
          <Path d="M12 8h.01M11 12h1v4h1" {...p} />
        </>
      );
    case 'photo':
      return (
        <>
          <Rect x="3" y="3" width="18" height="18" rx="4" {...p} />
          <Circle cx="9" cy="9" r="2" {...p} />
          <Path d="m21 15-5-5L5 21" {...p} />
        </>
      );
    case 'check':
      return <Path d="M5 12.5 10 17l9-10" {...p} />;
  }
}
