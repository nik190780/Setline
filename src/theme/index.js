import { DarkTheme, DefaultTheme } from "expo-router/react-navigation";
import { useMemo } from "react";
import { Platform, StyleSheet, useColorScheme, useWindowDimensions } from "react-native";
import { palettes } from "./colors";

export function useTheme() {
  const scheme = useColorScheme() === "dark" ? "dark" : "light";
  return { scheme, colors: palettes[scheme] };
}

// Usage: const useStyles = makeStyles((c) => ({ ... })); then const styles = useStyles();
export function makeStyles(factory) {
  const cache = {};
  return function useStyles() {
    const { scheme, colors } = useTheme();
    return useMemo(() => {
      if (!cache[scheme]) cache[scheme] = StyleSheet.create(factory(colors));
      return cache[scheme];
    }, [scheme, colors]);
  };
}

// Header colours for a pushed screen. Each screen applies these through its own <Stack.Screen>
// so the native header repaints when the appearance changes while the screen is open.
export function useHeaderTheme() {
  const { colors } = useTheme();
  return useMemo(
    () => ({
      headerStyle: { backgroundColor: colors.ground },
      headerTintColor: colors.lineText,
      headerTitleStyle: { color: colors.ink, fontWeight: "700" },
      headerLargeTitleStyle: { fontFamily: fonts.display, color: colors.ink },
      contentStyle: { backgroundColor: colors.ground },
    }),
    [colors]
  );
}

// Chakra Petch carries day names and display numerals; SF Pro (the system face) carries the UI.
export const fonts = {
  display: "ChakraPetch_700Bold",
  displayMedium: "ChakraPetch_600SemiBold",
  // Resets nested text (units inside a numeral) back to the system face.
  ui: Platform.select({ ios: "System", android: "sans-serif", default: "System" }),
};

export const radius = { panel: 14, control: 12, small: 8 };

// Horizontal inset that keeps content in a readable column (max 680pt) on iPad and wide windows.
export const CONTENT_MAX = 680;
export function useInset(min = 16) {
  const { width } = useWindowDimensions();
  return Math.max(min, (width - CONTENT_MAX) / 2);
}

// Theme for React Navigation (headers, screen backgrounds).
export function navigationTheme(scheme) {
  const base = scheme === "dark" ? DarkTheme : DefaultTheme;
  const c = palettes[scheme];
  return {
    ...base,
    colors: {
      ...base.colors,
      primary: c.lineText,
      background: c.ground,
      card: c.ground,
      text: c.ink,
      border: c.seam,
      notification: c.line,
    },
  };
}
