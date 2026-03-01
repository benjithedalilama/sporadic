import { DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import 'react-native-reanimated';
import { colors } from '@/src/constants/theme';

export { ErrorBoundary } from 'expo-router';

export const unstable_settings = {
  initialRouteName: '(tabs)',
};

SplashScreen.preventAutoHideAsync();

const mushyTheme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    background: colors.cream[50],
    text: colors.forest[900],
    primary: colors.forest[600],
    card: colors.white,
    border: colors.cream[300],
  },
};

export default function RootLayout() {
  const [loaded, error] = useFonts({
    SpaceMono: require('../assets/fonts/SpaceMono-Regular.ttf'),
  });

  useEffect(() => {
    if (error) throw error;
  }, [error]);

  useEffect(() => {
    if (loaded) {
      SplashScreen.hideAsync();
    }
  }, [loaded]);

  if (!loaded) {
    return null;
  }

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <ThemeProvider value={mushyTheme}>
        <Stack>
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen
            name="identify"
            options={{ headerShown: false }}
          />
          <Stack.Screen
            name="species/[id]"
            options={{
              headerStyle: { backgroundColor: colors.cream[50] },
              headerTintColor: colors.forest[900],
              headerTitle: '',
              headerBackTitle: 'Back',
            }}
          />
          <Stack.Screen
            name="journal/[id]"
            options={{
              headerStyle: { backgroundColor: colors.cream[50] },
              headerTintColor: colors.forest[900],
              headerTitle: 'Observation',
              headerBackTitle: 'Journal',
            }}
          />
        </Stack>
      </ThemeProvider>
    </GestureHandlerRootView>
  );
}
