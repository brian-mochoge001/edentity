import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, radius, spacing } from '../theme';
import { Button } from './Button';
import { InlineMessage } from './InlineMessage';

type ReviewVariant = 'document' | 'selfie';

interface CaptureReviewProps {
  variant: ReviewVariant;
  imageUri: string;
  title: string;
  subtitle: string;
  confirmLabel: string;
  onRetake: () => void;
  onConfirm: () => void;
  loading?: boolean;
  error?: string | null;
  tips?: string[];
  topTitle?: string;
}

const TIPS: Record<ReviewVariant, string[]> = {
  document: [
    'All four corners are visible',
    'Text is sharp and readable',
    'No glare or heavy shadows',
  ],
  selfie: [
    'Your face is clearly visible',
    'No glasses or hat',
    'Good, even lighting',
  ],
};

export const CaptureReview: React.FC<CaptureReviewProps> = ({
  variant,
  imageUri,
  title,
  subtitle,
  confirmLabel,
  onRetake,
  onConfirm,
  loading = false,
  error,
  tips,
  topTitle,
}) => {
  const insets = useSafeAreaInsets();
  const isDocument = variant === 'document';
  const reviewTips = tips ?? TIPS[variant];

  return (
    <View
      style={[
        styles.wrap,
        { paddingTop: insets.top + spacing.sm, paddingBottom: insets.bottom + spacing.lg },
      ]}
    >
      <View style={styles.topBar}>
        <Pressable
          onPress={onRetake}
          accessibilityRole="button"
          accessibilityLabel="Go back and retake"
          hitSlop={10}
          style={({ pressed }) => [styles.back, pressed && styles.pressed]}
        >
          <Ionicons name="arrow-back" size={20} color={colors.white} />
        </Pressable>
        <Text style={styles.topTitle}>
          {topTitle ?? (isDocument ? 'Review document' : 'Review selfie')}
        </Text>
        <View style={styles.spacer} />
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {isDocument ? (
          <View style={styles.docFrame}>
            <Image source={{ uri: imageUri }} style={styles.docImage} contentFit="contain" />
          </View>
        ) : (
          <View style={styles.selfieFrame}>
            <Image source={{ uri: imageUri }} style={styles.selfieImage} contentFit="cover" />
          </View>
        )}

        <Text style={styles.title}>{title}</Text>
        <Text style={styles.subtitle}>{subtitle}</Text>

        <View style={styles.tips}>
          {reviewTips.map((tip) => (
            <View key={tip} style={styles.tip}>
              <Ionicons name="checkmark-circle" size={16} color={colors.success} />
              <Text style={styles.tipText}>{tip}</Text>
            </View>
          ))}
        </View>

        {error ? (
          <InlineMessage
            tone="error"
            title="Verification failed"
            message={error}
            style={styles.error}
          />
        ) : null}

        <View style={styles.actions}>
          <Button
            label="Retake"
            variant="secondary"
            onPress={onRetake}
            style={styles.action}
            disabled={loading}
          />
          <Button
            label={confirmLabel}
            icon={isDocument ? 'arrow-forward' : 'shield-checkmark'}
            onPress={onConfirm}
            loading={loading}
            style={styles.action}
          />
        </View>

        <Text style={styles.note}>
          {isDocument
            ? 'Your document is only used for this verification.'
            : 'Your selfie is used only to match your document photo.'}
        </Text>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: {
    flex: 1,
    backgroundColor: colors.ink,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.md,
  },
  back: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.16)',
  },
  pressed: {
    opacity: 0.7,
  },
  spacer: {
    width: 40,
  },
  topTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.white,
  },
  content: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.sm,
    paddingBottom: spacing['2xl'],
    alignItems: 'center',
  },
  docFrame: {
    width: '100%',
    aspectRatio: 1.586,
    borderRadius: radius.lg,
    overflow: 'hidden',
    backgroundColor: '#111827',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
  },
  docImage: {
    width: '100%',
    height: '100%',
  },
  selfieFrame: {
    width: 220,
    height: 220,
    borderRadius: 110,
    overflow: 'hidden',
    backgroundColor: '#111827',
    borderWidth: 3,
    borderColor: 'rgba(255,255,255,0.18)',
  },
  selfieImage: {
    width: '100%',
    height: '100%',
  },
  title: {
    marginTop: spacing['2xl'],
    fontSize: 24,
    lineHeight: 30,
    fontWeight: '800',
    letterSpacing: -0.4,
    color: colors.white,
    textAlign: 'center',
  },
  subtitle: {
    marginTop: spacing.sm,
    fontSize: 14,
    lineHeight: 20,
    color: 'rgba(255,255,255,0.7)',
    textAlign: 'center',
  },
  tips: {
    alignSelf: 'stretch',
    marginTop: spacing.xl,
    gap: spacing.sm,
  },
  tip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
  },
  tipText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 18,
    color: 'rgba(255,255,255,0.78)',
  },
  error: {
    alignSelf: 'stretch',
    marginTop: spacing.lg,
  },
  actions: {
    alignSelf: 'stretch',
    flexDirection: 'row',
    gap: spacing.md,
    marginTop: spacing['2xl'],
  },
  action: {
    flex: 1,
  },
  note: {
    marginTop: spacing.lg,
    fontSize: 12,
    lineHeight: 18,
    color: 'rgba(255,255,255,0.4)',
    textAlign: 'center',
  },
});
