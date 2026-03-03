import React, { useEffect } from 'react';
import { View, Text, ScrollView, StyleSheet } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withSequence,
  withTiming,
  withDelay,
  Easing,
} from 'react-native-reanimated';
import { PressableScale } from '@/src/components/ui/pressable-scale';
import { LinkedText } from '@/src/components/ui/linked-text';
import { EdibilityBadge } from '@/src/components/species/edibility-badge';
import { useObservation } from '@/src/hooks/use-observation';
import { useAiFeedback } from '@/src/hooks/use-ai-feedback';
import { useSpeciesFilter } from '@/src/hooks/use-species-filter';
import { useJournal } from '@/src/hooks/use-journal';
import { getSpeciesById } from '@/src/data/species';
import { formatConflictMessage } from '@/src/lib/matching-engine';
import { colors, spacing, borderRadius, shadows } from '@/src/constants/theme';
import { typography } from '@/src/constants/typography';

function TypingIndicator() {
  const dot1 = useSharedValue(0);
  const dot2 = useSharedValue(0);
  const dot3 = useSharedValue(0);

  useEffect(() => {
    dot1.value = withRepeat(
      withSequence(
        withTiming(-2, { duration: 300, easing: Easing.inOut(Easing.quad) }),
        withTiming(0, { duration: 300, easing: Easing.inOut(Easing.quad) })
      ),
      -1,
      false
    );
    dot2.value = withRepeat(
      withDelay(
        150,
        withSequence(
          withTiming(-2, { duration: 300, easing: Easing.inOut(Easing.quad) }),
          withTiming(0, { duration: 300, easing: Easing.inOut(Easing.quad) })
        )
      ),
      -1,
      false
    );
    dot3.value = withRepeat(
      withDelay(
        300,
        withSequence(
          withTiming(-2, { duration: 300, easing: Easing.inOut(Easing.quad) }),
          withTiming(0, { duration: 300, easing: Easing.inOut(Easing.quad) })
        )
      ),
      -1,
      false
    );
  }, []);

  const style1 = useAnimatedStyle(() => ({
    transform: [{ translateY: dot1.value }],
  }));
  const style2 = useAnimatedStyle(() => ({
    transform: [{ translateY: dot2.value }],
  }));
  const style3 = useAnimatedStyle(() => ({
    transform: [{ translateY: dot3.value }],
  }));

  return (
    <View style={typingStyles.container}>
      <Animated.View style={[typingStyles.dot, style1]} />
      <Animated.View style={[typingStyles.dot, style2]} />
      <Animated.View style={[typingStyles.dot, style3]} />
    </View>
  );
}

const typingStyles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    gap: spacing.xs,
    paddingVertical: spacing.xl,
    justifyContent: 'center',
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.indigo[400],
  },
});

export default function ReviewScreen() {
  const router = useRouter();
  const { speciesId } = useLocalSearchParams<{ speciesId: string }>();
  const { session, setAiFeedback, completeSession, reset } = useObservation();
  const { feedback, loading, isOffline, generateFeedback } = useAiFeedback();
  const matches = useSpeciesFilter(session?.answers ?? []);
  const { save } = useJournal();

  const species = speciesId ? getSpeciesById(speciesId) : undefined;
  const topMatch = matches.find((m) => m.species_id === speciesId);
  const isDeadly = species?.edibility === 'deadly' || species?.edibility === 'toxic';

  const feedbackOpacity = useSharedValue(0);

  useEffect(() => {
    if (species && topMatch && session) {
      generateFeedback(session.answers, topMatch, species, matches);
    }
  }, [species?.id]);

  useEffect(() => {
    if (feedback) {
      feedbackOpacity.value = withTiming(1, { duration: 250, easing: Easing.out(Easing.cubic) });
    }
  }, [feedback]);

  const feedbackAnimStyle = useAnimatedStyle(() => ({
    opacity: feedbackOpacity.value,
  }));

  const handleSave = async () => {
    if (!session) return;
    if (feedback) {
      setAiFeedback(feedback);
    }
    completeSession();
    const updatedSession = useObservation.getState().session;
    if (updatedSession) {
      await save(updatedSession);
    }
    router.replace('/(tabs)');
  };

  const handleNewIdentification = () => {
    reset();
    router.replace('/(tabs)');
  };

  if (!species || !topMatch) {
    return (
      <SafeAreaView style={styles.container} edges={['bottom']}>
        <View style={styles.centered}>
          <Text style={styles.errorText}>Species not found</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Danger banner for deadly/toxic species */}
        {isDeadly && (
          <View style={styles.dangerBanner}>
            <Text style={styles.dangerIcon}>{"💀"}</Text>
            <Text style={styles.dangerText}>
              {species.edibility === 'deadly'
                ? 'This species is DEADLY poisonous. Do not consume under any circumstances.'
                : 'This species is TOXIC. Do not consume.'}
            </Text>
          </View>
        )}

        {/* Species summary card */}
        <View style={styles.speciesCard}>
          <View style={styles.speciesHeader}>
            <View style={styles.speciesNames}>
              <Text style={styles.commonName}>{species.common_name}</Text>
              <Text style={styles.scientificName}>
                {species.scientific_name}
              </Text>
            </View>
            <EdibilityBadge edibility={species.edibility} />
          </View>

          <View style={styles.matchInfo}>
            <Text style={styles.matchScore}>
              {Math.round(topMatch.score * 100)}% match
            </Text>
          </View>

          <View style={styles.featuresSection}>
            <Text style={styles.featuresTitle}>Key Features</Text>
            {species.key_features.map((feature, i) => (
              <View key={i} style={styles.featureRow}>
                <Text style={styles.featureBullet}>{"--"}</Text>
                <Text style={styles.featureText}>{feature}</Text>
              </View>
            ))}
          </View>

          {topMatch.conflicting_traits.length > 0 && (
            <View style={styles.conflictsSection}>
              <Text style={styles.conflictsTitle}>Observations That Differ</Text>
              {topMatch.conflicting_traits.map((conflict, i) => (
                <View key={i} style={styles.featureRow}>
                  <Text style={styles.conflictBullet}>{"--"}</Text>
                  <Text style={styles.conflictText}>
                    {formatConflictMessage(conflict)}
                  </Text>
                </View>
              ))}
            </View>
          )}
        </View>

        {/* AI Feedback panel */}
        <View style={styles.feedbackSection}>
          <View style={styles.feedbackHeader}>
            <Text style={styles.feedbackTitle}>Mentor Feedback</Text>
            {isOffline && (
              <Text style={styles.offlineLabel}>(offline)</Text>
            )}
          </View>

          {loading ? (
            <View style={styles.feedbackBubble}>
              <TypingIndicator />
            </View>
          ) : feedback ? (
            <Animated.View style={[styles.feedbackBubble, feedbackAnimStyle]}>
              <LinkedText text={feedback} style={styles.feedbackText} />
            </Animated.View>
          ) : null}
        </View>

        {/* Safety disclaimer */}
        <View style={styles.disclaimer}>
          <Text style={styles.disclaimerText}>
            Never eat a wild mushroom based solely on app-based identification.
            Always consult an experienced mycologist or your local mushroom club
            before consuming any foraged mushroom.
          </Text>
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <PressableScale onPress={handleSave} style={styles.saveButton}>
          <Text style={styles.saveButtonText}>Save to Journal</Text>
        </PressableScale>

        <PressableScale
          onPress={handleNewIdentification}
          style={styles.newButton}
        >
          <Text style={styles.newButtonText}>Start New Identification</Text>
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
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.xl,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorText: {
    ...typography.body,
    color: colors.gray[500],
  },

  // Danger banner
  dangerBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.danger[800],
    borderRadius: borderRadius.md,
    padding: spacing.lg,
    gap: spacing.sm,
    marginTop: spacing.lg,
  },
  dangerIcon: {
    fontSize: 24,
  },
  dangerText: {
    ...typography.bodyMedium,
    color: colors.white,
    flex: 1,
  },

  // Species card
  speciesCard: {
    backgroundColor: colors.white,
    borderRadius: borderRadius.lg,
    padding: spacing.xl,
    marginTop: spacing.xl,
    gap: spacing.lg,
    ...shadows.md,
  },
  speciesHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  speciesNames: {
    flex: 1,
    gap: 2,
  },
  commonName: {
    ...typography.heading1,
    color: colors.indigo[900],
  },
  scientificName: {
    ...typography.scientific,
    color: colors.gray[600],
  },
  matchInfo: {
    gap: spacing.xs,
  },
  matchScore: {
    ...typography.captionMedium,
    color: colors.indigo[600],
  },
  featuresSection: {
    gap: spacing.sm,
  },
  featuresTitle: {
    ...typography.heading3,
    color: colors.indigo[800],
  },
  conflictsSection: {
    gap: spacing.sm,
    backgroundColor: colors.amber[50],
    borderRadius: borderRadius.md,
    padding: spacing.md,
    borderLeftWidth: 3,
    borderLeftColor: colors.amber[400],
  },
  conflictsTitle: {
    ...typography.heading3,
    color: colors.amber[800],
  },
  conflictBullet: {
    ...typography.body,
    color: colors.amber[500],
  },
  conflictText: {
    ...typography.body,
    color: colors.amber[800],
    flex: 1,
  },
  featureRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    paddingLeft: spacing.xs,
  },
  featureBullet: {
    ...typography.body,
    color: colors.indigo[400],
  },
  featureText: {
    ...typography.body,
    color: colors.gray[700],
    flex: 1,
  },

  // Feedback
  feedbackSection: {
    marginTop: spacing['2xl'],
    gap: spacing.md,
  },
  feedbackHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  feedbackTitle: {
    ...typography.heading2,
    color: colors.indigo[900],
  },
  offlineLabel: {
    ...typography.caption,
    color: colors.gray[400],
  },
  feedbackBubble: {
    backgroundColor: colors.slate[100],
    borderRadius: borderRadius.lg,
    padding: spacing.xl,
    ...shadows.sm,
  },
  feedbackText: {
    ...typography.body,
    color: colors.gray[800],
    lineHeight: 26,
  },

  // Disclaimer
  disclaimer: {
    marginTop: spacing['2xl'],
    padding: spacing.lg,
    backgroundColor: colors.amber[50],
    borderRadius: borderRadius.md,
    borderLeftWidth: 3,
    borderLeftColor: colors.amber[400],
  },
  disclaimerText: {
    ...typography.caption,
    color: colors.amber[800],
    lineHeight: 20,
  },

  // Footer
  footer: {
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.xl,
    paddingTop: spacing.md,
    gap: spacing.md,
    alignItems: 'center',
  },
  saveButton: {
    width: '100%',
    backgroundColor: colors.indigo[600],
    borderRadius: borderRadius.lg,
    paddingVertical: spacing.lg,
    alignItems: 'center',
    ...shadows.md,
  },
  saveButtonText: {
    ...typography.bodyMedium,
    color: colors.white,
  },
  newButton: {
    padding: spacing.sm,
  },
  newButtonText: {
    ...typography.bodyMedium,
    color: colors.indigo[600],
  },
});
