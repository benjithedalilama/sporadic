import { Stack } from 'expo-router';
import { colors } from '@/src/constants/theme';

export default function IdentifyLayout() {
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: colors.cream[50] },
        headerTintColor: colors.forest[900],
        headerBackTitle: 'Back',
        headerShadowVisible: false,
        contentStyle: { backgroundColor: colors.cream[50] },
      }}
    >
      <Stack.Screen
        name="photo"
        options={{ headerTitle: 'Capture' }}
      />
      <Stack.Screen
        name="observe"
        options={{ headerTitle: 'Observe', gestureEnabled: false }}
      />
      <Stack.Screen
        name="matches"
        options={{ headerTitle: 'Results' }}
      />
      <Stack.Screen
        name="review"
        options={{ headerTitle: 'Review' }}
      />
    </Stack>
  );
}
