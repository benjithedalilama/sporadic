import React from 'react';
import { View, Text, FlatList, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { PressableScale } from '@/src/components/ui/pressable-scale';
import { SpeciesCard } from '@/src/components/species/species-card';
import { useObservation } from '@/src/hooks/use-observation';
import { useSpeciesFilter } from '@/src/hooks/use-species-filter';
import { useJournal } from '@/src/hooks/use-journal';
import { getSpeciesById } from '@/src/data/species';
import { colors, spacing, borderRadius, shadows } from '@/src/constants/theme';
import { typography } from '@/src/constants/typography';
import type { SpeciesMatch } from '@/src/types/observation';

export default function MatchesScreen() {
  const router = useRouter();
  const { session, setSelectedSpecies, completeSession } = useObservation();
  const matches = useSpeciesFilter(session?.answers ?? []);
  const { save } = useJournal();

  const sortedMatches = [...matches].sort((a, b) => b.score - a.score);

  const handleSpeciesPress = (match: SpeciesMatch) => {
    setSelectedSpecies(match.species_id);
    router.push(`/identify/review?speciesId=${match.species_id}`);
  };

  const handleSave = async () => {
    if (!session) return;
    completeSession();
    const updatedSession = useObservation.getState().session;
    if (updatedSession) {
      await save(updatedSession);
    }
    router.replace('/(tabs)/');
  };

  const renderItem = ({ item }: { item: SpeciesMatch }) => {
    const species = getSpeciesById(item.species_id);
    if (!species) return null;

    return (
      <SpeciesCard
        species={species}
        match={item}
        onPress={() => handleSpeciesPress(item)}
      />
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <FlatList
        data={sortedMatches}
        keyExtractor={(item) => item.species_id}
        renderItem={renderItem}
        contentContainerStyle={styles.list}
        ListHeaderComponent={
          <View style={styles.header}>
            <Text style={styles.title}>Possible Matches</Text>
            <Text style={styles.subtitle}>Based on your observations</Text>
          </View>
        }
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyTitle}>No strong matches</Text>
            <Text style={styles.emptyBody}>
              Try reviewing your observations or adding more details to improve
              matching accuracy.
            </Text>
          </View>
        }
        ItemSeparatorComponent={() => <View style={styles.separator} />}
      />

      <View style={styles.footer}>
        <PressableScale onPress={handleSave} style={styles.saveButton}>
          <Text style={styles.saveButtonText}>Save to Journal</Text>
        </PressableScale>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.cream[50],
  },
  list: {
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.xl,
  },
  header: {
    paddingVertical: spacing['2xl'],
    gap: spacing.xs,
  },
  title: {
    ...typography.heading1,
    color: colors.forest[900],
  },
  subtitle: {
    ...typography.body,
    color: colors.gray[600],
  },
  empty: {
    paddingVertical: spacing['4xl'],
    alignItems: 'center',
    gap: spacing.md,
  },
  emptyTitle: {
    ...typography.heading2,
    color: colors.gray[700],
  },
  emptyBody: {
    ...typography.body,
    color: colors.gray[500],
    textAlign: 'center',
    paddingHorizontal: spacing.xl,
  },
  separator: {
    height: spacing.md,
  },
  footer: {
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.xl,
    paddingTop: spacing.md,
  },
  saveButton: {
    backgroundColor: colors.forest[600],
    borderRadius: borderRadius.lg,
    paddingVertical: spacing.lg,
    alignItems: 'center',
    ...shadows.md,
  },
  saveButtonText: {
    ...typography.bodyMedium,
    color: colors.white,
  },
});
