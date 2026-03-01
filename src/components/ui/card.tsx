import React from 'react';
import { View, ViewStyle, StyleSheet } from 'react-native';
import { colors, spacing, borderRadius, shadows } from '@/src/constants/theme';
import { PressableScale, PressableScaleProps } from './pressable-scale';

export interface CardProps {
  children: React.ReactNode;
  variant?: 'default' | 'danger';
  onPress?: PressableScaleProps['onPress'];
  style?: ViewStyle;
}

export function Card({ children, variant = 'default', onPress, style }: CardProps) {
  const cardStyle: ViewStyle[] = [
    styles.base,
    variant === 'danger' && styles.danger,
    style,
  ].filter(Boolean) as ViewStyle[];

  if (onPress) {
    return (
      <PressableScale onPress={onPress} style={cardStyle}>
        {children}
      </PressableScale>
    );
  }

  return <View style={cardStyle}>{children}</View>;
}

const styles = StyleSheet.create({
  base: {
    backgroundColor: colors.cream[50],
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
    ...shadows.md,
  },
  danger: {
    borderLeftWidth: 4,
    borderLeftColor: colors.danger[800],
  },
});
