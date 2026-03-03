import React, { useState, useEffect } from 'react';
import { View, Text, Image, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import { SafeAreaView } from 'react-native-safe-area-context';
import { PressableScale } from '@/src/components/ui/pressable-scale';
import { useObservation } from '@/src/hooks/use-observation';
import { questions } from '@/src/data/questions';
import { colors, spacing, borderRadius, shadows } from '@/src/constants/theme';
import { typography } from '@/src/constants/typography';

export default function PhotoScreen() {
  const router = useRouter();
  const { startSession, setPhoto, setLocation } = useObservation();
  const [photoUri, setPhotoUri] = useState<string | null>(null);

  useEffect(() => {
    startSession(questions);
    captureLocation();
  }, []);

  const captureLocation = async () => {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') return;
    try {
      const loc = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      setLocation({
        latitude: loc.coords.latitude,
        longitude: loc.coords.longitude,
        altitude: loc.coords.altitude,
        accuracy: loc.coords.accuracy,
      });
    } catch {}
  };

  const takePhoto = async () => {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) return;

    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ['images'],
      quality: 0.8,
      allowsEditing: true,
      aspect: [1, 1],
    });

    if (!result.canceled && result.assets[0]) {
      setPhotoUri(result.assets[0].uri);
    }
  };

  const chooseFromLibrary = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) return;

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.8,
      allowsEditing: true,
      aspect: [1, 1],
    });

    if (!result.canceled && result.assets[0]) {
      setPhotoUri(result.assets[0].uri);
    }
  };

  const handleContinue = () => {
    if (photoUri) {
      setPhoto(photoUri);
    }
    router.push('/identify/observe');
  };

  const handleSkip = () => {
    router.push('/identify/observe');
  };

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <View style={styles.content}>
        {photoUri ? (
          <View style={styles.previewSection}>
            <Image source={{ uri: photoUri }} style={styles.preview} />
            <PressableScale
              onPress={() => setPhotoUri(null)}
              style={styles.retakeButton}
            >
              <Text style={styles.retakeText}>Retake</Text>
            </PressableScale>
          </View>
        ) : (
          <View style={styles.buttonsSection}>
            <PressableScale onPress={takePhoto} style={styles.primaryButton}>
              <Text style={styles.primaryButtonText}>Take Photo</Text>
            </PressableScale>

            <PressableScale
              onPress={chooseFromLibrary}
              style={styles.secondaryButton}
            >
              <Text style={styles.secondaryButtonText}>
                Choose from Library
              </Text>
            </PressableScale>

            <Text style={styles.hint}>
              This photo is for your reference - observations are what matter
              most
            </Text>
          </View>
        )}
      </View>

      <View style={styles.footer}>
        {photoUri && (
          <PressableScale onPress={handleContinue} style={styles.continueButton}>
            <Text style={styles.continueText}>Continue</Text>
          </PressableScale>
        )}

        <PressableScale onPress={handleSkip} style={styles.skipButton}>
          <Text style={styles.skipText}>Skip Photo</Text>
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
  content: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: spacing['3xl'],
  },
  buttonsSection: {
    gap: spacing.lg,
    alignItems: 'center',
  },
  primaryButton: {
    width: '100%',
    backgroundColor: colors.indigo[600],
    borderRadius: borderRadius.lg,
    paddingVertical: spacing.xl,
    alignItems: 'center',
    ...shadows.md,
  },
  primaryButtonText: {
    ...typography.heading3,
    color: colors.white,
  },
  secondaryButton: {
    width: '100%',
    backgroundColor: colors.slate[200],
    borderRadius: borderRadius.lg,
    paddingVertical: spacing.xl,
    alignItems: 'center',
    ...shadows.sm,
  },
  secondaryButtonText: {
    ...typography.heading3,
    color: colors.indigo[900],
  },
  hint: {
    ...typography.caption,
    color: colors.gray[500],
    textAlign: 'center',
    marginTop: spacing.md,
    paddingHorizontal: spacing.xl,
  },
  previewSection: {
    alignItems: 'center',
    gap: spacing.lg,
  },
  preview: {
    width: 280,
    height: 280,
    borderRadius: borderRadius.xl,
    ...shadows.lg,
  },
  retakeButton: {
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.lg,
  },
  retakeText: {
    ...typography.bodyMedium,
    color: colors.indigo[600],
  },
  footer: {
    paddingHorizontal: spacing['3xl'],
    paddingBottom: spacing.xl,
    gap: spacing.md,
    alignItems: 'center',
  },
  continueButton: {
    width: '100%',
    backgroundColor: colors.indigo[600],
    borderRadius: borderRadius.lg,
    paddingVertical: spacing.xl,
    alignItems: 'center',
    ...shadows.md,
  },
  continueText: {
    ...typography.heading3,
    color: colors.white,
  },
  skipButton: {
    padding: spacing.sm,
  },
  skipText: {
    ...typography.caption,
    color: colors.gray[400],
  },
});
