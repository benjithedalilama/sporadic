import React, { useMemo, useEffect, useState, useCallback } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  runOnJS,
} from 'react-native-reanimated';
import { colors, spacing, borderRadius, shadows } from '@/src/constants/theme';
import { hslToHex, hexToHsl, getAngleFromPosition } from '@/src/lib/color-utils';

const RING_DIAMETER = 200;
const RING_RADIUS = RING_DIAMETER / 2;
const RING_THICKNESS = 28;
const SEGMENT_COUNT = 72;
const FIXED_SATURATION = 0.7;
const SLIDER_WIDTH = 200;
const SLIDER_HEIGHT = 24;
const THUMB_SIZE = 28;
const PREVIEW_SIZE = 56;

interface ColorWheelProps {
  selectedHex: string | null;
  onSelect: (hex: string) => void;
}

/** Generate the 72 hue ring segments. Each is a small rect rotated around the center. */
function RingSegments() {
  const segments = useMemo(() => {
    const segs = [];
    const angleStep = 360 / SEGMENT_COUNT;
    for (let i = 0; i < SEGMENT_COUNT; i++) {
      const hue = i * angleStep;
      const bg = hslToHex(hue, FIXED_SATURATION, 0.5);
      segs.push(
        <View
          key={i}
          style={[
            styles.segment,
            {
              backgroundColor: bg,
              transform: [
                { rotate: `${hue}deg` },
                { translateY: -(RING_RADIUS - RING_THICKNESS / 2) },
              ],
            },
          ]}
        />,
      );
    }
    return segs;
  }, []);
  return <>{segments}</>;
}

export function ColorWheel({ selectedHex, onSelect }: ColorWheelProps) {
  const [currentHue, setCurrentHue] = useState(0);
  const [currentLightness, setCurrentLightness] = useState(0.5);
  const [displayHex, setDisplayHex] = useState(
    selectedHex ?? hslToHex(0, FIXED_SATURATION, 0.5),
  );
  const sliderX = useSharedValue(SLIDER_WIDTH * 0.5);

  // Sync from external selectedHex prop
  useEffect(() => {
    if (!selectedHex) return;
    const hsl = hexToHsl(selectedHex);
    setCurrentHue(hsl.h);
    const l = Math.max(0.1, Math.min(0.9, hsl.l));
    setCurrentLightness(l);
    sliderX.value = l * SLIDER_WIDTH;
    setDisplayHex(selectedHex);
  }, [selectedHex]);

  const handleRingTouch = useCallback(
    (x: number, y: number) => {
      const angle = getAngleFromPosition(x, y, RING_RADIUS, RING_RADIUS);
      const hex = hslToHex(angle, FIXED_SATURATION, currentLightness);
      setCurrentHue(angle);
      setDisplayHex(hex);
      onSelect(hex);
    },
    [currentLightness, onSelect],
  );

  const handleSliderTouch = useCallback(
    (x: number) => {
      const clamped = Math.max(0, Math.min(SLIDER_WIDTH, x));
      const l = Math.max(0.1, Math.min(0.9, clamped / SLIDER_WIDTH));
      const hex = hslToHex(currentHue, FIXED_SATURATION, l);
      setCurrentLightness(l);
      sliderX.value = clamped;
      setDisplayHex(hex);
      onSelect(hex);
    },
    [currentHue, onSelect],
  );

  // Ring pan gesture — run all computation on JS thread
  const ringGesture = Gesture.Pan()
    .onBegin((e) => {
      runOnJS(handleRingTouch)(e.x, e.y);
    })
    .onUpdate((e) => {
      runOnJS(handleRingTouch)(e.x, e.y);
    })
    .hitSlop({ top: 10, bottom: 10, left: 10, right: 10 });

  // Slider pan gesture — run all computation on JS thread
  const sliderGesture = Gesture.Pan()
    .onBegin((e) => {
      runOnJS(handleSliderTouch)(e.x);
    })
    .onUpdate((e) => {
      runOnJS(handleSliderTouch)(e.x);
    })
    .hitSlop({ top: 10, bottom: 10, left: 10, right: 10 });

  const thumbAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: sliderX.value - THUMB_SIZE / 2 }],
  }));

  return (
    <View style={styles.container}>
      {/* Hue ring */}
      <GestureDetector gesture={ringGesture}>
        <Animated.View style={styles.ringContainer}>
          <RingSegments />
          {/* Center preview */}
          <View style={[styles.preview, { backgroundColor: displayHex }]}>
            <Text style={styles.previewText}>
              {displayHex.toUpperCase()}
            </Text>
          </View>
        </Animated.View>
      </GestureDetector>

      {/* Lightness slider */}
      <View style={styles.sliderSection}>
        <Text style={styles.sliderLabel}>Lightness</Text>
        <GestureDetector gesture={sliderGesture}>
          <Animated.View style={styles.sliderTrack}>
            {/* Gradient approximation using 10 segments */}
            <View style={styles.sliderGradient}>
              {Array.from({ length: 10 }, (_, i) => {
                const l = (i + 0.5) / 10;
                return (
                  <View
                    key={i}
                    style={{
                      flex: 1,
                      backgroundColor: hslToHex(currentHue, FIXED_SATURATION, l),
                    }}
                  />
                );
              })}
            </View>
            <Animated.View style={[styles.thumb, thumbAnimatedStyle]} />
          </Animated.View>
        </GestureDetector>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    gap: spacing.lg,
    paddingVertical: spacing.md,
  },
  ringContainer: {
    width: RING_DIAMETER,
    height: RING_DIAMETER,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segment: {
    position: 'absolute',
    width: 12,
    height: RING_THICKNESS,
    left: RING_RADIUS - 6,
    top: RING_RADIUS - RING_THICKNESS / 2,
    transformOrigin: '50% 50%',
  },
  preview: {
    width: PREVIEW_SIZE,
    height: PREVIEW_SIZE,
    borderRadius: borderRadius.full,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: colors.white,
    ...shadows.md,
  },
  previewText: {
    fontSize: 9,
    fontWeight: '700',
    color: colors.white,
    textShadowColor: 'rgba(0,0,0,0.5)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  sliderSection: {
    alignItems: 'center',
    gap: spacing.xs,
  },
  sliderLabel: {
    fontSize: 12,
    fontWeight: '500',
    color: colors.gray[500],
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  sliderTrack: {
    width: SLIDER_WIDTH,
    height: SLIDER_HEIGHT,
    borderRadius: borderRadius.full,
    overflow: 'hidden',
    justifyContent: 'center',
  },
  sliderGradient: {
    ...StyleSheet.absoluteFillObject,
    flexDirection: 'row',
    borderRadius: borderRadius.full,
    overflow: 'hidden',
  },
  thumb: {
    position: 'absolute',
    width: THUMB_SIZE,
    height: THUMB_SIZE,
    borderRadius: borderRadius.full,
    backgroundColor: colors.white,
    borderWidth: 2,
    borderColor: colors.gray[300],
    ...shadows.sm,
  },
});
