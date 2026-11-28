import { Pressable, Text, View } from "react-native";
import { makeStyles, radius, useTheme } from "../../theme";
import Digits from "../ui/Digits";
import Icon from "../ui/Icon";
import LightTrack from "../ui/LightTrack";
import SetRow from "./SetRow";

// One exercise in the active workout. `focusSetId` is the next set to do (if it's in here).
// A finished exercise steps back so the one you're on carries the light.
export default function ExerciseCard({
  entry,
  focusSetId,
  onUpdateSet,
  onToggleDone,
  onAddSet,
  onRemoveSet,
  onOpenHistory,
}) {
  const styles = useStyles();
  const { colors } = useTheme();
  const done = entry.sets.filter((s) => s.done).length;
  const total = entry.sets.length;
  const allDone = done === total && done > 0;

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <Pressable
          onPress={onOpenHistory}
          style={{ flex: 1 }}
          hitSlop={6}
          accessibilityRole="button"
          accessibilityLabel={`${entry.name}, target ${entry.targetSets} by ${entry.targetReps}. Open history`}
        >
          <View style={styles.titleRow}>
            <Text style={styles.title} numberOfLines={1}>
              {entry.name}
            </Text>
            <Icon name="chevronRight" size={12} color={colors.ink3} />
          </View>
          <Text style={styles.subtitle}>
            Target {entry.targetSets} × {entry.targetReps}
          </Text>
        </Pressable>
        <View style={styles.count} accessible accessibilityLabel={`${done} of ${total} sets done`}>
          <Digits value={`${done}/${total}`} size={20} color={allDone ? colors.ink : colors.ink2} />
        </View>
      </View>
      <LightTrack
        progress={total ? done / total : 0}
        color={allDone ? colors.lit : colors.line}
        style={styles.track}
        height={2}
      />

      <View style={[styles.columns, allDone && styles.stepBack]}>
        <Text style={[styles.col, { width: 26 }]} numberOfLines={1} maxFontSizeMultiplier={1.2} adjustsFontSizeToFit>
          SET
        </Text>
        <Text style={[styles.col, { width: 54 }]} numberOfLines={1} maxFontSizeMultiplier={1.2} adjustsFontSizeToFit>
          PREV
        </Text>
        <Text style={[styles.col, { flex: 1.2 }]} numberOfLines={1} maxFontSizeMultiplier={1.2}>
          LB
        </Text>
        <Text style={[styles.col, { flex: 1 }]} numberOfLines={1} maxFontSizeMultiplier={1.2}>
          REPS
        </Text>
        <View style={{ width: 44 }} />
      </View>

      <View style={[styles.sets, allDone && styles.stepBack]}>
        {entry.sets.map((set, i) => (
          <SetRow
            key={set.id}
            set={set}
            index={i}
            focused={set.id === focusSetId}
            previous={entry.previous[i] ?? entry.previous[entry.previous.length - 1]}
            canRemove={entry.sets.length > 1}
            onChange={(patch) => onUpdateSet(set.id, patch)}
            onToggleDone={(value) => onToggleDone(set.id, value)}
            onRemove={() => onRemoveSet(set.id)}
          />
        ))}
      </View>

      <Pressable
        onPress={onAddSet}
        style={({ pressed }) => [styles.addSet, pressed && { backgroundColor: colors.raised }]}
        accessibilityRole="button"
        accessibilityLabel={`Add a set to ${entry.name}`}
      >
        <Icon name="add" size={14} color={colors.lineText} weight="bold" />
        <Text style={styles.addSetText}>Add set</Text>
      </Pressable>
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  card: { backgroundColor: c.panel, borderRadius: radius.panel, paddingBottom: 6, overflow: "hidden" },
  header: { flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 16, paddingTop: 14, paddingBottom: 10 },
  titleRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  title: { fontSize: 18, fontWeight: "800", color: c.ink, flexShrink: 1 },
  subtitle: { fontSize: 13, fontWeight: "600", color: c.ink2, marginTop: 2 },
  count: { minWidth: 48, alignItems: "flex-end" },
  track: { marginHorizontal: 16, marginBottom: 10 },
  columns: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 16, paddingBottom: 4 },
  col: { fontSize: 11, fontWeight: "800", color: c.ink2, textAlign: "center", letterSpacing: 0.6 },
  sets: { gap: 2 },
  stepBack: { opacity: 0.62 },
  addSet: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    marginTop: 4,
    marginHorizontal: 6,
    minHeight: 44,
    borderRadius: 12,
  },
  addSetText: { color: c.lineText, fontWeight: "700", fontSize: 15 },
}));
