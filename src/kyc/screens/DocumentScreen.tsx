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
import { useCameraPermission } from '../hooks/use-camera-permission';
import { normalizeCapturedUri } from '../images';
import { useKyc } from '../session';
import { colors, radius, spacing } from '../theme';
import type { DocumentCheckResponse, DocumentSide, DocumentType } from '../types';

const CARD_ASPECT = 1.586;
const FRONT_TIPS = ['ID photo is visible', 'Details are sharp', 'No glare'];
const BACK_TIPS = ['Whole back is visible', 'Text or barcode is sharp', 'No glare'];

function goBack() {
  if (router.canGoBack()) {
    router.back();
  } else {
    router.replace('/');
  }
}

function errorText(error: unknown): string {
  if (error instanceof Error && error.message) {
    return error.message;
  }
  return 'We could not check the document. Hold steady and try again.';
}

export default function DocumentScreen() {
  const { setDocument } = useKyc();
  const { permission, request } = useCameraPermission();
  const isFocused = useIsFocused();

  const [docType, setDocType] = useState<DocumentType>('ID_CARD');
  const [side, setSide] = useState<DocumentSide>('front');
  const [frontUri, setFrontUri] = useState<string | null>(null);
  const [backUri, setBackUri] = useState<string | null>(null);
  const [reviewUri, setReviewUri] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);
  const [cameraReady, setCameraReady] = useState(false);
  const [torch, setTorch] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);
  const [check, setCheck] = useState<DocumentCheckResponse | null>(null);

  const cameraRef = useRef<CameraView | null>(null);
  const checkingRef = useRef(false);
  const [scan] = useState(() => new Animated.Value(0));

  const { width: screenWidth } = useWindowDimensions();
  const insets = useSafeAreaInsets();

  const frameWidth = Math.min(screenWidth * 0.86, 360);
  const frameHeight = frameWidth / CARD_ASPECT;
  const scanY = scan.interpolate({
    inputRange: [0, 1],
    outputRange: [0, frameHeight - 4],
  });
  const granted = permission?.granted === true;
  const firstIssue = check?.issues.find((issue) => issue.severity === 'critical') ??
    check?.issues[0];

  useEffect(() => {
    if (!granted || reviewUri || !isFocused) return;

    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(scan, {
          toValue: 1,
          duration: 2200,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(scan, {
          toValue: 0,
          duration: 2200,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [granted, reviewUri, isFocused, scan]);

  // Automatic capture loop. A low-resolution still is sent to the backend
  // preflight endpoint; the backend checks framing, focus, exposure, OCR
  // readability and (on the front) that the ID photo is present.
  useEffect(() => {
    if (!granted || !cameraReady || !isFocused || reviewUri) return;

    let cancelled = false;
    let stopped = false;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const tick = async () => {
      if (cancelled || stopped) return;
      if (!cameraRef.current || checkingRef.current) {
        timer = setTimeout(tick, 700);
        return;
      }

      checkingRef.current = true;
      setChecking(true);

      try {
        const photo = await cameraRef.current.takePictureAsync({
          quality: 0.65,
          base64: false,
          shutterSound: false,
        });
        if (!photo?.uri) {
          throw new Error('Camera returned no image.');
        }

        const uri = normalizeCapturedUri(photo.uri);
        const result = await kycService.checkDocument({
          documentType: docType,
          side,
          imageUri: uri,
        });

        if (cancelled) return;
        setScanError(null);
        setCheck(result);

        if (result.ready) {
          stopped = true;
          if (side === 'front') {
            setFrontUri(uri);
          } else {
            setBackUri(uri);
          }
          setReviewUri(uri);
          setTorch(false);
        }
      } catch (error) {
        if (!cancelled) {
          setScanError(errorText(error));
        }
      } finally {
        checkingRef.current = false;
        if (!cancelled) {
          setChecking(false);
          if (!stopped) {
            timer = setTimeout(tick, 900);
          }
        }
      }
    };

    timer = setTimeout(tick, 700);
    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, [granted, cameraReady, isFocused, reviewUri, side, docType]);

  const handleRetake = useCallback(() => {
    if (side === 'front') {
      setFrontUri(null);
      setBackUri(null);
    } else {
      setBackUri(null);
    }
    setReviewUri(null);
    setCheck(null);
    setScanError(null);
    setCameraReady(false);
    setTorch(false);
  }, [side]);

  const handleConfirm = useCallback(() => {
    if (side === 'front') {
      if (!frontUri) return;
      setSide('back');
      setReviewUri(null);
      setCheck(null);
      setScanError(null);
      setCameraReady(false);
      setTorch(false);
      return;
    }

    if (!frontUri || !backUri) return;
    setDocument(docType, frontUri, backUri);
    router.push('/selfie');
  }, [backUri, docType, frontUri, setDocument, side]);

  const handleHeaderBack = useCallback(() => {
    if (side === 'back' && frontUri) {
      setSide('front');
      setReviewUri(frontUri);
      setCheck(null);
      setScanError(null);
      setCameraReady(false);
      setTorch(false);
      return;
    }
    goBack();
  }, [frontUri, side]);

  const handleTypeChange = useCallback((type: DocumentType) => {
    setDocType(type);
    setFrontUri(null);
    setBackUri(null);
    setReviewUri(null);
    setCheck(null);
    setScanError(null);
  }, []);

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

  if (reviewUri) {
    const isFront = side === 'front';
    return (
      <PageContainer edges={[]} padded={false} style={styles.fullBleed}>
        <StatusBar style="light" />
        <CaptureReview
          variant="document"
          imageUri={reviewUri}
          title={isFront ? 'Front side captured' : 'Back side captured'}
          subtitle={
            isFront
              ? 'We can read the front details and found the ID photo. Now scan the back.'
              : 'The back of your document is readable. Next, take a selfie to match the ID photo.'
          }
          confirmLabel={isFront ? 'Scan the back side' : 'Continue to selfie'}
          topTitle={isFront ? 'Review front side' : 'Review back side'}
          tips={isFront ? FRONT_TIPS : BACK_TIPS}
          onRetake={handleRetake}
          onConfirm={handleConfirm}
        />
      </PageContainer>
    );
  }

  const statusText = scanError
    ? scanError
    : !cameraReady
      ? 'Starting camera…'
      : checking
        ? 'Checking focus and readability…'
        : firstIssue
          ? firstIssue.message
          : 'Hold the card inside the frame. The photo is taken automatically.';

  const statusIcon: keyof typeof Ionicons.glyphMap =
    scanError || firstIssue
      ? 'alert-circle-outline'
      : !cameraReady
        ? 'camera-outline'
        : 'scan-outline';

  return (
    <PageContainer edges={[]} padded={false} style={styles.fullBleed}>
      <StatusBar style="light" />
      <View style={styles.container}>
        {isFocused ? (
          <CameraView
            ref={cameraRef}
            style={StyleSheet.absoluteFill}
            facing="back"
            enableTorch={torch}
            animateShutter={false}
            onCameraReady={() => {
              setCameraReady(true);
              setScanError(null);
            }}
            onMountError={(event) => {
              setCameraReady(false);
              setScanError(event.message || 'The camera could not start on this device.');
            }}
          />
        ) : null}

        <View style={styles.overlay} pointerEvents="box-none">
          <View style={styles.topScrim}>
            <CameraHeader
              step={1}
              title={side === 'front' ? 'Scan the front' : 'Scan the back'}
              subtitle={
                side === 'front'
                  ? 'Place the photo side inside the frame. We capture it automatically.'
                  : 'Flip the card and place the back inside the frame.'
              }
              onBack={handleHeaderBack}
            />

            <View style={styles.sideProgress}>
              <SideStep
                label="Front"
                active={side === 'front'}
                done={Boolean(frontUri) && side === 'back'}
              />
              <View style={styles.sideLine} />
              <SideStep
                label="Back"
                active={side === 'back'}
                done={Boolean(backUri)}
              />
            </View>

            {side === 'front' && !frontUri ? (
              <View style={styles.typeSelector}>
                <TypeOption
                  label="ID card"
                  icon="card-outline"
                  active={docType === 'ID_CARD'}
                  onPress={() => handleTypeChange('ID_CARD')}
                />
                <TypeOption
                  label="Driving license"
                  icon="car-outline"
                  active={docType === 'DRIVING_LICENSE'}
                  onPress={() => handleTypeChange('DRIVING_LICENSE')}
                />
              </View>
            ) : (
              <View style={styles.lockedType}>
                <Ionicons
                  name={docType === 'ID_CARD' ? 'card-outline' : 'car-outline'}
                  size={15}
                  color="rgba(255,255,255,0.72)"
                />
                <Text style={styles.lockedTypeText}>
                  {docType === 'ID_CARD' ? 'ID card' : 'Driving license'} ·{' '}
                  {side === 'front' ? 'Front side' : 'Back side'}
                </Text>
              </View>
            )}
          </View>

          <View style={styles.middle} pointerEvents="none">
            <View style={styles.sideScrim} />
            <View style={[styles.frame, { width: frameWidth, height: frameHeight }]}>
              <View style={styles.frameInner}>
                <Animated.View
                  style={[styles.scanLine, { transform: [{ translateY: scanY }] }]}
                />
              </View>
              <View style={[styles.corner, styles.cornerTL]} />
              <View style={[styles.corner, styles.cornerTR]} />
              <View style={[styles.corner, styles.cornerBL]} />
              <View style={[styles.corner, styles.cornerBR]} />
            </View>
            <View style={styles.sideScrim} />
          </View>

          <View style={[styles.bottomScrim, { paddingBottom: insets.bottom + spacing.lg }]}>
            {scanError ? (
              <InlineMessage tone="error" message={scanError} style={styles.error} />
            ) : null}

            <View style={styles.statusCard}>
              {checking ? (
                <ActivityIndicator size="small" color={colors.white} />
              ) : (
                <Ionicons
                  name={statusIcon}
                  size={18}
                  color={scanError || firstIssue ? colors.warning : colors.white}
                />
              )}
              <Text style={styles.statusText}>{statusText}</Text>
            </View>

            <View style={styles.tipsRow}>
              <Tip icon="scan-outline" label="Lay flat" />
              <Tip icon="sunny-outline" label="Good light" />
              <Tip icon="sparkles-outline" label="No glare" />
            </View>

            <View style={styles.controls}>
              <Pressable
                onPress={() => setTorch((value) => !value)}
                accessibilityRole="button"
                accessibilityLabel={torch ? 'Turn off flashlight' : 'Turn on flashlight'}
                style={({ pressed }) => [styles.sideButton, pressed && styles.pressed]}
              >
                <Ionicons
                  name={torch ? 'flash' : 'flash-off'}
                  size={22}
                  color={colors.white}
                />
              </Pressable>

              <View style={styles.autoCapturePill}>
                <Ionicons name="aperture-outline" size={16} color={colors.white} />
                <Text style={styles.autoCaptureText}>Auto capture</Text>
              </View>

              <View style={styles.sideSpacer} />
            </View>

            <Text style={styles.captureHint}>
              The photo is taken automatically when the details are sharp and readable.
            </Text>
          </View>
        </View>
      </View>
    </PageContainer>
  );
}

function SideStep({
  label,
  active,
  done,
}: {
  label: string;
  active: boolean;
  done: boolean;
}) {
  return (
    <View style={[styles.sideStep, active && styles.sideStepActive, done && styles.sideStepDone]}>
      <Ionicons
        name={done ? 'checkmark-circle' : active ? 'ellipse' : 'ellipse-outline'}
        size={14}
        color={done ? colors.success : active ? colors.white : 'rgba(255,255,255,0.45)'}
      />
      <Text style={[styles.sideStepText, (active || done) && styles.sideStepTextActive]}>
        {label}
      </Text>
    </View>
  );
}

function TypeOption({
  label,
  icon,
  active,
  onPress,
}: {
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  active: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      style={[styles.typeOption, active && styles.typeOptionActive]}
    >
      <Ionicons
        name={icon}
        size={16}
        color={active ? colors.ink : 'rgba(255,255,255,0.7)'}
      />
      <Text style={[styles.typeText, active && styles.typeTextActive]}>{label}</Text>
    </Pressable>
  );
}

function Tip({ icon, label }: { icon: keyof typeof Ionicons.glyphMap; label: string }) {
  return (
    <View style={styles.tip}>
      <Ionicons name={icon} size={13} color="rgba(255,255,255,0.72)" />
      <Text style={styles.tipText}>{label}</Text>
    </View>
  );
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
  topScrim: {
    backgroundColor: colors.scrim,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(255,255,255,0.12)',
  },
  sideProgress: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: spacing.xl,
    marginBottom: spacing.md,
    gap: spacing.sm,
  },
  sideStep: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(255,255,255,0.06)',
  },
  sideStepActive: {
    backgroundColor: 'rgba(255,255,255,0.16)',
  },
  sideStepDone: {
    backgroundColor: 'rgba(34,197,94,0.12)',
  },
  sideStepText: {
    color: 'rgba(255,255,255,0.5)',
    fontSize: 12,
    fontWeight: '600',
  },
  sideStepTextActive: {
    color: colors.white,
  },
  sideLine: {
    width: 24,
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
  typeSelector: {
    flexDirection: 'row',
    marginHorizontal: spacing.xl,
    marginBottom: spacing.lg,
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: radius.md,
    padding: 4,
    gap: 4,
  },
  typeOption: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: radius.sm,
  },
  typeOptionActive: {
    backgroundColor: colors.white,
  },
  typeText: {
    color: 'rgba(255,255,255,0.72)',
    fontSize: 13,
    fontWeight: '600',
  },
  typeTextActive: {
    color: colors.ink,
  },
  lockedType: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'center',
    gap: 6,
    marginBottom: spacing.lg,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  lockedTypeText: {
    color: 'rgba(255,255,255,0.72)',
    fontSize: 12,
    fontWeight: '600',
  },
  middle: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  sideScrim: {
    flex: 1,
    alignSelf: 'stretch',
    backgroundColor: colors.scrim,
  },
  frame: {
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.35)',
    overflow: 'hidden',
  },
  frameInner: {
    flex: 1,
    overflow: 'hidden',
  },
  scanLine: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 2,
    backgroundColor: 'rgba(96,165,250,0.95)',
    shadowColor: colors.primary,
    shadowOpacity: 0.9,
    shadowRadius: 8,
  },
  corner: {
    position: 'absolute',
    width: 26,
    height: 26,
    borderColor: colors.white,
  },
  cornerTL: {
    top: 10,
    left: 10,
    borderTopWidth: 3,
    borderLeftWidth: 3,
    borderTopLeftRadius: 8,
  },
  cornerTR: {
    top: 10,
    right: 10,
    borderTopWidth: 3,
    borderRightWidth: 3,
    borderTopRightRadius: 8,
  },
  cornerBL: {
    bottom: 10,
    left: 10,
    borderBottomWidth: 3,
    borderLeftWidth: 3,
    borderBottomLeftRadius: 8,
  },
  cornerBR: {
    bottom: 10,
    right: 10,
    borderBottomWidth: 3,
    borderRightWidth: 3,
    borderBottomRightRadius: 8,
  },
  bottomScrim: {
    backgroundColor: colors.scrim,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.lg,
  },
  error: {
    marginBottom: spacing.md,
  },
  statusCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: 46,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    marginBottom: spacing.md,
  },
  statusText: {
    flex: 1,
    color: 'rgba(255,255,255,0.82)',
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '600',
  },
  tipsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
  tip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(255,255,255,0.08)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radius.pill,
  },
  tipText: {
    color: 'rgba(255,255,255,0.72)',
    fontSize: 11,
    fontWeight: '600',
  },
  controls: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.sm,
  },
  sideButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.16)',
  },
  sideSpacer: {
    width: 48,
    height: 48,
  },
  autoCapturePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.16)',
  },
  autoCaptureText: {
    color: colors.white,
    fontSize: 13,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.75,
    transform: [{ scale: 0.96 }],
  },
  captureHint: {
    marginTop: spacing.md,
    textAlign: 'center',
    color: 'rgba(255,255,255,0.5)',
    fontSize: 12,
    lineHeight: 17,
  },
});
