import { Pressable, Text, View } from "react-native";
import Animated, { FadeInDown, FadeOutDown } from "react-native-reanimated";
import { formatClock } from "../../lib/stats";
import { makeStyles, radius, useTheme } from "../../theme";
import Digits from "../ui/Digits";
import Icon from "../ui/Icon";
import LightTrack from "../ui/LightTrack";

// Floating rest clock: recovery runs cold, its line drains as the rest runs out.
export default function RestTimerBar({ timer, bottomInset = 0, sideInset = 12 }) {
  const styles = useStyles();
  const { colors } = useTheme();
  if (!timer.active && !timer.justFinished) return null;

  if (timer.justFinished) {
    return (
      <Animated.View
        key="done"
        entering={FadeInDown.duration(180)}
        exiting={FadeOutDown.duration(160)}
        style={[styles.wrap, { bottom: bottomInset + 12, left: sideInset, right: sideInset }]}
        pointerEvents="none"
        accessibilityLiveRegion="polite"
      >
        <View style={[styles.bar, styles.barDone]}>
          <Icon name="bolt" size={18} color={colors.onLine} />
          <Text style={styles.doneText}>Rest over. Next set.</Text>
        </View>
      </Animated.View>
    );
  }

  return (
    <Animated.View
      key="rest"
      entering={FadeInDown.duration(180)}
      exiting={FadeOutDown.duration(160)}
      style={[styles.wrap, { bottom: bottomInset + 12, left: sideInset, right: sideInset }]}
    >
      <View style={styles.bar}>
        <LightTrack
          progress={timer.progress}
          color={colors.cold}
          height={3}
          duration={260}
          linear
          style={styles.track}
          accessibilityLabel="Rest remaining"
        />
        <View style={styles.content}>
          <View style={{ flex: 1 }} accessible accessibilityLabel={`Rest, ${formatClock(timer.remaining)} left`}>
            <Digits value={formatClock(timer.remaining)} size={34} color={colors.ink} />
            <Text style={styles.label}>Rest</Text>
          </View>
          <Pressable
            onPress={() => timer.adjust(-15)}
            style={({ pressed }) => [styles.pill, pressed && styles.pillPressed]}
            accessibilityRole="button"
            accessibilityLabel="Rest 15 seconds less"
          >
            <Text style={styles.pillText}>−15</Text>
          </Pressable>
          <Pressable
            onPress={() => timer.adjust(15)}
            style={({ pressed }) => [styles.pill, pressed && styles.pillPressed]}
            accessibilityRole="button"
            accessibilityLabel="Rest 15 seconds more"
          >
            <Text style={styles.pillText}>+15</Text>
          </Pressable>
          <Pressable
            onPress={timer.skip}
            style={({ pressed }) => [styles.pill, styles.skip, pressed && { opacity: 0.85 }]}
            accessibilityRole="button"
            accessibilityLabel="Skip rest"
          >
            <Text style={[styles.pillText, { color: colors.onCold }]}>Skip</Text>
          </Pressable>
        </View>
      </View>
    </Animated.View>
  );
}

const useStyles = makeStyles((c) => ({
  wrap: { position: "absolute", left: 12, right: 12 },
  bar: {
    backgroundColor: c.panel,
    borderRadius: radius.panel + 4,
    borderWidth: 1,
    borderColor: c.seam,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOpacity: 0.28,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
  },
  track: { borderRadius: 0 },
  content: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 16, paddingVertical: 12 },
  label: { color: c.coldText, fontSize: 13, fontWeight: "800", marginTop: -2 },
  pill: {
    backgroundColor: c.raised,
    minWidth: 52,
    height: 44,
    paddingHorizontal: 10,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
  },
  pillPressed: { backgroundColor: c.seam },
  pillText: { color: c.ink, fontWeight: "800", fontSize: 15, fontVariant: ["tabular-nums"] },
  skip: { backgroundColor: c.cold },
  barDone: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 18,
    backgroundColor: c.line,
    borderColor: c.line,
  },
  doneText: { color: c.onLine, fontWeight: "800", fontSize: 17 },
}));
