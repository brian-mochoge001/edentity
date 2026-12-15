import React, { useEffect, useState } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing } from '../theme';

interface ProcessingOverlayProps {
  visible: boolean;
  title?: string;
  messages?: string[];
}

const DEFAULT_MESSAGES = [
  'Checking document authenticity',
  'Reading the document',
  'Matching your face',
  'Signing the result',
];

export const ProcessingOverlay: React.FC<ProcessingOverlayProps> = ({
  visible,
  title = 'Verifying your identity',
  messages = DEFAULT_MESSAGES,
}) => {
  const [index, setIndex] = useState(0);
  const [pulse] = useState(() => new Animated.Value(0));
  const [sweep] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (!visible) {
      return;
    }

    pulse.setValue(0);
    sweep.setValue(0);

    const timer = setInterval(() => {
      setIndex((value) => (value + 1) % messages.length);
    }, 2200);

    const pulseLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1,
          duration: 1100,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 0,
          duration: 1100,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
      ])
    );

    const sweepLoop = Animated.loop(
      Animated.timing(sweep, {
        toValue: 1,
        duration: 1600,
        easing: Easing.inOut(Easing.quad),
        useNativeDriver: true,
      })
    );

    pulseLoop.start();
    sweepLoop.start();

    return () => {
      clearInterval(timer);
      pulseLoop.stop();
      sweepLoop.stop();
    };
  }, [visible, messages.length, pulse, sweep]);

  if (!visible) return null;

  const ringScale = pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.22] });
  const ringOpacity = pulse.interpolate({ inputRange: [0, 1], outputRange: [0.5, 0.05] });
  const sweepX = sweep.interpolate({ inputRange: [0, 1], outputRange: [-180, 180] });

  return (
    <View style={styles.overlay} pointerEvents="auto">
      <View style={styles.center}>
        <View style={styles.ringWrap}>
          <Animated.View
            style={[
              styles.ring,
              { opacity: ringOpacity, transform: [{ scale: ringScale }] },
            ]}
          />
          <View style={styles.iconCircle}>
            <Ionicons name="shield-checkmark" size={34} color={colors.white} />
          </View>
        </View>

        <Text style={styles.title}>{title}</Text>
        <Text style={styles.message}>{messages[index]}</Text>

        <View style={styles.track}>
          <Animated.View style={[styles.bar, { transform: [{ translateX: sweepX }] }]} />
        </View>

        <Text style={styles.note}>This usually takes a few seconds.</Text>
      </View>

      <View style={styles.footer}>
        <Ionicons name="lock-closed-outline" size={13} color="rgba(255,255,255,0.4)" />
        <Text style={styles.footerText}>Your images are processed securely.</Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(7, 12, 24, 0.94)',
    zIndex: 50,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing['3xl'],
  },
  center: {
    alignItems: 'center',
    width: '100%',
  },
  ringWrap: {
    width: 108,
    height: 108,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing['2xl'],
  },
  ring: {
    position: 'absolute',
    width: 108,
    height: 108,
    borderRadius: 54,
    borderWidth: 2,
    borderColor: colors.primary,
  },
  iconCircle: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.white,
    textAlign: 'center',
    letterSpacing: -0.3,
  },
  message: {
    marginTop: spacing.sm,
    fontSize: 15,
    color: 'rgba(255,255,255,0.7)',
    textAlign: 'center',
  },
  track: {
    width: 200,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(255,255,255,0.12)',
    marginTop: spacing['2xl'],
    overflow: 'hidden',
  },
  bar: {
    width: 90,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.primary,
  },
  note: {
    marginTop: spacing.lg,
    fontSize: 12,
    color: 'rgba(255,255,255,0.4)',
  },
  footer: {
    position: 'absolute',
    bottom: 36,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  footerText: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.4)',
  },
});
