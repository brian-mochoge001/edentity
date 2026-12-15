import React from 'react';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius, spacing } from '../theme';

type MessageTone = 'error' | 'warning' | 'info' | 'success';

const TONES: Record<
  MessageTone,
  { bg: string; border: string; fg: string; icon: keyof typeof Ionicons.glyphMap }
> = {
  error: {
    bg: colors.dangerSoft,
    border: '#FECACA',
    fg: colors.danger,
    icon: 'alert-circle',
  },
  warning: {
    bg: colors.warningSoft,
    border: '#FDE68A',
    fg: colors.warning,
    icon: 'warning',
  },
  info: {
    bg: colors.primarySoft,
    border: '#BFDBFE',
    fg: colors.primaryDark,
    icon: 'information-circle',
  },
  success: {
    bg: colors.successSoft,
    border: '#A7F3D0',
    fg: colors.success,
    icon: 'checkmark-circle',
  },
};

interface InlineMessageProps {
  tone?: MessageTone;
  title?: string;
  message: string;
  style?: StyleProp<ViewStyle>;
}

export const InlineMessage: React.FC<InlineMessageProps> = ({
  tone = 'info',
  title,
  message,
  style,
}) => {
  const palette = TONES[tone];

  return (
    <View
      accessibilityRole="alert"
      style={[
        styles.wrap,
        { backgroundColor: palette.bg, borderColor: palette.border },
        style,
      ]}
    >
      <Ionicons name={palette.icon} size={20} color={palette.fg} style={styles.icon} />
      <View style={styles.body}>
        {title ? <Text style={[styles.title, { color: palette.fg }]}>{title}</Text> : null}
        <Text style={[styles.message, { color: palette.fg }]}>{message}</Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    borderRadius: radius.md,
    borderWidth: 1,
    padding: spacing.md,
  },
  icon: {
    marginRight: spacing.sm,
    marginTop: 1,
  },
  body: {
    flex: 1,
  },
  title: {
    fontSize: 13,
    fontWeight: '800',
    marginBottom: 2,
  },
  message: {
    fontSize: 13,
    lineHeight: 19,
    opacity: 0.92,
  },
});
