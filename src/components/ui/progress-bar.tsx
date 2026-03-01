import React from 'react';
import { View, StyleSheet } from 'react-native';
import { colors, spacing, borderRadius } from '@/src/constants/theme';

export interface ProgressBarProps {
  total: number;
  completed: number;
  current: number;
}

const SEGMENT_HEIGHT = 6;

export function ProgressBar({ total, completed, current }: ProgressBarProps) {
  return (
    <View style={styles.container}>
      {Array.from({ length: total }, (_, i) => {
        const state =
          i < completed
            ? 'completed'
            : i === current
              ? 'current'
              : 'pending';
        return <Segment key={i} state={state} />;
      })}
    </View>
  );
}

function Segment({ state }: { state: 'completed' | 'current' | 'pending' }) {
  return (
    <View style={styles.segment}>
      <View
        style={[
          styles.fill,
          state === 'completed' && styles.fillCompleted,
          state === 'current' && styles.fillCurrent,
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    gap: spacing.xs,
  },
  segment: {
    flex: 1,
    height: SEGMENT_HEIGHT,
    backgroundColor: colors.gray[100],
    borderRadius: borderRadius.full,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: borderRadius.full,
    width: '0%',
  },
  fillCompleted: {
    backgroundColor: colors.forest[400],
    width: '100%',
  },
  fillCurrent: {
    backgroundColor: colors.forest[500],
    width: '50%',
  },
});
