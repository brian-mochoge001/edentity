import React from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, radius, spacing } from '../theme';
import { Button } from './Button';
import { IconBadge } from './IconBadge';

interface CameraPermissionProps {
  title?: string;
  message?: string;
  canAskAgain?: boolean;
  onRequest?: () => void;
  onBack: () => void;
}

export const CameraPermission: React.FC<CameraPermissionProps> = ({
  title = 'Camera access needed',
  message = 'We use your camera to capture your document and a quick selfie. Tap allow to continue, or enable access in your device settings.',
  canAskAgain = false,
  onRequest,
  onBack,
}) => {
  const insets = useSafeAreaInsets();
  const canRequest = canAskAgain && typeof onRequest === 'function';

  return (
    <View
      style={[
        styles.wrap,
        { paddingTop: insets.top + spacing.lg, paddingBottom: insets.bottom + spacing.lg },
      ]}
    >
      <Pressable
        onPress={onBack}
        accessibilityRole="button"
        accessibilityLabel="Go back"
        hitSlop={10}
        style={({ pressed }) => [
          styles.back,
          { top: insets.top + spacing.md },
          pressed && styles.pressed,
        ]}
      >
        <Ionicons name="arrow-back" size={20} color={colors.white} />
      </Pressable>

      <View style={styles.card}>
        <IconBadge name="camera-outline" tone="primary" size={30} />
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.message}>{message}</Text>
        <Button
          label={canRequest ? 'Allow camera' : 'Open settings'}
          icon={canRequest ? 'camera-outline' : 'settings-outline'}
          onPress={() => {
            if (canRequest) {
              onRequest?.();
            } else {
              void Linking.openSettings();
            }
          }}
          style={styles.button}
        />
        <Button label="Go back" variant="ghost" onPress={onBack} />
      </View>

      <Text style={styles.footer}>
        Your camera feed stays on your device until you take a photo.
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: {
    flex: 1,
    backgroundColor: colors.ink,
    paddingHorizontal: spacing.xl,
    justifyContent: 'center',
  },
  back: {
    position: 'absolute',
    left: spacing.xl,
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.16)',
    zIndex: 2,
  },
  pressed: {
    opacity: 0.7,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius['2xl'],
    padding: spacing['2xl'],
    alignItems: 'center',
    gap: spacing.md,
  },
  title: {
    fontSize: 22,
    lineHeight: 28,
    fontWeight: '800',
    color: colors.ink,
    textAlign: 'center',
    marginTop: spacing.sm,
  },
  message: {
    fontSize: 15,
    lineHeight: 22,
    color: colors.muted,
    textAlign: 'center',
  },
  button: {
    alignSelf: 'stretch',
    marginTop: spacing.sm,
  },
  footer: {
    marginTop: spacing.xl,
    fontSize: 12,
    lineHeight: 18,
    color: 'rgba(255,255,255,0.45)',
    textAlign: 'center',
  },
});
