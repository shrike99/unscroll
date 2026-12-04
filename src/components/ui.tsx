import React from 'react';
import {
  Pressable,
  StyleProp,
  StyleSheet,
  Switch,
  Text,
  TextProps,
  TextStyle,
  View,
  ViewStyle,
} from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { FONT, RADIUS, Theme, useTheme } from '../theme';
import Icon, { IconName } from './Icon';

// ---------------------------------------------------------------------------
// Text
// ---------------------------------------------------------------------------

const VARIANTS = {
  display: { fontFamily: FONT.semibold, fontSize: 34, lineHeight: 38, letterSpacing: -1 },
  title: { fontFamily: FONT.semibold, fontSize: 30, lineHeight: 34, letterSpacing: -0.9 },
  title2: { fontFamily: FONT.semibold, fontSize: 26, lineHeight: 32, letterSpacing: -0.5 },
  heading: { fontFamily: FONT.semibold, fontSize: 17, lineHeight: 22 },
  body: { fontFamily: FONT.regular, fontSize: 16, lineHeight: 22 },
  bodyMedium: { fontFamily: FONT.medium, fontSize: 16, lineHeight: 22 },
  lead: { fontFamily: FONT.regular, fontSize: 16, lineHeight: 24 },
  callout: { fontFamily: FONT.regular, fontSize: 15, lineHeight: 22 },
  sub: { fontFamily: FONT.regular, fontSize: 14, lineHeight: 20 },
  subStrong: { fontFamily: FONT.semibold, fontSize: 14, lineHeight: 20 },
  caption: { fontFamily: FONT.regular, fontSize: 13, lineHeight: 18 },
  label: { fontFamily: FONT.semibold, fontSize: 13, lineHeight: 18 },
  micro: { fontFamily: FONT.medium, fontSize: 12, lineHeight: 16 },
} satisfies Record<string, TextStyle>;

export type Variant = keyof typeof VARIANTS;
type Tone = 'ink' | 'sub' | 'faint' | 'accent' | 'accentInk' | 'onPrimary' | 'onAccent';

export function T({
  v = 'body',
  tone = 'ink',
  style,
  ...rest
}: TextProps & { v?: Variant; tone?: Tone; style?: StyleProp<TextStyle> }) {
  const t = useTheme();
  return <Text {...rest} style={[VARIANTS[v], { color: t[tone] }, style]} />;
}

// ---------------------------------------------------------------------------
// Buttons
// ---------------------------------------------------------------------------

export function Button({
  title,
  onPress,
  kind = 'primary',
  disabled,
  style,
  icon,
}: {
  title: string;
  onPress: () => void;
  kind?: 'primary' | 'secondary' | 'accent' | 'ghost';
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  icon?: IconName;
}) {
  const t = useTheme();
  const bg = { primary: t.primary, secondary: t.surface2, accent: t.accent, ghost: 'transparent' }[kind];
  const fg = { primary: t.onPrimary, secondary: t.ink, accent: t.onAccent, ghost: t.sub }[kind];
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: bg, opacity: disabled ? 0.4 : 1, transform: [{ scale: pressed ? 0.98 : 1 }] },
        style,
      ]}
    >
      {icon ? <Icon name={icon} size={18} color={fg} /> : null}
      <Text style={[VARIANTS.heading, { color: fg }]}>{title}</Text>
    </Pressable>
  );
}

// ---------------------------------------------------------------------------
// Cards and rows
// ---------------------------------------------------------------------------

export function Card({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  const t = useTheme();
  return <View style={[{ backgroundColor: t.surface, borderRadius: RADIUS.card, overflow: 'hidden' }, style]}>{children}</View>;
}

export function SectionLabel({ children }: { children: string }) {
  return (
    <T v="label" tone="sub" style={{ paddingHorizontal: 6, marginBottom: 8 }}>
      {children}
    </T>
  );
}

export function IconTile({ name, accent, size = 32 }: { name: IconName; accent?: boolean; size?: number }) {
  const t = useTheme();
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size * 0.31,
        backgroundColor: accent ? t.accentTint : t.surface2,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Icon name={name} size={size * 0.56} color={accent ? t.accent : t.ink} />
    </View>
  );
}

/** A settings row: icon tile, label (+ caption), and something on the right. */
export function Row({
  icon,
  accent,
  label,
  caption,
  right,
  onPress,
  last,
}: {
  icon?: IconName;
  accent?: boolean;
  label: string;
  caption?: string;
  right?: React.ReactNode;
  onPress?: () => void;
  last?: boolean;
}) {
  const t = useTheme();
  const body = (
    <View style={[styles.row, !last && { borderBottomWidth: StyleSheet.hairlineWidth * 2, borderBottomColor: t.line }]}>
      {icon ? <IconTile name={icon} accent={accent} /> : null}
      <View style={{ flex: 1 }}>
        <T v="body">{label}</T>
        {caption ? <T v="caption" tone="sub">{caption}</T> : null}
      </View>
      {right}
    </View>
  );
  if (!onPress) return body;
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={({ pressed }) => pressed && { opacity: 0.6 }}>
      {body}
    </Pressable>
  );
}

export function Toggle({
  value,
  onChange,
  disabled,
  label,
}: {
  value: boolean;
  onChange?: (v: boolean) => void;
  disabled?: boolean;
  label: string;
}) {
  const t = useTheme();
  return (
    <Switch
      value={value}
      onValueChange={onChange}
      disabled={disabled}
      accessibilityLabel={label}
      trackColor={{ true: t.accent, false: t.toggleOff }}
      ios_backgroundColor={t.toggleOff}
      thumbColor="#FFFFFF"
    />
  );
}

/** Row with a toggle on the right. */
export function ToggleRow(props: {
  icon?: IconName;
  accent?: boolean;
  label: string;
  caption?: string;
  value: boolean;
  onChange: (v: boolean) => void;
  last?: boolean;
}) {
  const { value, onChange, ...row } = props;
  return <Row {...row} right={<Toggle value={value} onChange={onChange} label={props.label} />} />;
}

// ---------------------------------------------------------------------------
// Choice controls
// ---------------------------------------------------------------------------

/** Pill segmented control. value may match none of the options (e.g. "Custom"). */
export function Segmented<V extends string | number>({
  options,
  value,
  onChange,
  label,
}: {
  options: { value: V; label: string }[];
  value: V | null;
  onChange: (v: V) => void;
  label: string;
}) {
  const t = useTheme();
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={label} style={[styles.seg, { backgroundColor: t.track }]}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Pressable
            key={String(o.value)}
            onPress={() => onChange(o.value)}
            accessibilityRole="radio"
            accessibilityState={{ checked: on }}
            style={[styles.segItem, on && { backgroundColor: t.dark ? t.surface2 : t.surface, ...shadow(t, 0.08) }]}
          >
            <T v={on ? 'subStrong' : 'sub'} tone={on ? 'ink' : 'sub'}>
              {o.label}
            </T>
          </Pressable>
        );
      })}
    </View>
  );
}

/** Row of equal chips, one selected (limits). */
export function Chips<V extends string | number>({
  options,
  value,
  onChange,
  label,
}: {
  options: { value: V; label: string }[];
  value: V;
  onChange: (v: V) => void;
  label: string;
}) {
  const t = useTheme();
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={label} style={{ flexDirection: 'row', gap: 8 }}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Pressable
            key={String(o.value)}
            onPress={() => onChange(o.value)}
            accessibilityRole="radio"
            accessibilityState={{ checked: on }}
            style={[styles.chip, { backgroundColor: on ? t.primary : t.surface2 }]}
          >
            <T v={on ? 'subStrong' : 'sub'} style={{ color: on ? t.onPrimary : t.sub }}>
              {o.label}
            </T>
          </Pressable>
        );
      })}
    </View>
  );
}

// ---------------------------------------------------------------------------
// Progress
// ---------------------------------------------------------------------------

/** Circular progress ring. progress 0..1. */
export function Ring({
  size,
  stroke,
  progress,
  color,
  track,
}: {
  size: number;
  stroke: number;
  progress: number;
  color: string;
  track: string;
}) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const p = Math.max(0, Math.min(1, progress));
  return (
    <Svg width={size} height={size} accessibilityElementsHidden importantForAccessibility="no">
      <Circle cx={size / 2} cy={size / 2} r={r} stroke={track} strokeWidth={stroke} fill="none" />
      {p > 0 ? (
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={color}
          strokeWidth={stroke}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={`${c * p} ${c}`}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      ) : null}
    </Svg>
  );
}

/** Thin segmented progress bar for multi-step flows. */
export function StepBar({ steps, at }: { steps: number; at: number }) {
  const t = useTheme();
  return (
    <View style={{ flex: 1, flexDirection: 'row', gap: 6 }} accessibilityLabel={`Step ${at} of ${steps}`}>
      {Array.from({ length: steps }, (_, i) => (
        <View key={i} style={{ flex: 1, height: 4, borderRadius: 2, backgroundColor: i < at ? t.ink : t.toggleOff }} />
      ))}
    </View>
  );
}

export function shadow(t: Theme, opacity = 0.12): ViewStyle {
  return t.dark
    ? {}
    : { shadowColor: '#111114', shadowOpacity: opacity, shadowRadius: 8, shadowOffset: { width: 0, height: 2 } };
}

const styles = StyleSheet.create({
  button: {
    height: 56,
    borderRadius: RADIUS.button,
    paddingHorizontal: 20,
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 12, minHeight: 56 },
  seg: { flexDirection: 'row', borderRadius: 14, padding: 3 },
  segItem: { flex: 1, height: 38, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  chip: { flex: 1, height: 38, borderRadius: RADIUS.chip, alignItems: 'center', justifyContent: 'center' },
});
