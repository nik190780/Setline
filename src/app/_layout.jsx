import { ChakraPetch_600SemiBold, ChakraPetch_700Bold, useFonts } from "@expo-google-fonts/chakra-petch";
import { ThemeProvider } from "expo-router/react-navigation";
import { enableLegacyHeaderAppearance, Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { SQLiteProvider } from "expo-sqlite";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { migrate } from "../db/schema";
import { fonts, navigationTheme, useTheme } from "../theme";

// Keep the opaque, theme-coloured headers on iOS 26+ (SDK 58 defaults them to transparent).
enableLegacyHeaderAppearance();

SplashScreen.preventAutoHideAsync().catch(() => {});

export default function RootLayout() {
  const { scheme, colors } = useTheme();
  const ground = colors.ground;
  const ink = colors.ink;
  const [fontsLoaded, fontError] = useFonts({ ChakraPetch_600SemiBold, ChakraPetch_700Bold });
  const ready = fontsLoaded || !!fontError;

  useEffect(() => {
    if (ready) SplashScreen.hideAsync().catch(() => {});
  }, [ready]);

  if (!ready) return null;

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <ThemeProvider value={navigationTheme(scheme)}>
        {/* Screens render only after the database is open and migrated. */}
        <SQLiteProvider databaseName="gym-tracker.db" onInit={migrate}>
          <Stack
            screenOptions={{
              headerShadowVisible: false,
              headerStyle: { backgroundColor: ground },
              headerTintColor: colors.lineText,
              headerTitleStyle: { color: ink, fontWeight: "700" },
              headerLargeTitleShadowVisible: false,
              headerLargeTitleStyle: { fontFamily: fonts.display, color: ink },
              headerBackButtonDisplayMode: "minimal",
              contentStyle: { backgroundColor: ground },
            }}
          >
            <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
            <Stack.Screen name="day/[day]/index" options={{ title: "", headerLargeTitle: true }} />
            <Stack.Screen
              name="day/[day]/log"
              options={{ headerShown: false, presentation: "fullScreenModal", gestureEnabled: false }}
            />
            <Stack.Screen name="session/[id]" options={{ title: "Workout" }} />
            <Stack.Screen name="exercise-form" options={{ presentation: "modal", title: "Exercise" }} />
            <Stack.Screen name="exercise-history" options={{ title: "", headerLargeTitle: true }} />
          </Stack>
        </SQLiteProvider>
        <StatusBar style="auto" />
      </ThemeProvider>
    </GestureHandlerRootView>
  );
}
