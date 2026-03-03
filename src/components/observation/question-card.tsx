import React, { useState } from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import Animated, {
  useAnimatedStyle,
  withTiming,
  useSharedValue,
  Easing,
} from 'react-native-reanimated';
import { colors, spacing } from '@/src/constants/theme';
import { typography } from '@/src/constants/typography';
import { SafetyBanner } from '@/src/components/ui/safety-banner';
import { ColorPicker } from '@/src/components/ui/color-picker';
import { OptionGrid } from './option-grid';
import type { Question } from '@/src/types/question';

export interface QuestionCardProps {
  question: Question;
  value: string | string[] | number | [number, number] | boolean | null;
  onChange: (value: string | string[] | number | [number, number] | boolean) => void;
  onSkip: () => void;
}

const TIMING_CONFIG = {
  duration: 200,
  easing: Easing.out(Easing.cubic),
};

export function QuestionCard({ question, value, onChange, onSkip }: QuestionCardProps) {
  const [helpExpanded, setHelpExpanded] = useState(false);
  const [safetyVisible, setSafetyVisible] = useState(!!question.safety_note);
  const helpHeight = useSharedValue(0);

  const helpStyle = useAnimatedStyle(() => ({
    maxHeight: withTiming(helpExpanded ? 200 : 0, TIMING_CONFIG),
    opacity: withTiming(helpExpanded ? 1 : 0, TIMING_CONFIG),
  }));

  const renderInput = () => {
    switch (question.input_type) {
      case 'single_select':
      case 'boolean':
        return (
          <OptionGrid
            options={question.options ?? []}
            selected={typeof value === 'string' ? value : ''}
            onSelect={(v) => onChange(v)}
          />
        );

      case 'multi_select':
        return (
          <OptionGrid
            options={question.options ?? []}
            selected={Array.isArray(value) ? (value as string[]) : []}
            onSelect={(v) => {
              const current = Array.isArray(value) ? (value as string[]) : [];
              const next = current.includes(v)
                ? current.filter((x) => x !== v)
                : [...current, v];
              onChange(next);
            }}
            multiSelect
          />
        );

      case 'color_picker':
        return (
          <ColorPicker
            swatches={question.color_swatches ?? []}
            selectedHex={typeof value === 'string' ? value : null}
            onSelect={(hex) => onChange(hex)}
          />
        );

      default:
        return null;
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.prompt}>{question.prompt}</Text>
        {question.help_text ? (
          <Pressable
            onPress={() => setHelpExpanded(!helpExpanded)}
            style={styles.helpButton}
            hitSlop={8}
          >
            <Text style={styles.helpIcon}>?</Text>
          </Pressable>
        ) : null}
      </View>

      {question.help_text ? (
        <Animated.View style={[styles.helpContainer, helpStyle]}>
          <Text style={styles.helpText}>{question.help_text}</Text>
        </Animated.View>
      ) : null}

      <View style={styles.inputArea}>{renderInput()}</View>

      {question.safety_note ? (
        <SafetyBanner
          message={question.safety_note}
          visible={safetyVisible}
          onDismiss={() => setSafetyVisible(false)}
        />
      ) : null}

      {!question.required && (
        <Pressable onPress={onSkip} style={styles.skipButton}>
          <Text style={styles.skipText}>Skip this question</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.xl,
    paddingVertical: spacing['2xl'],
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  prompt: {
    ...typography.questionPrompt,
    color: colors.forest[900],
    flex: 1,
  },
  helpButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.cream[200],
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  helpIcon: {
    ...typography.captionMedium,
    color: colors.gray[600],
  },
  helpContainer: {
    overflow: 'hidden',
  },
  helpText: {
    ...typography.body,
    color: colors.gray[600],
  },
  inputArea: {
    gap: spacing.md,
  },
  skipButton: {
    alignSelf: 'center',
    padding: spacing.sm,
  },
  skipText: {
    ...typography.caption,
    color: colors.gray[400],
  },
});
