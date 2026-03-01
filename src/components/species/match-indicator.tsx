import React from 'react';
import { View, StyleSheet } from 'react-native';
import Animated, {
  useAnimatedStyle,
  withSpring,
} from 'react-native-reanimated';
import { colors, borderRadius } from '@/src/constants/theme';

export interface MatchIndicatorProps {
  score: number; // 0-1
}

const SPRING_CONFIG = {
  damping: 20,
  stiffness: 100,
};

function getBarColor(score: number): string {
  if (score >= 0.7) return colors.forest[500];
  if (score >= 0.4) return colors.amber[500];
  return colors.gray[400];
}

export function MatchIndicator({ score }: MatchIndicatorProps) {
  const barColor = getBarColor(score);

  const animatedStyle = useAnimatedStyle(() => ({
    width: withSpring(`${Math.round(score * 100)}%` as unknown as number, SPRING_CONFIG),
  }));

  return (
    <View style={styles.track}>
      <Animated.View
        style={[styles.fill, { backgroundColor: barColor }, animatedStyle]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    height: 6,
    backgroundColor: colors.gray[100],
    borderRadius: borderRadius.full,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: borderRadius.full,
  },
});
