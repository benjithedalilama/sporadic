import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { colors, spacing, borderRadius, edibility as edibilityColors } from '@/src/constants/theme';
import type { Edibility } from '@/src/types/species';

export interface EdibilityBadgeProps {
  edibility: Edibility;
}

const LABELS: Record<Edibility, string> = {
  choice: 'Choice',
  edible: 'Edible',
  caution: 'Caution',
  toxic: 'Toxic',
  deadly: 'Deadly',
};

export function EdibilityBadge({ edibility }: EdibilityBadgeProps) {
  const bgColor = edibilityColors[edibility];

  return (
    <View style={[styles.badge, { backgroundColor: bgColor }]}>
      <Text style={styles.text}>{LABELS[edibility]}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.full,
    alignSelf: 'flex-start',
  },
  text: {
    color: colors.white,
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
});
