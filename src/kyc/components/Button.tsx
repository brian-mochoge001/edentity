import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius, shadows, spacing } from '../theme';

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'dark';

interface ButtonProps {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  icon?: keyof typeof Ionicons.glyphMap;
  loading?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  compact?: boolean;
}

const VARIANTS: Record<
  ButtonVariant,
  { bg: string; text: string; border?: string; spinner: string }
> = {
  primary: { bg: colors.primary, text: colors.white, spinner: colors.white },
  secondary: {
    bg: colors.surface,
    text: colors.ink,
    border: colors.line,
    spinner: colors.primary,
  },
  ghost: { bg: 'transparent', text: colors.primary, spinner: colors.primary },
  danger: { bg: colors.danger, text: colors.white, spinner: colors.white },
  dark: { bg: colors.ink, text: colors.white, spinner: colors.white },
};

export const Button: React.FC<ButtonProps> = ({
  label,
  onPress,
  variant = 'primary',
  icon,
  loading = false,
  disabled = false,
  style,
  compact = false,
}) => {
  const palette = VARIANTS[variant];
  const inactive = disabled || loading;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: inactive, busy: loading }}
      onPress={onPress}
      disabled={inactive}
      style={({ pressed }) => [
        styles.base,
        compact && styles.compact,
        { backgroundColor: palette.bg },
        palette.border ? { borderWidth: 1, borderColor: palette.border } : null,
        variant === 'primary' && shadows.card,
        pressed && !inactive && styles.pressed,
        inactive && styles.disabled,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={palette.spinner} style={styles.icon} />
      ) : icon ? (
        <Ionicons name={icon} size={20} color={palette.text} style={styles.icon} />
      ) : null}
      <Text style={[styles.label, { color: palette.text }]}>{label}</Text>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  base: {
    minHeight: 56,
    borderRadius: radius.lg,
    paddingHorizontal: spacing.xl,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  compact: {
    minHeight: 44,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.md,
  },
  label: {
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: -0.1,
  },
  icon: {
    marginRight: spacing.sm,
  },
  pressed: {
    opacity: 0.88,
    transform: [{ scale: 0.985 }],
  },
  disabled: {
    opacity: 0.45,
  },
});
