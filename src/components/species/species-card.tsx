import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { colors, spacing } from '@/src/constants/theme';
import { typography } from '@/src/constants/typography';
import { Card } from '@/src/components/ui/card';
import { EdibilityBadge } from './edibility-badge';
import { MatchIndicator } from './match-indicator';
import type { Species } from '@/src/types/species';
import type { SpeciesMatch } from '@/src/types/observation';

export interface SpeciesCardProps {
  species: Species;
  match: SpeciesMatch;
  onPress: () => void;
}

export function SpeciesCard({ species, match, onPress }: SpeciesCardProps) {
  const isDeadly = species.edibility === 'deadly';

  return (
    <Card
      variant={isDeadly ? 'danger' : 'default'}
      onPress={onPress}
    >
      <View style={styles.header}>
        <View style={styles.nameBlock}>
          <View style={styles.titleRow}>
            {isDeadly && <Text style={styles.skull}>{"💀"}</Text>}
            <Text style={styles.commonName}>{species.common_name}</Text>
          </View>
          <Text style={styles.scientificName}>{species.scientific_name}</Text>
        </View>
        <EdibilityBadge edibility={species.edibility} />
      </View>

      <View style={styles.matchSection}>
        <MatchIndicator score={match.score} />
        <Text style={styles.matchScore}>
          {Math.round(match.score * 100)}% match
        </Text>
      </View>

      {match.conflicting_traits.length > 0 && (
        <Text style={styles.conflicts}>
          Conflicts: {match.conflicting_traits.join(', ')}
        </Text>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  nameBlock: {
    flex: 1,
    gap: 2,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  skull: {
    fontSize: 16,
  },
  commonName: {
    ...typography.heading2,
    color: colors.forest[900],
  },
  scientificName: {
    ...typography.scientific,
    color: colors.gray[600],
  },
  matchSection: {
    marginTop: spacing.lg,
    gap: spacing.xs,
  },
  matchScore: {
    ...typography.caption,
    color: colors.gray[600],
  },
  conflicts: {
    ...typography.caption,
    color: colors.amber[700],
    marginTop: spacing.sm,
  },
});
