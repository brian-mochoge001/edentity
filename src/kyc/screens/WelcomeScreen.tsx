import React, { useEffect, useState } from 'react';
import { Animated, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

import { Button } from '../components/Button';
import { PageContainer } from '../components/PageContainer';
import { useKyc } from '../session';
import { colors, radius, shadows, spacing, typography } from '../theme';

export default function WelcomeScreen() {
  const { reset } = useKyc();
  const [fade] = useState(() => new Animated.Value(0));
  const [rise] = useState(() => new Animated.Value(18));

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fade, { toValue: 1, duration: 480, useNativeDriver: true }),
      Animated.timing(rise, { toValue: 0, duration: 480, useNativeDriver: true }),
    ]).start();
  }, [fade, rise]);

  return (
    <PageContainer padded={false} style={{ backgroundColor: colors.bg }}>
      <StatusBar style="dark" />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Animated.View style={{ opacity: fade, transform: [{ translateY: rise }] }}>
          <View style={styles.heroShadow}>
            <View style={styles.hero}>
              <View style={styles.glowPrimary} />
              <View style={styles.glowAccent} />

              <View style={styles.brandRow}>
                <View style={styles.logo}>
                  <Ionicons name="shield-checkmark" size={18} color={colors.white} />
                </View>
                <Text style={styles.brand}>Identity</Text>
                <View style={styles.securePill}>
                  <Ionicons name="lock-closed" size={11} color="#6EE7B7" />
                  <Text style={styles.secureText}>Secure</Text>
                </View>
              </View>

              <Text style={styles.eyebrow}>KYC VERIFICATION</Text>
              <Text style={styles.title}>Verify your identity{'\n'}in minutes.</Text>
              <Text style={styles.subtitle}>
                A quick, secure check of your government ID and a selfie.
              </Text>

              <View style={styles.trustRow}>
                <TrustChip icon="flash-outline" label="~2 min" />
                <TrustChip icon="lock-closed-outline" label="Encrypted" />
                <TrustChip icon="trash-outline" label="Not stored" />
              </View>
            </View>
          </View>
        </Animated.View>

        <View style={styles.body}>
          <View style={styles.card}>
            <Text style={styles.cardLabel}>WHAT YOU&apos;LL NEED</Text>
            <NeedRow
              icon="card-outline"
              title="Your ID"
              text="A valid ID card or driving license."
            />
            <NeedRow
              icon="sunny-outline"
              title="Good lighting"
              text="Find a bright, glare-free spot."
            />
            <NeedRow
              icon="time-outline"
              title="A moment"
              text="The whole check takes about 2 minutes."
            />
          </View>

          <View style={styles.card}>
            <Text style={styles.cardLabel}>HOW IT WORKS</Text>
            <StepRow
              number="1"
              title="Scan your document"
              text="Front side, all four corners visible."
            />
            <StepRow
              number="2"
              title="Take a selfie"
              text="We match it to your document photo."
            />
            <StepRow
              number="3"
              title="Get your result"
              text="An instant, signed verification result."
            />
          </View>

          <Button
            label="Start verification"
            icon="arrow-forward"
            onPress={() => {
              reset();
              router.push('/document');
            }}
            style={styles.cta}
          />

          <View style={styles.privacy}>
            <Ionicons name="lock-closed-outline" size={14} color={colors.muted} />
            <Text style={styles.privacyText}>
              Your images are processed securely and never stored.
            </Text>
          </View>
        </View>
      </ScrollView>
    </PageContainer>
  );
}

function TrustChip({ icon, label }: { icon: keyof typeof Ionicons.glyphMap; label: string }) {
  return (
    <View style={styles.trustChip}>
      <Ionicons name={icon} size={13} color="rgba(255,255,255,0.8)" />
      <Text style={styles.trustText}>{label}</Text>
    </View>
  );
}

function NeedRow({
  icon,
  title,
  text,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  text: string;
}) {
  return (
    <View style={styles.needRow}>
      <View style={styles.needIcon}>
        <Ionicons name={icon} size={19} color={colors.primaryDark} />
      </View>
      <View style={styles.needBody}>
        <Text style={styles.needTitle}>{title}</Text>
        <Text style={styles.needText}>{text}</Text>
      </View>
    </View>
  );
}

function StepRow({
  number,
  title,
  text,
}: {
  number: string;
  title: string;
  text: string;
}) {
  return (
    <View style={styles.stepRow}>
      <View style={styles.stepNumber}>
        <Text style={styles.stepNumberText}>{number}</Text>
      </View>
      <View style={styles.stepBody}>
        <Text style={styles.stepTitle}>{title}</Text>
        <Text style={styles.stepText}>{text}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: spacing.xl,
    paddingBottom: spacing['3xl'],
  },
  heroShadow: {
    borderRadius: radius['2xl'],
    backgroundColor: colors.ink,
    ...shadows.floating,
  },
  hero: {
    borderRadius: radius['2xl'],
    backgroundColor: colors.ink,
    padding: spacing['2xl'],
    overflow: 'hidden',
  },
  glowPrimary: {
    position: 'absolute',
    width: 220,
    height: 220,
    borderRadius: 110,
    backgroundColor: colors.primary,
    opacity: 0.35,
    top: -90,
    right: -70,
  },
  glowAccent: {
    position: 'absolute',
    width: 170,
    height: 170,
    borderRadius: 85,
    backgroundColor: colors.accent,
    opacity: 0.18,
    bottom: -80,
    left: -50,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  logo: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brand: {
    color: colors.white,
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  securePill: {
    marginLeft: 'auto',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(16,185,129,0.15)',
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: radius.pill,
  },
  secureText: {
    color: '#6EE7B7',
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  eyebrow: {
    marginTop: spacing['2xl'],
    color: '#93C5FD',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.4,
  },
  title: {
    marginTop: 10,
    color: colors.white,
    fontSize: 32,
    lineHeight: 38,
    fontWeight: '800',
    letterSpacing: -0.8,
  },
  subtitle: {
    marginTop: spacing.md,
    color: 'rgba(255,255,255,0.7)',
    fontSize: 15,
    lineHeight: 22,
    maxWidth: 300,
  },
  trustRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing['2xl'],
    flexWrap: 'wrap',
  },
  trustChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radius.pill,
  },
  trustText: {
    color: 'rgba(255,255,255,0.82)',
    fontSize: 11,
    fontWeight: '600',
  },
  body: {
    marginTop: spacing.lg,
    gap: spacing.md,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.line,
    ...shadows.card,
  },
  cardLabel: {
    ...typography.label,
    color: colors.faint,
    marginBottom: spacing.md,
  },
  needRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    gap: spacing.md,
  },
  needIcon: {
    width: 40,
    height: 40,
    borderRadius: radius.md,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  needBody: {
    flex: 1,
  },
  needTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.ink,
  },
  needText: {
    marginTop: 2,
    fontSize: 13,
    lineHeight: 18,
    color: colors.muted,
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingVertical: 10,
    gap: spacing.md,
  },
  stepNumber: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepNumberText: {
    color: colors.white,
    fontSize: 13,
    fontWeight: '800',
  },
  stepBody: {
    flex: 1,
  },
  stepTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.ink,
  },
  stepText: {
    marginTop: 2,
    fontSize: 13,
    lineHeight: 18,
    color: colors.muted,
  },
  cta: {
    marginTop: spacing.xs,
  },
  privacy: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: spacing.xs,
    paddingHorizontal: spacing.xl,
  },
  privacyText: {
    fontSize: 12,
    lineHeight: 17,
    color: colors.muted,
    textAlign: 'center',
  },
});
