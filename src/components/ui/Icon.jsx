import { Ionicons } from "@expo/vector-icons";
import { SymbolView } from "expo-symbols";
import { Platform } from "react-native";

// One icon vocabulary: SF Symbols on iOS, Ionicons as the fallback elsewhere.
const ICONS = {
  week: ["calendar", "calendar"],
  history: ["clock", "time"],
  progress: ["chart.xyaxis.line", "stats-chart"],
  play: ["play.fill", "play"],
  check: ["checkmark", "checkmark"],
  checkCircle: ["checkmark.circle.fill", "checkmark-circle"],
  add: ["plus", "add"],
  minus: ["minus", "remove"],
  chevronRight: ["chevron.right", "chevron-forward"],
  chevronLeft: ["chevron.left", "chevron-back"],
  chevronDown: ["chevron.down", "chevron-down"],
  trash: ["trash", "trash-outline"],
  barbell: ["dumbbell", "barbell-outline"],
  trophy: ["trophy.fill", "trophy"],
  sparkles: ["sparkles", "sparkles"],
  clear: ["xmark.circle.fill", "close-circle"],
  info: ["info.circle", "information-circle-outline"],
  trendUp: ["arrow.up.right", "trending-up"],
  trendDown: ["arrow.down.right", "trending-down"],
  steady: ["arrow.right", "arrow-forward"],
  calendar: ["calendar", "calendar-outline"],
  pastDate: ["clock.arrow.circlepath", "time-outline"],
  bolt: ["bolt.fill", "flash"],
  chart: ["chart.xyaxis.line", "stats-chart"],
  moon: ["moon.zzz", "moon-outline"],
  timer: ["timer", "timer-outline"],
};

export default function Icon({ name, size = 20, color, weight = "semibold", style }) {
  const [sf, ion] = ICONS[name] ?? ICONS.info;
  const fallback = <Ionicons name={ion} size={size} color={color} style={style} />;
  if (Platform.OS !== "ios") return fallback;
  return (
    <SymbolView
      name={sf}
      size={size}
      tintColor={color}
      weight={weight}
      resizeMode="scaleAspectFit"
      style={[{ width: size, height: size }, style]}
      fallback={fallback}
    />
  );
}
