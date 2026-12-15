import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

import { Button } from '../components/Button';
import { IconBadge } from '../components/IconBadge';
import { InlineMessage } from '../components/InlineMessage';
import { PageContainer } from '../components/PageContainer';
import { useKyc } from '../session';
import { colors, radius, shadows, spacing, typography } from '../theme';
import type { AuthenticityCheck, CheckStatus } from '../types';

const MONTHS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

export default function ResultScreen() {
  const { result, streamed, streamError, reset } = useKyc();
  const [showAllChecks, setShowAllChecks] = useState(false);
  const [showTech, setShowTech] = useState(false);
  const leavingRef = useRef(false);

  const [opacity] = useState(() => new Animated.Value(0));
  const [scale] = useState(() => new Animated.Value(0.96));

  useEffect(() => {
    if (!result && !leavingRef.current) {
      router.replace('/');
    }
  }, [result]);

  useEffect(() => {
    Animated.parallel([
      Animated.timing(opacity, { toValue: 1, duration: 420, useNativeDriver: true }),
      Animated.spring(scale, {
        toValue: 1,
        friction: 7,
        tension: 80,
        useNativeDriver: true,
      }),
    ]).start();
  }, [opacity, scale]);

  if (!result) {
    return null;
  }

  const isVerified = result.overall_status === 'VERIFIED';
  const document = result.document;
  const authenticity = document.authenticity;
  const backAuthenticity = document.back_authenticity;
  const checks = authenticity.checks ?? [];
  const backChecks = backAuthenticity?.checks ?? [];
  const reasons = result.rejection_reasons ?? [];

  const sortedChecks = [...checks].sort(
    (a, b) => severityRank(a.status) - severityRank(b.status)
  );
  const problemChecks = sortedChecks.filter((check) => check.status !== 'pass');
  const visibleChecks = showAllChecks ? sortedChecks : problemChecks;
  const backProblemChecks = [...backChecks]
    .sort((a, b) => severityRank(a.status) - severityRank(b.status))
    .filter((check) => check.status !== 'pass');

  const score = clampPercent(authenticity.score * 100);
  const backScore = clampPercent((backAuthenticity?.score ?? 0) * 100);
  const faceScore = clampPercent(result.face.face_match_score * 100);
  const ocrScore = clampPercent(document.ocr_confidence * 100);
  const isSimulated = /simulated/i.test(result.face.engine);
  const faceSkipped = /skipped/i.test(result.face.engine);

  const done = () => {
    leavingRef.current = true;
    reset();
    router.dismissAll();
    router.replace('/');
  };

  const restart = () => {
    leavingRef.current = true;
    reset();
    router.dismissAll();
    router.replace('/');
    router.push('/document');
  };

  return (
    <PageContainer padded={false} style={{ backgroundColor: colors.bg }}>
      <StatusBar style="dark" />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.topBar}>
          <View style={styles.brandRow}>
            <View style={styles.brandMark}>
              <Ionicons name="shield-checkmark" size={16} color={colors.white} />
            </View>
            <Text style={styles.brandText}>Verification result</Text>
          </View>
          <View
            style={[
              styles.statusPill,
              isVerified ? styles.statusPillSuccess : styles.statusPillFail,
            ]}
          >
            <View
              style={[
                styles.statusDot,
                { backgroundColor: isVerified ? colors.success : colors.danger },
              ]}
            />
            <Text
              style={[
                styles.statusPillText,
                { color: isVerified ? colors.success : colors.danger },
              ]}
            >
              {isVerified ? 'Verified' : 'Rejected'}
            </Text>
          </View>
        </View>

        <Animated.View
          style={[
            styles.hero,
            isVerified ? styles.heroSuccess : styles.heroFail,
            { opacity, transform: [{ scale }] },
          ]}
        >
          <View
            style={[
              styles.heroRing,
              {
                backgroundColor: isVerified
                  ? 'rgba(16,185,129,0.12)'
                  : 'rgba(239,68,68,0.12)',
              },
            ]}
          >
            <View
              style={[
                styles.heroIcon,
                { backgroundColor: isVerified ? colors.success : colors.danger },
              ]}
            >
              <Ionicons
                name={isVerified ? 'checkmark' : 'close'}
                size={38}
                color={colors.white}
              />
            </View>
          </View>

          <Text
            style={[
              styles.heroEyebrow,
              { color: isVerified ? colors.success : colors.danger },
            ]}
          >
            {isVerified ? 'IDENTITY VERIFIED' : 'VERIFICATION FAILED'}
          </Text>
          <Text style={styles.heroTitle}>
            {isVerified ? "You're all set." : "We couldn't verify you."}
          </Text>
          <Text style={styles.heroSubtitle}>{result.message}</Text>

          <View style={styles.heroMeta}>
            <Ionicons name="time-outline" size={13} color={colors.muted} />
            <Text style={styles.heroMetaText}>{formatDate(result.signed_at)}</Text>
            <View style={styles.metaDot} />
            <Ionicons name="lock-closed-outline" size={13} color={colors.muted} />
            <Text style={styles.heroMetaText}>Signed result</Text>
          </View>
        </Animated.View>

        {reasons.length > 0 ? (
          <View style={[styles.card, styles.reasonsCard]}>
            <View style={styles.cardHeader}>
              <IconBadge name="alert-circle" tone="danger" />
              <View style={styles.cardHeaderText}>
                <Text style={styles.cardTitle}>What went wrong</Text>
                <Text style={styles.cardSubtitle}>Fix these and try again.</Text>
              </View>
            </View>
            {reasons.map((reason, index) => (
              <View key={`${index}-${reason}`} style={styles.reasonRow}>
                <View style={styles.reasonBullet} />
                <Text style={styles.reasonText}>{reason}</Text>
              </View>
            ))}
          </View>
        ) : null}

        <View style={styles.statsRow}>
          <StatCard
            icon="shield-checkmark-outline"
            label="Authenticity"
            value={`${score}%`}
            tone={score >= 65 ? 'success' : score >= 40 ? 'warning' : 'danger'}
          />
          <StatCard
            icon="person-circle-outline"
            label="Face match"
            value={faceSkipped ? '—' : `${faceScore}%`}
            tone={
              faceSkipped
                ? 'primary'
                : result.face.face_verified
                  ? 'success'
                  : 'danger'
            }
          />
          <StatCard
            icon="scan-outline"
            label="OCR"
            value={`${ocrScore}%`}
            tone={ocrScore >= 45 ? 'primary' : 'warning'}
          />
        </View>

        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <IconBadge name="card-outline" tone="primary" />
            <View style={styles.cardHeaderText}>
              <Text style={styles.cardTitle}>Front side details</Text>
              <Text style={styles.cardSubtitle}>
                {formatDocType(document.document_type)}
              </Text>
            </View>
          </View>

          <View style={styles.detailGrid}>
            <Detail label="Full name" value={document.full_name} full />
            <Detail label="Document number" value={document.document_number} />
            <Detail label="Date of birth" value={formatDateOnly(document.date_of_birth)} />
            <Detail label="Expiry" value={formatDateOnly(document.expiry_date)} />
            <Detail label="Nationality" value={document.nationality} />
            <Detail label="Sex" value={document.sex} />
          </View>

          <View style={styles.mrzRow}>
            <Ionicons
              name={document.mrz.valid ? 'checkmark-circle' : 'alert-circle'}
              size={16}
              color={document.mrz.valid ? colors.success : colors.warning}
            />
            <Text style={styles.mrzText}>
              {document.mrz.present
                ? `MRZ ${document.mrz.valid ? 'valid' : 'invalid'}${
                    document.mrz.format ? ` · ${document.mrz.format}` : ''
                  }`
                : 'No MRZ detected'}
            </Text>
          </View>
        </View>

        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <IconBadge name="finger-print-outline" tone="accent" />
            <View style={styles.cardHeaderText}>
              <Text style={styles.cardTitle}>Face match</Text>
              <Text style={styles.cardSubtitle}>{result.face.engine}</Text>
            </View>
            <Text
              style={[
                styles.headerValue,
                {
                  color: faceSkipped
                    ? colors.faint
                    : result.face.face_verified
                      ? colors.success
                      : colors.danger,
                },
              ]}
            >
              {faceSkipped ? '—' : `${faceScore}%`}
            </Text>
          </View>
          {faceSkipped ? null : (
            <ProgressBar
              value={faceScore}
              tone={result.face.face_verified ? 'success' : 'danger'}
            />
          )}
          <Text style={styles.cardNote}>
            {faceSkipped
              ? 'Face matching was skipped because the document did not pass authenticity checks.'
              : result.face.face_verified
                ? 'The selfie matches the document photo.'
                : 'The selfie did not match the document photo.'}
          </Text>
        </View>

        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <IconBadge
              name="shield-checkmark-outline"
              tone={verdictTone(authenticity.verdict)}
            />
            <View style={styles.cardHeaderText}>
              <Text style={styles.cardTitle}>Front side authenticity</Text>
              <Text style={styles.cardSubtitle}>
                {authenticity.verdict} · {score}% confidence
              </Text>
            </View>
            <View
              style={[
                styles.verdictPill,
                { backgroundColor: verdictSoft(authenticity.verdict) },
              ]}
            >
              <Text
                style={[
                  styles.verdictText,
                  { color: verdictColor(authenticity.verdict) },
                ]}
              >
                {authenticity.verdict}
              </Text>
            </View>
          </View>

          <ProgressBar value={score} tone={verdictTone(authenticity.verdict)} />

          {checks.length === 0 ? (
            <Text style={styles.cardNote}>No authenticity checks were reported.</Text>
          ) : visibleChecks.length > 0 ? (
            <View style={styles.checkList}>
              {visibleChecks.map((check) => (
                <CheckRow key={check.id} check={check} />
              ))}
            </View>
          ) : (
            <View style={styles.allPassedRow}>
              <Ionicons name="checkmark-circle" size={18} color={colors.success} />
              <Text style={styles.allPassedText}>
                All {checks.length} checks passed.
              </Text>
            </View>
          )}

          {checks.length > 0 ? (
            <Pressable
              onPress={() => setShowAllChecks((value) => !value)}
              accessibilityRole="button"
              style={styles.showAllButton}
            >
              <Text style={styles.showAllText}>
                {showAllChecks ? 'Show fewer checks' : `Show all ${checks.length} checks`}
              </Text>
              <Ionicons
                name={showAllChecks ? 'chevron-up' : 'chevron-down'}
                size={15}
                color={colors.primary}
              />
            </Pressable>
          ) : null}
        </View>

        {backAuthenticity ? (
          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <IconBadge
                name="card-outline"
                tone={verdictTone(backAuthenticity.verdict)}
              />
              <View style={styles.cardHeaderText}>
                <Text style={styles.cardTitle}>Back side authenticity</Text>
                <Text style={styles.cardSubtitle}>
                  {backAuthenticity.verdict} · {backScore}% confidence
                </Text>
              </View>
              <View
                style={[
                  styles.verdictPill,
                  { backgroundColor: verdictSoft(backAuthenticity.verdict) },
                ]}
              >
                <Text
                  style={[
                    styles.verdictText,
                    { color: verdictColor(backAuthenticity.verdict) },
                  ]}
                >
                  {backAuthenticity.verdict}
                </Text>
              </View>
            </View>

            <ProgressBar
              value={backScore}
              tone={verdictTone(backAuthenticity.verdict)}
            />

            {backChecks.length === 0 ? (
              <Text style={styles.cardNote}>No back-side checks were reported.</Text>
            ) : backProblemChecks.length > 0 ? (
              <View style={styles.checkList}>
                {backProblemChecks.map((check) => (
                  <CheckRow key={check.id} check={check} />
                ))}
              </View>
            ) : (
              <View style={styles.allPassedRow}>
                <Ionicons name="checkmark-circle" size={18} color={colors.success} />
                <Text style={styles.allPassedText}>
                  Back side passed all {backChecks.length} checks.
                </Text>
              </View>
            )}
          </View>
        ) : null}

        {isSimulated ? (
          <InlineMessage
            tone="warning"
            title="Development face engine"
            message="Face matching is simulated in this build. Do not use this result in production."
            style={styles.simulated}
          />
        ) : null}

        <View style={styles.card}>
          <Pressable
            onPress={() => setShowTech((value) => !value)}
            accessibilityRole="button"
            style={styles.cardHeader}
          >
            <IconBadge name="code-slash-outline" tone="muted" />
            <View style={styles.cardHeaderText}>
              <Text style={styles.cardTitle}>Technical details</Text>
              <Text style={styles.cardSubtitle}>Signature and delivery</Text>
            </View>
            <Ionicons
              name={showTech ? 'chevron-up' : 'chevron-down'}
              size={18}
              color={colors.faint}
            />
          </Pressable>

          {showTech ? (
            <View style={styles.techBody}>
              <TechRow label="Signed at" value={formatDate(result.signed_at)} />
              <TechRow label="Signature" value={result.signature} mono />
              <TechRow label="Forwarded" value={streamed ? 'Yes' : 'No'} />
              {streamError ? <TechRow label="Stream error" value={streamError} /> : null}
            </View>
          ) : null}
        </View>

        <View style={styles.actions}>
          <Button
            label={isVerified ? 'Done' : 'Try again'}
            icon={isVerified ? 'checkmark' : 'refresh'}
            onPress={isVerified ? done : restart}
          />
          <Button
            label={isVerified ? 'Verify another document' : 'Back to home'}
            variant="ghost"
            onPress={isVerified ? restart : done}
          />
        </View>

        <View style={styles.footer}>
          <Ionicons name="lock-closed-outline" size={12} color={colors.faint} />
          <Text style={styles.footerText}>Secured with HMAC-SHA256</Text>
        </View>
      </ScrollView>
    </PageContainer>
  );
}

function StatCard({
  icon,
  label,
  value,
  tone,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  value: string;
  tone: 'success' | 'warning' | 'danger' | 'primary';
}) {
  const palette = {
    success: { bg: colors.successSoft, fg: colors.success },
    warning: { bg: colors.warningSoft, fg: colors.warning },
    danger: { bg: colors.dangerSoft, fg: colors.danger },
    primary: { bg: colors.primarySoft, fg: colors.primaryDark },
  }[tone];

  return (
    <View style={styles.statCard}>
      <View style={[styles.statIcon, { backgroundColor: palette.bg }]}>
        <Ionicons name={icon} size={16} color={palette.fg} />
      </View>
      <Text style={[styles.statValue, { color: palette.fg }]}>{value}</Text>
      <Text style={styles.statLabel} numberOfLines={1} adjustsFontSizeToFit>
        {label}
      </Text>
    </View>
  );
}

function Detail({
  label,
  value,
  full,
}: {
  label: string;
  value?: string | null;
  full?: boolean;
}) {
  return (
    <View style={[styles.detail, full && styles.detailFull]}>
      <Text style={styles.detailLabel}>{label}</Text>
      <Text
        style={styles.detailValue}
        numberOfLines={full ? 2 : 1}
        ellipsizeMode="middle"
      >
        {value || '—'}
      </Text>
    </View>
  );
}

const CHECK_TONE: Record<
  CheckStatus,
  { bg: string; fg: string; icon: keyof typeof Ionicons.glyphMap }
> = {
  pass: { bg: colors.successSoft, fg: colors.success, icon: 'checkmark' },
  warn: { bg: colors.warningSoft, fg: colors.warning, icon: 'alert' },
  fail: { bg: colors.dangerSoft, fg: colors.danger, icon: 'close' },
};

function CheckRow({ check }: { check: AuthenticityCheck }) {
  const tone = CHECK_TONE[check.status];

  return (
    <View style={styles.checkRow}>
      <View style={[styles.checkIcon, { backgroundColor: tone.bg }]}>
        <Ionicons name={tone.icon} size={13} color={tone.fg} />
      </View>
      <View style={styles.checkBody}>
        <Text style={styles.checkLabel}>{check.label}</Text>
        <Text style={styles.checkDetail}>{check.detail}</Text>
      </View>
    </View>
  );
}

function TechRow({
  label,
  value,
  mono,
}: {
  label: string;
  value: string;
  mono?: boolean;
}) {
  return (
    <View style={styles.techRow}>
      <Text style={styles.techLabel}>{label}</Text>
      <Text
        style={[styles.techValue, mono && styles.techMono]}
        numberOfLines={mono ? 3 : 2}
        ellipsizeMode="middle"
      >
        {value}
      </Text>
    </View>
  );
}

function ProgressBar({
  value,
  tone,
}: {
  value: number;
  tone: 'success' | 'warning' | 'danger' | 'primary';
}) {
  const color = {
    success: colors.success,
    warning: colors.warning,
    danger: colors.danger,
    primary: colors.primary,
  }[tone];
  const clamped = Math.max(0, Math.min(100, value));

  return (
    <View style={styles.progressTrack}>
      <View style={[styles.progressFill, { flex: clamped, backgroundColor: color }]} />
      <View style={{ flex: 100 - clamped }} />
    </View>
  );
}

function clampPercent(value: number) {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(100, Math.round(value)));
}

function formatDocType(type?: string) {
  if (type === 'ID_CARD') return 'ID card';
  if (type === 'DRIVING_LICENSE') return 'Driving license';
  return type ?? 'Document';
}

function formatDate(seconds: number) {
  if (!seconds) return '—';
  const date = new Date(seconds * 1000);
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  return `${MONTHS[date.getMonth()]} ${date.getDate()}, ${date.getFullYear()} · ${hh}:${mm}`;
}

function formatDateOnly(value?: string | null) {
  if (!value) return '—';
  const [year, month, day] = value.split('-').map(Number);
  if (!year || !month || !day || month < 1 || month > 12) return value;
  return `${MONTHS[month - 1]} ${day}, ${year}`;
}

function verdictTone(verdict: string): 'success' | 'warning' | 'danger' {
  if (verdict === 'AUTHENTIC') return 'success';
  if (verdict === 'SUSPECT') return 'warning';
  return 'danger';
}

function verdictSoft(verdict: string) {
  if (verdict === 'AUTHENTIC') return colors.successSoft;
  if (verdict === 'SUSPECT') return colors.warningSoft;
  return colors.dangerSoft;
}

function verdictColor(verdict: string) {
  if (verdict === 'AUTHENTIC') return colors.success;
  if (verdict === 'SUSPECT') return colors.warning;
  return colors.danger;
}

function severityRank(status: CheckStatus) {
  if (status === 'fail') return 0;
  if (status === 'warn') return 1;
  return 2;
}

const styles = StyleSheet.create({
  content: {
    padding: spacing.xl,
    paddingBottom: spacing['3xl'],
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.lg,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  brandMark: {
    width: 30,
    height: 30,
    borderRadius: 9,
    backgroundColor: colors.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandText: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.ink,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.pill,
  },
  statusPillSuccess: {
    backgroundColor: colors.successSoft,
  },
  statusPillFail: {
    backgroundColor: colors.dangerSoft,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  statusPillText: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  hero: {
    borderRadius: radius['2xl'],
    padding: spacing['2xl'],
    alignItems: 'center',
    borderWidth: 1,
    marginBottom: spacing.md,
  },
  heroSuccess: {
    backgroundColor: '#ECFDF5',
    borderColor: '#A7F3D0',
  },
  heroFail: {
    backgroundColor: '#FEF2F2',
    borderColor: '#FECACA',
  },
  heroRing: {
    width: 92,
    height: 92,
    borderRadius: 46,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  heroIcon: {
    width: 66,
    height: 66,
    borderRadius: 33,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroEyebrow: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.4,
    marginBottom: spacing.sm,
  },
  heroTitle: {
    fontSize: 26,
    lineHeight: 32,
    fontWeight: '800',
    letterSpacing: -0.5,
    color: colors.ink,
    textAlign: 'center',
  },
  heroSubtitle: {
    marginTop: 6,
    fontSize: 14,
    lineHeight: 20,
    color: colors.muted,
    textAlign: 'center',
    maxWidth: 300,
  },
  heroMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    flexWrap: 'wrap',
    gap: 5,
    marginTop: spacing.lg,
  },
  heroMetaText: {
    fontSize: 11,
    color: colors.muted,
    fontWeight: '500',
  },
  metaDot: {
    width: 3,
    height: 3,
    borderRadius: 1.5,
    backgroundColor: colors.lineStrong,
    marginHorizontal: 2,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.line,
    marginBottom: spacing.md,
    ...shadows.card,
  },
  reasonsCard: {
    backgroundColor: '#FFF7F7',
    borderColor: '#FECACA',
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  cardHeaderText: {
    flex: 1,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.ink,
  },
  cardSubtitle: {
    fontSize: 12,
    color: colors.muted,
    marginTop: 2,
  },
  headerValue: {
    fontSize: 18,
    fontWeight: '800',
  },
  reasonRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    marginTop: 10,
  },
  reasonBullet: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: colors.danger,
    marginTop: 6,
  },
  reasonText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 19,
    color: '#7F1D1D',
  },
  statsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  statCard: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    paddingVertical: 14,
    paddingHorizontal: 10,
    borderWidth: 1,
    borderColor: colors.line,
    alignItems: 'center',
    gap: 6,
    ...shadows.card,
  },
  statIcon: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statValue: {
    fontSize: 20,
    fontWeight: '800',
    letterSpacing: -0.4,
  },
  statLabel: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    color: colors.muted,
    textAlign: 'center',
  },
  detailGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: spacing.md,
  },
  detail: {
    width: '50%',
    paddingVertical: spacing.sm,
    paddingRight: spacing.md,
  },
  detailFull: {
    width: '100%',
  },
  detailLabel: {
    ...typography.label,
    fontSize: 10,
    letterSpacing: 0.8,
    color: colors.faint,
    marginBottom: 3,
  },
  detailValue: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.ink,
  },
  mrzRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: spacing.md,
    paddingTop: spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.line,
  },
  mrzText: {
    fontSize: 12,
    color: colors.muted,
    fontWeight: '500',
  },
  progressTrack: {
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.line,
    overflow: 'hidden',
    flexDirection: 'row',
    marginTop: spacing.md,
  },
  progressFill: {
    height: '100%',
    borderRadius: 3,
  },
  cardNote: {
    fontSize: 12,
    lineHeight: 17,
    color: colors.muted,
    marginTop: spacing.md,
  },
  verdictPill: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: radius.pill,
  },
  verdictText: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  checkList: {
    marginTop: spacing.md,
  },
  checkRow: {
    flexDirection: 'row',
    paddingVertical: spacing.sm,
  },
  checkIcon: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
    marginTop: 1,
  },
  checkBody: {
    flex: 1,
  },
  checkLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.inkSoft,
  },
  checkDetail: {
    fontSize: 12,
    lineHeight: 17,
    color: colors.muted,
    marginTop: 2,
  },
  allPassedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: spacing.md,
    paddingTop: spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.line,
  },
  allPassedText: {
    fontSize: 12,
    color: colors.success,
    fontWeight: '600',
  },
  showAllButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    marginTop: spacing.md,
    paddingVertical: 6,
  },
  showAllText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.primary,
  },
  simulated: {
    marginBottom: spacing.md,
  },
  techBody: {
    marginTop: spacing.md,
  },
  techRow: {
    paddingVertical: spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.line,
  },
  techLabel: {
    ...typography.label,
    fontSize: 10,
    letterSpacing: 0.8,
    color: colors.faint,
    marginBottom: 3,
  },
  techValue: {
    fontSize: 13,
    color: colors.slate,
  },
  techMono: {
    ...typography.mono,
  },
  actions: {
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    marginTop: spacing.md,
  },
  footerText: {
    fontSize: 11,
    color: colors.faint,
  },
});
