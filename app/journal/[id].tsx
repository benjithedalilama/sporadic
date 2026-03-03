import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, Image, StyleSheet } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Card } from '@/src/components/ui/card';
import { LinkedText } from '@/src/components/ui/linked-text';
import { EdibilityBadge } from '@/src/components/species/edibility-badge';
import { getSpeciesById } from '@/src/data/species';
import { getJournalEntry } from '@/src/lib/storage';
import { questions } from '@/src/data/questions';
import { colors, spacing, borderRadius } from '@/src/constants/theme';
import { typography } from '@/src/constants/typography';
import type { JournalEntry } from '@/src/types/journal';
import type { ObservationAnswer } from '@/src/types/observation';

const QUESTION_LABELS: Record<string, string> = {};
for (const q of questions) {
  QUESTION_LABELS[q.id] = q.prompt;
}

function formatDate(ts: number): string {
  return new Date(ts).toLocaleDateString(undefined, {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatCoord(lat: number, lng: number): string {
  const latDir = lat >= 0 ? 'N' : 'S';
  const lngDir = lng >= 0 ? 'E' : 'W';
  return `${Math.abs(lat).toFixed(5)}° ${latDir}, ${Math.abs(lng).toFixed(5)}° ${lngDir}`;
}

function isColorValue(questionId: string): boolean {
  return ['cap_color', 'gill_color', 'flesh_color', 'spore_print_color'].includes(questionId);
}

function describeColor(hex: string): string {
  // Map common hex values to names (covers our palette swatches)
  const map: Record<string, string> = {
    '#FFFFFF': 'White',
    '#F5F0DC': 'Cream',
    '#FFD700': 'Yellow',
    '#DAA520': 'Golden',
    '#FF8C00': 'Orange',
    '#8B4513': 'Brown',
    '#D2B48C': 'Tan',
    '#808000': 'Olive',
    '#556B2F': 'Green',
    '#A9A9A9': 'Gray',
    '#CD5C5C': 'Red',
    '#7B3F8D': 'Purple',
    '#2B2B2B': 'Black',
    '#FFB347': 'Orange',
    '#FFB6C1': 'Pink',
    '#C97F5A': 'Rust',
    '#6B3FA0': 'Purple-Brown',
  };
  return map[hex.toUpperCase()] || hex;
}

function formatAnswerValue(answer: ObservationAnswer): React.ReactNode {
  const { question_id, value, skipped } = answer;
  if (skipped) return <Text style={styles.skippedText}>Skipped</Text>;

  // Color values: show swatch + description
  if (isColorValue(question_id) && typeof value === 'string') {
    const name = describeColor(value);
    return (
      <View style={styles.colorRow}>
        <View style={[styles.colorSwatch, { backgroundColor: value }]} />
        <Text style={styles.answerText}>{name}</Text>
        <Text style={styles.hexText}>{value}</Text>
      </View>
    );
  }

  // Boolean
  if (typeof value === 'boolean' || value === 'true' || value === 'false') {
    const bool = value === true || value === 'true';
    return <Text style={styles.answerText}>{bool ? 'Yes' : 'No'}</Text>;
  }

  // Array (multi-select)
  if (Array.isArray(value)) {
    return (
      <Text style={styles.answerText}>
        {(value as string[]).map(v => v.replace(/_/g, ' ')).join(', ')}
      </Text>
    );
  }

  // Number (size)
  if (typeof value === 'number') {
    return <Text style={styles.answerText}>{value} cm</Text>;
  }

  // String enum
  if (typeof value === 'string') {
    return <Text style={styles.answerText}>{value.replace(/_/g, ' ')}</Text>;
  }

  return <Text style={styles.answerText}>{String(value)}</Text>;
}

export default function JournalDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [entry, setEntry] = useState<JournalEntry | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const data = await getJournalEntry(id);
      setEntry(data);
      setLoading(false);
    })();
  }, [id]);

  if (loading) {
    return (
      <SafeAreaView style={styles.container} edges={['bottom']}>
        <View style={styles.centered}>
          <Text style={styles.loadingText}>Loading...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!entry) {
    return (
      <SafeAreaView style={styles.container} edges={['bottom']}>
        <View style={styles.centered}>
          <Text style={styles.loadingText}>Entry not found</Text>
        </View>
      </SafeAreaView>
    );
  }

  const { session } = entry;
  const species = session.selected_species_id
    ? getSpeciesById(session.selected_species_id)
    : undefined;
  const answeredQuestions = session.answers.filter(a => !a.skipped);

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Header: species + date */}
        <View style={styles.headerSection}>
          {species ? (
            <View style={styles.speciesRow}>
              <View style={styles.nameBlock}>
                <Text style={styles.commonName}>{species.common_name}</Text>
                <Text style={styles.scientificName}>{species.scientific_name}</Text>
              </View>
              <EdibilityBadge edibility={species.edibility} />
            </View>
          ) : (
            <Text style={styles.commonName}>Unidentified Observation</Text>
          )}
          <Text style={styles.date}>{formatDate(entry.created_at)}</Text>
        </View>

        {/* Photo */}
        {session.photo_uri && (
          <Image source={{ uri: session.photo_uri }} style={styles.photo} />
        )}

        {/* Location */}
        {session.location && (
          <Card style={styles.infoCard}>
            <Text style={styles.infoLabel}>Location</Text>
            <Text style={styles.coordText}>
              {formatCoord(session.location.latitude, session.location.longitude)}
            </Text>
            {session.location.altitude != null && (
              <Text style={styles.altText}>
                Altitude: {Math.round(session.location.altitude)} m
              </Text>
            )}
            {session.location.accuracy != null && (
              <Text style={styles.altText}>
                Accuracy: ~{Math.round(session.location.accuracy)} m
              </Text>
            )}
          </Card>
        )}

        {/* Timing */}
        <Card style={styles.infoCard}>
          <View style={styles.timingRow}>
            <View style={styles.timingItem}>
              <Text style={styles.infoLabel}>Started</Text>
              <Text style={styles.infoValue}>
                {new Date(session.started_at).toLocaleTimeString()}
              </Text>
            </View>
            {session.completed_at && (
              <View style={styles.timingItem}>
                <Text style={styles.infoLabel}>Completed</Text>
                <Text style={styles.infoValue}>
                  {new Date(session.completed_at).toLocaleTimeString()}
                </Text>
              </View>
            )}
          </View>
        </Card>

        {/* Observations */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Observations</Text>
          {session.answers.map((answer) => {
            const label = QUESTION_LABELS[answer.question_id] || answer.question_id;
            return (
              <View key={answer.question_id} style={styles.observationRow}>
                <Text style={styles.questionLabel}>{label}</Text>
                {formatAnswerValue(answer)}
              </View>
            );
          })}
        </View>

        {/* AI Feedback */}
        {session.ai_feedback && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Mentor Feedback</Text>
            <Card style={styles.feedbackCard}>
              <LinkedText text={session.ai_feedback} style={styles.feedbackText} />
            </Card>
          </View>
        )}

        {/* Notes */}
        {entry.notes && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Notes</Text>
            <Text style={styles.notesText}>{entry.notes}</Text>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.slate[50],
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    ...typography.body,
    color: colors.gray[500],
  },
  scrollContent: {
    padding: spacing.xl,
    paddingBottom: spacing['4xl'],
  },
  headerSection: {
    marginBottom: spacing.xl,
    gap: spacing.sm,
  },
  speciesRow: {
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
    ...typography.heading1,
    color: colors.indigo[900],
  },
  scientificName: {
    ...typography.scientific,
    color: colors.gray[600],
    fontSize: 16,
  },
  date: {
    ...typography.caption,
    color: colors.gray[500],
    marginTop: spacing.xs,
  },
  photo: {
    width: '100%',
    height: 250,
    borderRadius: borderRadius.lg,
    marginBottom: spacing.xl,
  },
  infoCard: {
    marginBottom: spacing.md,
  },
  infoLabel: {
    ...typography.label,
    color: colors.gray[500],
    marginBottom: spacing.xs,
  },
  coordText: {
    ...typography.bodyMedium,
    color: colors.indigo[900],
    fontFamily: 'SpaceMono',
  },
  altText: {
    ...typography.caption,
    color: colors.gray[600],
    marginTop: 2,
  },
  timingRow: {
    flexDirection: 'row',
    gap: spacing.xl,
  },
  timingItem: {
    flex: 1,
  },
  infoValue: {
    ...typography.bodyMedium,
    color: colors.indigo[900],
  },
  section: {
    marginTop: spacing.xl,
  },
  sectionTitle: {
    ...typography.heading2,
    color: colors.indigo[900],
    marginBottom: spacing.md,
  },
  observationRow: {
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.slate[200],
  },
  questionLabel: {
    ...typography.captionMedium,
    color: colors.gray[600],
    marginBottom: spacing.xs,
  },
  answerText: {
    ...typography.body,
    color: colors.indigo[900],
    textTransform: 'capitalize',
  },
  skippedText: {
    ...typography.body,
    color: colors.gray[400],
    fontStyle: 'italic',
  },
  colorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  colorSwatch: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.gray[200],
  },
  hexText: {
    ...typography.caption,
    color: colors.gray[400],
    fontFamily: 'SpaceMono',
  },
  feedbackCard: {
    backgroundColor: colors.slate[100],
  },
  feedbackText: {
    ...typography.body,
    color: colors.indigo[900],
    lineHeight: 26,
  },
  notesText: {
    ...typography.body,
    color: colors.gray[700],
  },
});
