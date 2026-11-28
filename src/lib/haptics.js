import * as Haptics from "expo-haptics";
import { Platform } from "react-native";

// Fire-and-forget haptics that never throw (web / unsupported devices just do nothing).
const run = (fn) => {
  if (Platform.OS === "web") return;
  fn().catch(() => {});
};

export const haptics = {
  selection: () => run(() => Haptics.selectionAsync()),
  light: () => run(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)),
  medium: () => run(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium)),
  success: () => run(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)),
  warning: () => run(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning)),
};
