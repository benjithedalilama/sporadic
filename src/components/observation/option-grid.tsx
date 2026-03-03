import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { colors, spacing, borderRadius } from '@/src/constants/theme';
import { typography } from '@/src/constants/typography';
import { PressableScale } from '@/src/components/ui/pressable-scale';
import type { QuestionOption } from '@/src/types/question';

export interface OptionGridProps {
  options: QuestionOption[];
  selected: string | string[];
  onSelect: (value: string) => void;
  multiSelect?: boolean;
}

export function OptionGrid({ options, selected, onSelect, multiSelect = false }: OptionGridProps) {
  const selectedSet = new Set(
    Array.isArray(selected) ? selected : selected ? [selected] : []
  );

  return (
    <View style={styles.grid}>
      {options.map((option) => {
        const isSelected = selectedSet.has(option.value);
        return (
          <PressableScale
            key={option.id}
            onPress={() => onSelect(option.value)}
            style={[styles.option, isSelected && styles.optionSelected]}
          >
            <Text
              style={[styles.label, isSelected && styles.labelSelected]}
            >
              {option.label}
            </Text>
            {multiSelect && (
              <View style={[styles.check, isSelected && styles.checkSelected]}>
                {isSelected && <Text style={styles.checkMark}>{"✓"}</Text>}
              </View>
            )}
          </PressableScale>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  option: {
    flexBasis: '47%',
    flexGrow: 1,
    minHeight: 56,
    backgroundColor: colors.slate[100],
    borderRadius: borderRadius.md,
    borderWidth: 2,
    borderColor: colors.slate[300],
    padding: spacing.lg,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: spacing.sm,
  },
  optionSelected: {
    borderColor: colors.indigo[500],
    backgroundColor: colors.indigo[50],
  },
  label: {
    ...typography.bodyMedium,
    color: colors.gray[800],
    flex: 1,
    textAlign: 'center',
  },
  labelSelected: {
    color: colors.indigo[800],
  },
  check: {
    width: 22,
    height: 22,
    borderRadius: borderRadius.sm,
    borderWidth: 2,
    borderColor: colors.gray[300],
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkSelected: {
    backgroundColor: colors.indigo[500],
    borderColor: colors.indigo[500],
  },
  checkMark: {
    color: colors.white,
    fontSize: 14,
    fontWeight: '700',
  },
});
