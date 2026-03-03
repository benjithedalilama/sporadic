import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import Animated, {
  useAnimatedStyle,
  withTiming,
  Easing,
} from 'react-native-reanimated';
import { colors, spacing, borderRadius } from '@/src/constants/theme';
import { typography } from '@/src/constants/typography';

export interface SafetyBannerProps {
  message: string;
  visible: boolean;
  onDismiss: () => void;
}

const TIMING_CONFIG = {
  duration: 200,
  easing: Easing.out(Easing.cubic),
};

export function SafetyBanner({ message, visible, onDismiss }: SafetyBannerProps) {
  const animatedStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: withTiming(visible ? 0 : 40, TIMING_CONFIG) },
    ],
    opacity: withTiming(visible ? 1 : 0, TIMING_CONFIG),
  }));

  if (!visible) return null;

  return (
    <Animated.View style={[styles.container, animatedStyle]}>
      <Text style={styles.icon}>{"⚠"}</Text>
      <Text style={styles.message}>{message}</Text>
      <Pressable onPress={onDismiss} style={styles.dismiss} hitSlop={8}>
        <Text style={styles.dismissText}>{"✕"}</Text>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.amber[100],
    borderRadius: borderRadius.md,
    padding: spacing.lg,
    gap: spacing.sm,
  },
  icon: {
    fontSize: 20,
  },
  message: {
    ...typography.caption,
    color: colors.amber[800],
    flex: 1,
  },
  dismiss: {
    padding: spacing.xs,
  },
  dismissText: {
    ...typography.caption,
    color: colors.amber[800],
    fontWeight: '600',
  },
});
