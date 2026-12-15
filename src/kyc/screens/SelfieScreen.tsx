import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Easing,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { CameraView } from 'expo-camera';
import { router, useIsFocused } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { kycService } from '../api';
import { CameraHeader } from '../components/CameraHeader';
import { CameraPermission } from '../components/CameraPermission';
import { CaptureReview } from '../components/CaptureReview';
import { InlineMessage } from '../components/InlineMessage';
import { PageContainer } from '../components/PageContainer';
import { ProcessingOverlay } from '../components/ProcessingOverlay';
import { useCameraPermission } from '../hooks/use-camera-permission';
import { normalizeCapturedUri } from '../images';
import { useKyc } from '../session';
import { colors, radius, spacing } from '../theme';

function goBack() {
  if (router.canGoBack()) {
    router.back();
  } else {
    router.replace('/');
  }
}

export default function SelfieScreen() {
  const {
    userId,
    documentType,
    documentFrontUri,
    documentBackUri,
    setSelfie,
    setResult,
  } = useKyc();
  const { permission, request } = useCameraPermission();
  const isFocused = useIsFocused();

  const [countdown, setCountdown] = useState<number | null>(null);
  const [capturedUri, setCapturedUri] = useState<string | null>(null);
  const [capturing, setCapturing] = useState(false);
  const [cameraReady, setCameraReady] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [captureError, setCaptureError] = useState<string | null>(null);

  const cameraRef = useRef<CameraView | null>(null);
  const capturingRef = useRef(false);
  const submittingRef = useRef(false);
  const [pulse] = useState(() => new Animated.Value(0));

  const { width: screenWidth, height: screenHeight } = useWindowDimensions();
  const insets = useSafeAreaInsets();

  const ovalWidth = Math.min(screenWidth * 0.72, (screenHeight * 0.36) / 1.3, 300);
  const ovalHeight = ovalWidth * 1.3;
  const countingDown = countdown !== null;

  useEffect(() => {
    if (!documentFrontUri || !documentBackUri) {
      router.replace('/document');
    }
  }, [documentBackUri, documentFrontUri]);

  useEffect(() => {
    if (!countingDown) {
      pulse.setValue(0);
      return;
    }

    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1,
          duration: 1200,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 0,
          duration: 0,
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [countingDown, pulse]);

  const captureSelfie = useCallback(async () => {
    setCountdown(null);
    if (!cameraRef.current || capturingRef.current || !cameraReady) return;

    capturingRef.current = true;
    setCapturing(true);
    setCaptureError(null);

    try {
      const photo = await cameraRef.current.takePictureAsync({
        quality: 0.8,
        base64: false,
      });
      if (!photo?.uri) throw new Error('Camera returned no image.');
      setCapturedUri(normalizeCapturedUri(photo.uri));
    } catch {
      setCaptureError('We could not capture your selfie. Hold steady and try again.');
    } finally {
      capturingRef.current = false;
      setCapturing(false);
    }
  }, [cameraReady]);

  useEffect(() => {
    if (!isFocused || countdown === null) return;

    if (countdown === 0) {
      const timer = setTimeout(() => {
        void captureSelfie();
      }, 0);
      return () => clearTimeout(timer);
    }

    const timer = setTimeout(() => {
      setCountdown((value) => (value === null ? null : value - 1));
    }, 900);

    return () => clearTimeout(timer);
  }, [countdown, captureSelfie, isFocused]);

  const handleShutter = useCallback(() => {
    if (capturing) return;
    if (countdown !== null) {
      setCountdown(null);
      return;
    }
    if (!cameraReady) return;
    setCountdown(3);
  }, [cameraReady, capturing, countdown]);

  const handleRetake = useCallback(() => {
    setCapturedUri(null);
    setSubmitError(null);
    setCaptureError(null);
    setCountdown(null);
    setCameraReady(false);
  }, []);

  const submit = useCallback(async () => {
    if (
      !capturedUri ||
      !documentFrontUri ||
      !documentBackUri ||
      submittingRef.current
    ) {
      return;
    }

    submittingRef.current = true;
    setSubmitting(true);
    setSubmitError(null);

    try {
      const response = await kycService.process({
        userId,
        documentType,
        documentFrontUri,
        documentBackUri,
        selfieUri: capturedUri,
      });

      setSelfie(capturedUri);
      setResult(response.kyc, response.streamed, response.stream_error ?? null);
      router.replace('/result');
    } catch (error) {
      setSubmitError(errorText(error));
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  }, [
    capturedUri,
    documentBackUri,
    documentFrontUri,
    documentType,
    setResult,
    setSelfie,
    userId,
  ]);

  if (!documentFrontUri || !documentBackUri) {
    return null;
  }

  if (!permission) {
    return (
      <PageContainer edges={[]} padded={false} style={styles.fullBleed}>
        <StatusBar style="light" />
        <View style={styles.loadingScreen}>
          <ActivityIndicator size="large" color={colors.white} />
          <Text style={styles.loadingText}>Preparing camera…</Text>
        </View>
      </PageContainer>
    );
  }

  if (!permission.granted) {
    return (
      <PageContainer edges={[]} padded={false} style={styles.fullBleed}>
        <StatusBar style="light" />
        <CameraPermission
          canAskAgain={permission.canAskAgain}
          onRequest={request}
          onBack={goBack}
        />
      </PageContainer>
    );
  }

  if (capturedUri) {
    return (
      <PageContainer edges={[]} padded={false} style={styles.fullBleed}>
        <StatusBar style="light" />
        <CaptureReview
          variant="selfie"
          imageUri={capturedUri}
          title="Ready to verify?"
          subtitle="Make sure your face is clear and well-lit."
          confirmLabel="Submit verification"
          onRetake={handleRetake}
          onConfirm={submit}
          loading={submitting}
          error={submitError}
        />
        <ProcessingOverlay visible={submitting} />
      </PageContainer>
    );
  }

  const pulseScale = pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.06] });
  const pulseOpacity = pulse.interpolate({ inputRange: [0, 1], outputRange: [0.55, 0] });

  return (
    <PageContainer edges={[]} padded={false} style={styles.fullBleed}>
      <StatusBar style="light" />
      <View style={styles.container}>
        {isFocused ? (
          <CameraView
            ref={cameraRef}
            style={StyleSheet.absoluteFill}
            facing="front"
            onCameraReady={() => {
              setCameraReady(true);
              setCaptureError(null);
            }}
            onMountError={(event) =>
              setCaptureError(event.message || 'The camera could not start on this device.')
            }
          />
        ) : null}

        <View style={styles.overlay} pointerEvents="box-none">
          <View style={styles.topArea}>
            <CameraHeader
              step={2}
              title="Take a selfie"
              subtitle="We'll match this to your document photo."
              onBack={goBack}
            />
            <View style={styles.flexSpacer} />
          </View>

          <View style={styles.middleRow} pointerEvents="none">
            <View style={styles.sideScrim} />
            <View style={[styles.ovalWrap, { width: ovalWidth, height: ovalHeight }]}>
              <Animated.View
                style={[
                  styles.pulseRing,
                  {
                    borderRadius: (ovalWidth + 12) / 2,
                    opacity: countingDown ? pulseOpacity : 0,
                    transform: [{ scale: pulseScale }],
                  },
                ]}
              />
              <View
                style={[
                  styles.oval,
                  { borderRadius: ovalWidth / 2 },
                  countingDown && styles.ovalActive,
                ]}
              />
            </View>
            <View style={styles.sideScrim} />
          </View>

          <View
            style={[
              styles.bottomArea,
              { paddingBottom: insets.bottom + spacing.xl },
            ]}
          >
            {captureError ? (
              <InlineMessage tone="error" message={captureError} style={styles.error} />
            ) : null}

            <View
              style={[
                styles.instructionBadge,
                countingDown && styles.instructionBadgeActive,
              ]}
            >
              <Ionicons
                name={countingDown ? 'checkmark-circle' : 'scan-outline'}
                size={18}
                color={countingDown ? '#6EE7B7' : 'rgba(255,255,255,0.8)'}
              />
              <Text
                style={[
                  styles.instructionText,
                  countingDown && styles.instructionTextActive,
                ]}
              >
                {countingDown ? 'Hold still…' : 'Center your face in the oval'}
              </Text>
            </View>

            <View style={styles.controls}>
              <Pressable
                onPress={handleShutter}
                disabled={!cameraReady || capturing}
                accessibilityRole="button"
                accessibilityLabel={countingDown ? 'Cancel capture' : 'Capture selfie'}
                accessibilityState={{
                  disabled: !cameraReady || capturing,
                  busy: capturing,
                }}
                style={({ pressed }) => [
                  styles.shutter,
                  (!cameraReady || capturing) && styles.shutterDisabled,
                  pressed && styles.pressed,
                ]}
              >
                {capturing ? (
                  <ActivityIndicator color={colors.white} />
                ) : countdown !== null ? (
                  <Text style={styles.countdownText}>{countdown}</Text>
                ) : (
                  <View style={styles.shutterInner} />
                )}
              </Pressable>
            </View>

            <Text style={styles.hint}>
              {countingDown
                ? 'Capturing in a moment…'
                : 'Tap the shutter, then hold still for 3 seconds.'}
            </Text>

            <View style={styles.privacyRow}>
              <Ionicons
                name="lock-closed-outline"
                size={12}
                color="rgba(255,255,255,0.4)"
              />
              <Text style={styles.privacyText}>
                Your selfie is used only for this verification.
              </Text>
            </View>
          </View>
        </View>
      </View>
    </PageContainer>
  );
}

function errorText(error: unknown): string {
  if (error instanceof Error && error.message) {
    return error.message;
  }
  return 'Verification failed. Please try again.';
}

const styles = StyleSheet.create({
  fullBleed: {
    backgroundColor: colors.ink,
  },
  container: {
    flex: 1,
    backgroundColor: colors.black,
  },
  loadingScreen: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
  },
  loadingText: {
    color: 'rgba(255,255,255,0.7)',
    fontSize: 14,
  },
  overlay: {
    flex: 1,
  },
  topArea: {
    flex: 1,
    backgroundColor: colors.scrim,
  },
  flexSpacer: {
    flex: 1,
  },
  middleRow: {
    flexDirection: 'row',
  },
  sideScrim: {
    flex: 1,
    alignSelf: 'stretch',
    backgroundColor: colors.scrim,
  },
  ovalWrap: {
    position: 'relative',
  },
  pulseRing: {
    position: 'absolute',
    top: -6,
    left: -6,
    right: -6,
    bottom: -6,
    borderWidth: 2,
    borderColor: '#34D399',
  },
  oval: {
    flex: 1,
    borderWidth: 3,
    borderColor: 'rgba(255,255,255,0.9)',
    backgroundColor: 'transparent',
  },
  ovalActive: {
    borderColor: '#34D399',
  },
  bottomArea: {
    flex: 1,
    backgroundColor: colors.scrim,
    justifyContent: 'flex-end',
    paddingHorizontal: spacing.xl,
  },
  error: {
    marginBottom: spacing.md,
  },
  instructionBadge: {
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
    paddingHorizontal: spacing.lg,
    paddingVertical: 10,
    borderRadius: radius.pill,
    maxWidth: '100%',
  },
  instructionBadgeActive: {
    backgroundColor: 'rgba(16,185,129,0.16)',
    borderColor: 'rgba(52,211,153,0.4)',
  },
  instructionText: {
    flexShrink: 1,
    color: 'rgba(255,255,255,0.85)',
    fontSize: 14,
    fontWeight: '600',
  },
  instructionTextActive: {
    color: '#A7F3D0',
  },
  controls: {
    alignItems: 'center',
    marginTop: spacing.lg,
  },
  shutter: {
    width: 82,
    height: 82,
    borderRadius: 41,
    borderWidth: 4,
    borderColor: colors.white,
    backgroundColor: 'rgba(255,255,255,0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  shutterDisabled: {
    opacity: 0.45,
  },
  shutterInner: {
    width: 62,
    height: 62,
    borderRadius: 31,
    backgroundColor: colors.white,
  },
  countdownText: {
    fontSize: 30,
    fontWeight: '800',
    color: colors.white,
    letterSpacing: -0.5,
  },
  pressed: {
    opacity: 0.75,
    transform: [{ scale: 0.96 }],
  },
  fallbackButton: {
    alignSelf: 'center',
    marginTop: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
  fallbackText: {
    color: 'rgba(255,255,255,0.65)',
    fontSize: 12,
    textDecorationLine: 'underline',
  },
  hint: {
    marginTop: spacing.sm,
    textAlign: 'center',
    color: 'rgba(255,255,255,0.45)',
    fontSize: 12,
  },
  privacyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    marginTop: spacing.md,
  },
  privacyText: {
    fontSize: 11,
    color: 'rgba(255,255,255,0.4)',
  },
});
