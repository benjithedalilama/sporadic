import React from 'react';
import { Pressable, PressableProps } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  Easing,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

const TIMING_CONFIG = {
  duration: 100,
  easing: Easing.out(Easing.quad),
};

export interface PressableScaleProps extends PressableProps {
  children: React.ReactNode;
}

export function PressableScale({ children, onPressIn, onPressOut, ...props }: PressableScaleProps) {
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <AnimatedPressable
      {...props}
      style={[animatedStyle, props.style]}
      onPressIn={(e) => {
        scale.value = withTiming(0.97, TIMING_CONFIG);
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        onPressIn?.(e);
      }}
      onPressOut={(e) => {
        scale.value = withTiming(1, TIMING_CONFIG);
        onPressOut?.(e);
      }}
    >
      {children}
    </AnimatedPressable>
  );
}
