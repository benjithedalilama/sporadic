import React, { useState } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { colors, spacing, borderRadius } from '@/src/constants/theme';
import { typography } from '@/src/constants/typography';
import { PressableScale } from './pressable-scale';
import { ColorWheel } from './color-wheel';

export interface ColorSwatch {
  hex: string;
  label: string;
}

export interface ColorPickerProps {
  swatches: ColorSwatch[];
  selectedHex: string | null;
  onSelect: (hex: string) => void;
}

const SWATCH_SIZE = 48;
const RING_SIZE = SWATCH_SIZE + 8;

export function ColorPicker({ swatches, selectedHex, onSelect }: ColorPickerProps) {
  const [wheelExpanded, setWheelExpanded] = useState(false);

  return (
    <View style={styles.container}>
      {/* Quick Pick swatches */}
      <Text style={styles.sectionLabel}>Quick Pick</Text>
      <View style={styles.grid}>
        {swatches.map((swatch) => {
          const isSelected = selectedHex === swatch.hex;
          return (
            <View key={swatch.hex} style={styles.swatchWrapper}>
              <PressableScale onPress={() => onSelect(swatch.hex)}>
                <View
                  style={[
                    styles.ring,
                    isSelected && { borderColor: colors.indigo[500] },
                  ]}
                >
                  <View
                    style={[styles.swatch, { backgroundColor: swatch.hex }]}
                  />
                </View>
              </PressableScale>
              <Text style={styles.label} numberOfLines={1}>
                {swatch.label}
              </Text>
            </View>
          );
        })}
      </View>

      {/* Fine-Tune toggle */}
      <PressableScale onPress={() => setWheelExpanded((v) => !v)}>
        <View style={styles.toggleRow}>
          <Text style={styles.toggleText}>Fine-Tune Color</Text>
          <Text style={styles.chevron}>{wheelExpanded ? '\u25B2' : '\u25BC'}</Text>
        </View>
      </PressableScale>

      {/* Color Wheel */}
      {wheelExpanded && (
        <ColorWheel selectedHex={selectedHex} onSelect={onSelect} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.md,
  },
  sectionLabel: {
    ...typography.label,
    color: colors.gray[500],
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.lg,
  },
  swatchWrapper: {
    alignItems: 'center',
    gap: spacing.xs,
  },
  ring: {
    width: RING_SIZE,
    height: RING_SIZE,
    borderRadius: borderRadius.full,
    borderWidth: 3,
    borderColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  swatch: {
    width: SWATCH_SIZE,
    height: SWATCH_SIZE,
    borderRadius: borderRadius.full,
    borderWidth: 1,
    borderColor: colors.gray[200],
  },
  label: {
    ...typography.label,
    color: colors.gray[600],
    fontSize: 10,
    maxWidth: RING_SIZE,
    textAlign: 'center',
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.xs,
  },
  toggleText: {
    ...typography.captionMedium,
    color: colors.indigo[600],
  },
  chevron: {
    fontSize: 10,
    color: colors.indigo[600],
  },
});
