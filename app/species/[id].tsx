import React from 'react';
import { View, Text, ScrollView, StyleSheet } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { colors, spacing, borderRadius } from '@/src/constants/theme';
import { typography } from '@/src/constants/typography';
import { Card } from '@/src/components/ui/card';
import { EdibilityBadge } from '@/src/components/species/edibility-badge';
import { getSpeciesById } from '@/src/data/species';
import type { DangerLevel } from '@/src/types/species';

const DANGER_COLORS: Record<DangerLevel, string> = {
  safe: colors.indigo[600],
  caution: colors.amber[500],
  toxic: colors.danger[500],
  deadly: colors.danger[800],
};

const DANGER_LABELS: Record<DangerLevel, string> = {
  safe: 'Safe',
  caution: 'Caution',
  toxic: 'Toxic',
  deadly: 'Deadly',
};

export default function SpeciesDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const species = getSpeciesById(id);

  if (!species) {
    return (
      <View style={styles.notFound}>
        <Text style={styles.notFoundText}>Species not found</Text>
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
    >
      <View style={styles.headerSection}>
        <Text style={styles.commonName}>{species.common_name}</Text>
        <Text style={styles.scientificName}>{species.scientific_name}</Text>
        <EdibilityBadge edibility={species.edibility} />
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Key Features</Text>
        {species.key_features.map((feature, i) => (
          <View key={i} style={styles.bulletRow}>
            <Text style={styles.bullet}>{'\u2022'}</Text>
            <Text style={styles.bulletText}>{feature}</Text>
          </View>
        ))}
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Where to Find</Text>
        <Text style={styles.bodyText}>{species.where}</Text>
      </View>

      <View style={styles.infoRow}>
        <View style={styles.infoCard}>
          <Text style={styles.infoLabel}>Season</Text>
          <Text style={styles.infoValue}>{species.season}</Text>
        </View>
        <View style={styles.infoCard}>
          <Text style={styles.infoLabel}>Region</Text>
          <Text style={styles.infoValue}>{species.region.join(', ')}</Text>
        </View>
      </View>

      {species.notes.length > 0 && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Notes</Text>
          <Text style={styles.bodyText}>{species.notes}</Text>
        </View>
      )}

      {species.lookalikes.length > 0 && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Lookalikes</Text>
          {species.lookalikes.map((lookalike) => {
            const lookalikeSpecies = getSpeciesById(lookalike.species_id);
            return (
              <Card
                key={lookalike.species_id}
                style={styles.lookalikeCard}
                onPress={lookalikeSpecies ? () => router.push(`/species/${lookalike.species_id}`) : undefined}
              >
                <View style={styles.lookalikeHeader}>
                  <Text style={styles.lookalikeName}>
                    {lookalike.common_name}
                  </Text>
                  <View
                    style={[
                      styles.dangerBadge,
                      {
                        backgroundColor:
                          DANGER_COLORS[lookalike.danger_level],
                      },
                    ]}
                  >
                    <Text style={styles.dangerBadgeText}>
                      {DANGER_LABELS[lookalike.danger_level]}
                    </Text>
                  </View>
                </View>
                {lookalike.distinguishing_features.map((feature, i) => (
                  <View key={i} style={styles.bulletRow}>
                    <Text style={styles.bullet}>{'\u2022'}</Text>
                    <Text style={styles.bulletText}>{feature}</Text>
                  </View>
                ))}
                {lookalikeSpecies && (
                  <Text style={styles.viewDetailsText}>View details &gt;</Text>
                )}
              </Card>
            );
          })}
        </View>
      )}

      {species.safety_warnings.length > 0 && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Safety Warnings</Text>
          {species.safety_warnings.map((warning, i) => (
            <Card key={i} style={styles.warningCard}>
              <Text style={styles.warningText}>{warning}</Text>
            </Card>
          ))}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.slate[50],
  },
  content: {
    padding: spacing.xl,
    paddingBottom: spacing['4xl'],
  },
  notFound: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.slate[50],
  },
  notFoundText: {
    ...typography.heading2,
    color: colors.gray[500],
  },
  headerSection: {
    gap: spacing.sm,
    marginBottom: spacing['2xl'],
  },
  commonName: {
    ...typography.heading1,
    color: colors.indigo[900],
  },
  scientificName: {
    ...typography.scientific,
    color: colors.gray[600],
    fontSize: 16,
  },
  section: {
    marginBottom: spacing.xl,
  },
  sectionTitle: {
    ...typography.heading2,
    color: colors.indigo[900],
    marginBottom: spacing.md,
  },
  bodyText: {
    ...typography.body,
    color: colors.gray[700],
  },
  bulletRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginBottom: spacing.xs,
  },
  bullet: {
    ...typography.body,
    color: colors.indigo[600],
    lineHeight: 24,
  },
  bulletText: {
    ...typography.body,
    color: colors.gray[700],
    flex: 1,
  },
  infoRow: {
    flexDirection: 'row',
    gap: spacing.md,
    marginBottom: spacing.xl,
  },
  infoCard: {
    flex: 1,
    backgroundColor: colors.slate[100],
    borderRadius: borderRadius.md,
    padding: spacing.lg,
  },
  infoLabel: {
    ...typography.label,
    color: colors.gray[500],
    marginBottom: spacing.xs,
  },
  infoValue: {
    ...typography.bodyMedium,
    color: colors.indigo[900],
  },
  lookalikeCard: {
    marginBottom: spacing.md,
  },
  lookalikeHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  lookalikeName: {
    ...typography.heading3,
    color: colors.indigo[900],
    flex: 1,
  },
  dangerBadge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.full,
  },
  dangerBadgeText: {
    color: colors.white,
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  viewDetailsText: {
    ...typography.caption,
    color: colors.indigo[600],
    marginTop: spacing.sm,
  },
  warningCard: {
    backgroundColor: colors.amber[50],
    marginBottom: spacing.sm,
  },
  warningText: {
    ...typography.body,
    color: colors.amber[800],
  },
});
