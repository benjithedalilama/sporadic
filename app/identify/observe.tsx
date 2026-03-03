import React, { useCallback, useEffect, useRef } from 'react';
import { View, Text, ScrollView, StyleSheet, useWindowDimensions, Pressable } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  runOnJS,
  Easing,
} from 'react-native-reanimated';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import * as Haptics from 'expo-haptics';
import { ProgressBar } from '@/src/components/ui/progress-bar';
import { QuestionCard } from '@/src/components/observation/question-card';
import { PressableScale } from '@/src/components/ui/pressable-scale';
import { useObservation } from '@/src/hooks/use-observation';
import { useSpeciesFilter } from '@/src/hooks/use-species-filter';
import { colors, spacing, borderRadius, shadows } from '@/src/constants/theme';
import { typography } from '@/src/constants/typography';
import type { QuestionOption } from '@/src/types/question';

const TIMING_CONFIG = {
  duration: 200,
  easing: Easing.out(Easing.cubic),
};

const SWIPE_THRESHOLD = 80;

export default function ObserveScreen() {
  const router = useRouter();
  const { width: screenWidth } = useWindowDimensions();
  const {
    session,
    currentQuestionIndex,
    activeQuestions,
    answerQuestion,
    skipQuestion,
    goNext,
    goPrevious,
  } = useObservation();

  // Silently compute matches as answers change
  useSpeciesFilter(session?.answers ?? []);

  const translateX = useSharedValue(0);
  const cardOpacity = useSharedValue(1);
  const direction = useRef<'forward' | 'backward'>('forward');
  const autoAdvanceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const currentQuestion = activeQuestions[currentQuestionIndex];
  const currentAnswer = session?.answers.find(
    (a) => a.question_id === currentQuestion?.id
  );
  const isLastQuestion = currentQuestionIndex === activeQuestions.length - 1;
  const isFirstQuestion = currentQuestionIndex === 0;
  const answeredCount = session?.answers.filter((a) => !a.skipped).length ?? 0;

  // Animate card entrance when question index changes
  useEffect(() => {
    const enterFrom = direction.current === 'forward' ? screenWidth : -screenWidth;
    translateX.value = enterFrom;
    cardOpacity.value = 0;
    translateX.value = withTiming(0, TIMING_CONFIG);
    cardOpacity.value = withTiming(1, TIMING_CONFIG);
  }, [currentQuestionIndex]);

  // Cleanup auto-advance timer
  useEffect(() => {
    return () => {
      if (autoAdvanceTimer.current) {
        clearTimeout(autoAdvanceTimer.current);
      }
    };
  }, []);

  const animateAndNavigate = useCallback(
    (dir: 'forward' | 'backward') => {
      direction.current = dir;
      const exitTo = dir === 'forward' ? -screenWidth : screenWidth;
      translateX.value = withTiming(exitTo, TIMING_CONFIG);
      cardOpacity.value = withTiming(0, { duration: 150, easing: Easing.out(Easing.cubic) });

      setTimeout(() => {
        if (dir === 'forward') {
          if (isLastQuestion) {
            router.push('/identify/matches');
          } else {
            goNext();
          }
        } else {
          goPrevious();
        }
      }, 150);
    },
    [isLastQuestion, goNext, goPrevious, router, screenWidth]
  );

  const handleAnswer = useCallback(
    (value: string | string[] | number | [number, number] | boolean) => {
      if (!currentQuestion) return;
      answerQuestion(currentQuestion.id, value);

      // Auto-advance for single-answer questions after brief delay
      if (
        currentQuestion.input_type === 'single_select' ||
        currentQuestion.input_type === 'boolean' ||
        currentQuestion.input_type === 'range_slider'
      ) {
        if (autoAdvanceTimer.current) {
          clearTimeout(autoAdvanceTimer.current);
        }
        autoAdvanceTimer.current = setTimeout(() => {
          if (isLastQuestion) {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
          }
          animateAndNavigate('forward');
        }, 300);
      }
    },
    [currentQuestion, answerQuestion, isLastQuestion, animateAndNavigate]
  );

  const handleSkip = useCallback(() => {
    if (!currentQuestion) return;
    skipQuestion(currentQuestion.id);
    animateAndNavigate('forward');
  }, [currentQuestion, skipQuestion, animateAndNavigate]);

  const handleNext = useCallback(() => {
    if (isLastQuestion) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }
    animateAndNavigate('forward');
  }, [isLastQuestion, animateAndNavigate]);

  const handleBack = useCallback(() => {
    animateAndNavigate('backward');
  }, [animateAndNavigate]);

  // Swipe gesture
  const panGesture = Gesture.Pan()
    .onUpdate((e) => {
      translateX.value = e.translationX;
      cardOpacity.value = 1 - Math.abs(e.translationX) / (screenWidth * 0.8);
    })
    .onEnd((e) => {
      if (e.translationX < -SWIPE_THRESHOLD && !isLastQuestion) {
        runOnJS(animateAndNavigate)('forward');
      } else if (e.translationX > SWIPE_THRESHOLD && !isFirstQuestion) {
        runOnJS(animateAndNavigate)('backward');
      } else if (e.translationX < -SWIPE_THRESHOLD && isLastQuestion) {
        // Swipe left on last question goes to matches
        runOnJS(animateAndNavigate)('forward');
      } else {
        translateX.value = withTiming(0, TIMING_CONFIG);
        cardOpacity.value = withTiming(1, TIMING_CONFIG);
      }
    });

  const animatedCardStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.value }],
    opacity: cardOpacity.value,
  }));

  if (!currentQuestion || !session) {
    return (
      <SafeAreaView style={styles.container} edges={['bottom']}>
        <View style={styles.emptyState}>
          <Text style={styles.emptyText}>Loading questions...</Text>
        </View>
      </SafeAreaView>
    );
  }

  // Build options for boolean questions
  const booleanOptions: QuestionOption[] = [
    { id: 'true', label: 'Yes', value: 'true' },
    { id: 'false', label: 'No', value: 'false' },
  ];

  // Build options for range_slider as tappable size cards
  const sizeOptions: QuestionOption[] = [
    { id: 'size_1_3', label: '1-3 cm', value: '2' },
    { id: 'size_3_6', label: '3-6 cm', value: '4.5' },
    { id: 'size_6_10', label: '6-10 cm', value: '8' },
    { id: 'size_10_15', label: '10-15 cm', value: '12.5' },
    { id: 'size_15_30', label: '15-30 cm', value: '22.5' },
  ];

  // Prepare the question for the card - handle boolean and range_slider
  const displayQuestion = { ...currentQuestion };
  if (currentQuestion.input_type === 'boolean') {
    displayQuestion.input_type = 'single_select';
    displayQuestion.options = booleanOptions;
  } else if (currentQuestion.input_type === 'range_slider') {
    displayQuestion.input_type = 'single_select';
    displayQuestion.options = sizeOptions;
  }

  // Resolve current value for display
  let displayValue = currentAnswer?.value ?? null;
  if (currentQuestion.input_type === 'boolean' && typeof displayValue === 'boolean') {
    displayValue = displayValue ? 'true' : 'false';
  } else if (currentQuestion.input_type === 'range_slider' && typeof displayValue === 'number') {
    displayValue = String(displayValue);
  }

  const handleCardChange = (val: string | string[] | number | [number, number] | boolean) => {
    if (currentQuestion.input_type === 'boolean') {
      handleAnswer(val === 'true');
    } else if (currentQuestion.input_type === 'range_slider') {
      handleAnswer(parseFloat(val as string));
    } else {
      handleAnswer(val);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <View style={styles.progressWrapper}>
        <ProgressBar
          total={activeQuestions.length}
          completed={answeredCount}
          current={currentQuestionIndex}
        />
        <Text style={styles.counter}>
          {currentQuestionIndex + 1} of {activeQuestions.length}
        </Text>
      </View>

      <GestureDetector gesture={panGesture}>
        <Animated.View style={[styles.cardWrapper, animatedCardStyle]}>
          <ScrollView
            contentContainerStyle={styles.cardScroll}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            <QuestionCard
              question={displayQuestion}
              value={displayValue}
              onChange={handleCardChange}
              onSkip={handleSkip}
            />
          </ScrollView>
        </Animated.View>
      </GestureDetector>

      <View style={styles.navigation}>
        {!isFirstQuestion ? (
          <PressableScale onPress={handleBack} style={styles.navButton}>
            <Text style={styles.navButtonText}>Back</Text>
          </PressableScale>
        ) : (
          <View style={styles.navButtonPlaceholder} />
        )}

        <PressableScale
          onPress={handleNext}
          style={[styles.navButton, styles.navButtonPrimary]}
        >
          <Text style={styles.navButtonPrimaryText}>
            {isLastQuestion ? 'See Results' : 'Next'}
          </Text>
        </PressableScale>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.slate[50],
  },
  progressWrapper: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.md,
    gap: spacing.xs,
  },
  counter: {
    ...typography.caption,
    color: colors.gray[500],
    textAlign: 'center',
  },
  cardWrapper: {
    flex: 1,
    paddingHorizontal: spacing['3xl'],
  },
  cardScroll: {
    flexGrow: 1,
    justifyContent: 'center',
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyText: {
    ...typography.body,
    color: colors.gray[500],
  },
  navigation: {
    flexDirection: 'row',
    paddingHorizontal: spacing['3xl'],
    paddingBottom: spacing.xl,
    gap: spacing.md,
  },
  navButton: {
    flex: 1,
    backgroundColor: colors.slate[200],
    borderRadius: borderRadius.lg,
    paddingVertical: spacing.lg,
    alignItems: 'center',
    ...shadows.sm,
  },
  navButtonPrimary: {
    backgroundColor: colors.indigo[600],
  },
  navButtonPlaceholder: {
    flex: 1,
  },
  navButtonText: {
    ...typography.bodyMedium,
    color: colors.indigo[900],
  },
  navButtonPrimaryText: {
    ...typography.bodyMedium,
    color: colors.white,
  },
});
