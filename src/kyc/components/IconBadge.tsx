import React from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../theme';

export type BadgeTone =
  | 'primary'
  | 'accent'
  | 'success'
  | 'warning'
  | 'danger'
  | 'muted'
  | 'dark';

const TONES: Record<BadgeTone, { bg: string; fg: string }> = {
  primary: { bg: colors.primarySoft, fg: colors.primaryDark },
  accent: { bg: colors.accentSoft, fg: colors.accent },
  success: { bg: colors.successSoft, fg: colors.success },
  warning: { bg: colors.warningSoft, fg: colors.warning },
  danger: { bg: colors.dangerSoft, fg: colors.danger },
  muted: { bg: colors.surfaceAlt, fg: colors.muted },
  dark: { bg: 'rgba(255,255,255,0.1)', fg: colors.white },
};

interface IconBadgeProps {
  name: keyof typeof Ionicons.glyphMap;
  tone?: BadgeTone;
  size?: number;
  style?: StyleProp<ViewStyle>;
}

export const IconBadge: React.FC<IconBadgeProps> = ({
  name,
  tone = 'primary',
  size = 20,
  style,
}) => {
  const palette = TONES[tone];
  const box = size + 20;

  return (
    <View
      style={[
        styles.badge,
        { width: box, height: box, borderRadius: box / 2, backgroundColor: palette.bg },
        style,
      ]}
    >
      <Ionicons name={name} size={size} color={palette.fg} />
    </View>
  );
};

const styles = StyleSheet.create({
  badge: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
