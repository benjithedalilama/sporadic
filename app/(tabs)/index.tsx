import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, spacing, borderRadius } from '@/src/constants/theme';
import { typography } from '@/src/constants/typography';
import { PressableScale } from '@/src/components/ui/pressable-scale';
import { Card } from '@/src/components/ui/card';

export default function IdentifyScreen() {
  const router = useRouter();

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <View style={styles.content}>
        <View style={styles.hero}>
          <Text style={styles.greeting}>Ready to explore?</Text>
          <Text style={styles.subtitle}>
            Let's identify what you've found
          </Text>
        </View>

        <PressableScale
          onPress={() => router.push('/identify/photo')}
          style={styles.button}
        >
          <Text style={styles.buttonText}>Start Identification</Text>
        </PressableScale>

        <View style={styles.spacer} />

        <Card style={styles.safetyCard}>
          <Text style={styles.safetyTitle}>Safety Reminder</Text>
          <Text style={styles.safetyText}>
            Never eat a wild mushroom based solely on an app identification.
            Always cross-reference with field guides and consult an expert
            before consuming any foraged mushroom.
          </Text>
        </Card>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.cream[50],
  },
  content: {
    flex: 1,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing['3xl'],
  },
  hero: {
    alignItems: 'center',
    marginBottom: spacing['3xl'],
  },
  greeting: {
    ...typography.heading1,
    color: colors.forest[900],
    textAlign: 'center',
    marginBottom: spacing.sm,
  },
  subtitle: {
    ...typography.body,
    color: colors.gray[600],
    textAlign: 'center',
  },
  button: {
    backgroundColor: colors.forest[600],
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.xl,
    borderRadius: borderRadius.lg,
    alignItems: 'center',
  },
  buttonText: {
    ...typography.heading3,
    color: colors.white,
  },
  spacer: {
    flex: 1,
  },
  safetyCard: {
    backgroundColor: colors.amber[50],
    marginBottom: spacing['2xl'],
  },
  safetyTitle: {
    ...typography.captionMedium,
    color: colors.amber[800],
    marginBottom: spacing.xs,
  },
  safetyText: {
    ...typography.caption,
    color: colors.amber[700],
    lineHeight: 20,
  },
});
