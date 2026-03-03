import React from 'react';
import { View, Text, FlatList, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, spacing } from '@/src/constants/theme';
import { typography } from '@/src/constants/typography';
import { Card } from '@/src/components/ui/card';
import { EdibilityBadge } from '@/src/components/species/edibility-badge';
import { getAllSpecies } from '@/src/data/species';
import type { Species } from '@/src/types/species';

const species = getAllSpecies();

function SpeciesListItem({
  item,
  onPress,
}: {
  item: Species;
  onPress: () => void;
}) {
  return (
    <Card onPress={onPress} style={styles.card}>
      <View style={styles.cardHeader}>
        <View style={styles.nameBlock}>
          <Text style={styles.commonName}>{item.common_name}</Text>
          <Text style={styles.scientificName}>{item.scientific_name}</Text>
        </View>
        <EdibilityBadge edibility={item.edibility} />
      </View>
      {item.key_features.length > 0 && (
        <Text style={styles.features} numberOfLines={2}>
          {item.key_features.slice(0, 3).join(' \u2022 ')}
        </Text>
      )}
    </Card>
  );
}

export default function LearnScreen() {
  const router = useRouter();

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <FlatList
        data={species}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <SpeciesListItem
            item={item}
            onPress={() => router.push(`/species/${item.id}`)}
          />
        )}
        ListHeaderComponent={
          <Text style={styles.header}>Species Guide</Text>
        }
        contentContainerStyle={styles.list}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.slate[50],
  },
  list: {
    padding: spacing.lg,
  },
  header: {
    ...typography.heading1,
    color: colors.indigo[900],
    marginBottom: spacing.xl,
  },
  card: {
    marginBottom: spacing.md,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  nameBlock: {
    flex: 1,
    gap: 2,
  },
  commonName: {
    ...typography.heading3,
    color: colors.indigo[900],
  },
  scientificName: {
    ...typography.scientific,
    color: colors.gray[600],
  },
  features: {
    ...typography.caption,
    color: colors.gray[600],
    marginTop: spacing.sm,
  },
});
