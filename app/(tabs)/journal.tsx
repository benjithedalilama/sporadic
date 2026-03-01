import React from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, spacing } from '@/src/constants/theme';
import { typography } from '@/src/constants/typography';
import { Card } from '@/src/components/ui/card';
import { useJournal } from '@/src/hooks/use-journal';
import { getSpeciesById } from '@/src/data/species';
import type { JournalEntry } from '@/src/types/journal';

function formatDate(timestamp: number): string {
  return new Date(timestamp).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function JournalItem({ entry, onPress }: { entry: JournalEntry; onPress: () => void }) {
  const species = entry.session.selected_species_id
    ? getSpeciesById(entry.session.selected_species_id)
    : undefined;

  const matchCount = entry.session.matches.length;
  const hasLocation = !!entry.session.location;

  return (
    <Card style={styles.entryCard} onPress={onPress}>
      <Text style={styles.date}>{formatDate(entry.created_at)}</Text>
      {species ? (
        <>
          <Text style={styles.speciesName}>{species.common_name}</Text>
          <Text style={styles.scientificName}>{species.scientific_name}</Text>
        </>
      ) : (
        <Text style={styles.speciesName}>
          {matchCount > 0
            ? `${matchCount} possible match${matchCount > 1 ? 'es' : ''}`
            : 'No matches found'}
        </Text>
      )}
      {hasLocation && (
        <Text style={styles.locationHint}>Location recorded</Text>
      )}
      {entry.notes && (
        <Text style={styles.notes} numberOfLines={2}>
          {entry.notes}
        </Text>
      )}
    </Card>
  );
}

function EmptyState() {
  return (
    <View style={styles.emptyContainer}>
      <Text style={styles.emptyTitle}>No identifications yet</Text>
      <Text style={styles.emptySubtitle}>
        Your foraging journal will appear here
      </Text>
    </View>
  );
}

export default function JournalScreen() {
  const router = useRouter();
  const { entries, loading, refresh } = useJournal();

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={colors.forest[600]} />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <FlatList
        data={entries}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <JournalItem
            entry={item}
            onPress={() => router.push(`/journal/${item.id}`)}
          />
        )}
        ListEmptyComponent={EmptyState}
        contentContainerStyle={
          entries.length === 0 ? styles.emptyList : styles.list
        }
        refreshing={loading}
        onRefresh={refresh}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.cream[50],
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.cream[50],
  },
  list: {
    padding: spacing.lg,
    gap: spacing.md,
  },
  emptyList: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.xl,
  },
  entryCard: {
    marginBottom: spacing.md,
  },
  date: {
    ...typography.caption,
    color: colors.gray[500],
    marginBottom: spacing.xs,
  },
  speciesName: {
    ...typography.heading3,
    color: colors.forest[900],
  },
  scientificName: {
    ...typography.scientific,
    color: colors.gray[600],
    marginBottom: spacing.xs,
  },
  notes: {
    ...typography.caption,
    color: colors.gray[600],
    marginTop: spacing.sm,
  },
  locationHint: {
    ...typography.caption,
    color: colors.forest[600],
    marginTop: spacing.xs,
  },
  emptyContainer: {
    alignItems: 'center',
    gap: spacing.sm,
  },
  emptyTitle: {
    ...typography.heading2,
    color: colors.forest[900],
  },
  emptySubtitle: {
    ...typography.body,
    color: colors.gray[500],
    textAlign: 'center',
  },
});
