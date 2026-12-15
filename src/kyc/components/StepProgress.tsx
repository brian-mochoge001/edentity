import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors, spacing } from '../theme';

interface StepProgressProps {
  current: number;
  total?: number;
  tone?: 'light' | 'dark';
  showLabel?: boolean;
}

export const StepProgress: React.FC<StepProgressProps> = ({
  current,
  total = 3,
  tone = 'dark',
  showLabel = true,
}) => {
  const activeColor = tone === 'light' ? colors.white : colors.primary;
  const inactiveColor = tone === 'light' ? 'rgba(255,255,255,0.25)' : colors.lineStrong;

  return (
    <View style={styles.wrap}>
      <View style={styles.bars}>
        {Array.from({ length: total }).map((_, index) => {
          const step = index + 1;
          const filled = step <= current;
          return (
            <View
              key={step}
              style={[
                styles.bar,
                { backgroundColor: filled ? activeColor : inactiveColor },
                step === current && styles.activeBar,
              ]}
            />
          );
        })}
      </View>
      {showLabel ? (
        <Text
          style={[
            styles.label,
            { color: tone === 'light' ? 'rgba(255,255,255,0.7)' : colors.muted },
          ]}
        >
          Step {current} of {total}
        </Text>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  bars: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  bar: {
    width: 18,
    height: 4,
    borderRadius: 2,
  },
  activeBar: {
    width: 28,
  },
  label: {
    fontSize: 12,
    fontWeight: '600',
  },
});
