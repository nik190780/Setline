import { router, Stack, useLocalSearchParams } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { useCallback, useRef } from "react";
import { Alert, Pressable, ScrollView, Text, View } from "react-native";
import Swipeable from "react-native-gesture-handler/ReanimatedSwipeable";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Badge from "../../../components/ui/Badge";
import Button from "../../../components/ui/Button";
import Card from "../../../components/ui/Card";
import EmptyState from "../../../components/ui/EmptyState";
import Icon from "../../../components/ui/Icon";
import SwipeReveal from "../../../components/ui/SwipeReveal";
import IconButton from "../../../components/ui/IconButton";
import { DAYS, formatDate, formatDateInline, parseDayParam } from "../../../constants/days";
import {
  deleteExercise,
  getActiveWorkout,
  getDayExercises,
  getLastSetsByName,
  getRecentSessions,
} from "../../../db/queries";
import { useFocusData } from "../../../hooks/useFocusData";
import { haptics } from "../../../lib/haptics";
import { bestSet, formatVolume, formatWeight } from "../../../lib/stats";
import { openWorkout } from "../../../lib/workoutNav";
import { fonts, makeStyles, radius, useHeaderTheme, useInset, useTheme } from "../../../theme";

function ExerciseRow({ exercise, index, isLast, onEdit, onDelete, onHistory }) {
  const styles = useStyles();
  const swipeRef = useRef(null);
  const last = bestSet(exercise.lastSets);

  const confirmDelete = () => {
    haptics.warning();
    Alert.alert("Remove exercise", `Remove ${exercise.name} from this day? Its history is kept.`, [
      { text: "Cancel", style: "cancel", onPress: () => swipeRef.current?.close() },
      { text: "Remove", style: "destructive", onPress: onDelete },
    ]);
  };

  return (
    <Swipeable
      ref={swipeRef}
      friction={2}
      rightThreshold={40}
      renderRightActions={(progress) => (
        <SwipeReveal progress={progress}>
          <Pressable style={styles.deleteAction} onPress={confirmDelete} accessibilityRole="button" accessibilityLabel={`Remove ${exercise.name}`}>
            <Icon name="trash" size={18} color="#FFFFFF" />
            <Text style={styles.deleteText}>Remove</Text>
          </Pressable>
        </SwipeReveal>
      )}
    >
      <Pressable
        onPress={onEdit}
        style={({ pressed }) => [styles.row, !isLast && styles.rowSeam, pressed && styles.rowPressed]}
        accessibilityRole="button"
        accessibilityLabel={`${exercise.name}, ${exercise.target_sets} sets of ${exercise.target_reps}. Edit`}
      >
        <View style={styles.indexPlate}>
          <Text style={styles.indexText}>{index + 1}</Text>
        </View>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={styles.rowTitle} numberOfLines={1}>
            {exercise.name}
          </Text>
          <View style={styles.rowMeta}>
            <Badge label={`${exercise.target_sets} × ${exercise.target_reps}`} />
            <Text style={styles.lastText} numberOfLines={1}>
              {last ? `Last ${formatWeight(last.weight)} lb × ${last.reps}` : "Not logged yet"}
            </Text>
          </View>
        </View>
        <IconButton icon="chart" size={36} tone="line" onPress={onHistory} accessibilityLabel={`${exercise.name} history`} />
      </Pressable>
    </Swipeable>
  );
}

export default function DayScreen() {
  const db = useSQLiteContext();
  const header = useHeaderTheme();
  const inset = useInset();
  const styles = useStyles();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const day = parseDayParam(useLocalSearchParams().day);

  const load = useCallback(async () => {
    const [exercises, sessions, active] = await Promise.all([
      getDayExercises(db, day),
      getRecentSessions(db, day),
      getActiveWorkout(db),
    ]);
    const withLast = await Promise.all(
      exercises.map(async (ex) => ({ ...ex, lastSets: await getLastSetsByName(db, ex.name) }))
    );
    return { exercises: withLast, sessions, active };
  }, [db, day]);
  const { data, error, reload } = useFocusData(load);

  if (day === null) return <Text style={styles.error}>Unknown day.</Text>;

  const addExercise = () => router.push({ pathname: "/exercise-form", params: { day: String(day) } });
  const exercises = data?.exercises ?? [];
  const sessions = data?.sessions ?? [];
  const isActiveHere = data?.active?.day === day;
  const plannedSets = exercises.reduce((n, e) => n + e.target_sets, 0);
  // iPad / wide windows: the native large title can't follow the content column, so the title moves into it.
  const wide = inset > 24;

  const handleDelete = async (id) => {
    try {
      await deleteExercise(db, id);
      reload();
    } catch (e) {
      console.error("Failed to delete exercise", e);
      Alert.alert("Couldn't remove exercise", "Please try again.");
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.ground }}>
      <Stack.Screen options={{ ...header, title: wide ? "" : DAYS[day].toUpperCase(), headerLargeTitle: !wide }} />
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={[styles.container, { paddingHorizontal: inset, paddingBottom: 120 + insets.bottom }]}
      >
        {wide && (
          <Text style={styles.wideTitle} accessibilityRole="header">
            {DAYS[day].toUpperCase()}
          </Text>
        )}
        {error && <Text style={styles.error}>Couldn&apos;t load this day.</Text>}

        {data && exercises.length === 0 && (
          <Card>
            <EmptyState
              icon="moon"
              title="Rest day"
              message={`Add exercises to plan ${DAYS[day]}'s workout. Each one gets target sets and reps.`}
              actionLabel="Add first exercise"
              onAction={addExercise}
            />
          </Card>
        )}

        {exercises.length > 0 && (
          <>
            <Text style={styles.summaryLine}>
              {exercises.length} exercise{exercises.length === 1 ? "" : "s"} · {plannedSets} sets planned ·{" "}
              {sessions[0] ? `last done ${formatDateInline(sessions[0].performed_on)}` : "not done yet"}
            </Text>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle} accessibilityRole="header">
                Program
              </Text>
              <Button title="Add" icon="add" size="sm" variant="ghost" onPress={addExercise} accessibilityLabel="Add exercise" />
            </View>
            <View style={styles.group}>
              {exercises.map((ex, i) => (
                <ExerciseRow
                  key={ex.id}
                  exercise={ex}
                  index={i}
                  isLast={i === exercises.length - 1}
                  onEdit={() =>
                    router.push({ pathname: "/exercise-form", params: { day: String(day), id: String(ex.id) } })
                  }
                  onDelete={() => handleDelete(ex.id)}
                  onHistory={() => router.push({ pathname: "/exercise-history", params: { name: ex.name } })}
                />
              ))}
            </View>
            <Text style={styles.hint}>Tap to edit · swipe left to remove</Text>
          </>
        )}

        {sessions.length > 0 && (
          <>
            <Text style={[styles.sectionTitle, { marginTop: 24, marginBottom: 10 }]} accessibilityRole="header">
              Recent sessions
            </Text>
            <View style={styles.group}>
              {sessions.map((s, i) => (
                <Pressable
                  key={s.id}
                  onPress={() => router.push({ pathname: "/session/[id]", params: { id: String(s.id) } })}
                  style={({ pressed }) => [styles.sessionRow, i < sessions.length - 1 && styles.rowSeam, pressed && styles.rowPressed]}
                  accessibilityRole="button"
                >
                  <View style={styles.doneMark} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.rowTitle}>{formatDate(s.performed_on)}</Text>
                    <Text style={styles.lastText}>
                      {s.exercise_count} exercise{s.exercise_count === 1 ? "" : "s"} · {s.set_count} set{s.set_count === 1 ? "" : "s"} · {formatVolume(s.volume)} lb
                    </Text>
                  </View>
                  <Icon name="chevronRight" size={13} color={colors.ink3} />
                </Pressable>
              ))}
            </View>
          </>
        )}
      </ScrollView>

      {exercises.length > 0 && (
        <View style={[styles.bottomBar, { paddingHorizontal: inset, paddingBottom: insets.bottom + 12 }]}>
          <Button
            title={isActiveHere ? "Resume workout" : "Start workout"}
            icon="play"
            size="lg"
            onPress={() => openWorkout(db, day)}
          />
        </View>
      )}
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  container: { padding: 16, gap: 0 },
  error: { color: c.danger, textAlign: "center", fontWeight: "600", margin: 16 },
  wideTitle: { fontFamily: fonts.display, fontSize: 34, color: c.ink, letterSpacing: 0.5, marginBottom: 12 },
  summaryLine: { fontSize: 15, fontWeight: "600", color: c.ink2, lineHeight: 21 },
  sectionHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 20, marginBottom: 8 },
  sectionTitle: { fontSize: 22, fontWeight: "800", color: c.ink },
  group: { backgroundColor: c.panel, borderRadius: radius.panel, overflow: "hidden" },
  row: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 12, paddingHorizontal: 14, backgroundColor: c.panel },
  rowSeam: { borderBottomWidth: 1, borderBottomColor: c.seam },
  rowPressed: { backgroundColor: c.raised },
  indexPlate: {
    width: 34,
    height: 34,
    borderRadius: 9,
    backgroundColor: c.raised,
    alignItems: "center",
    justifyContent: "center",
  },
  indexText: { fontFamily: fonts.display, fontSize: 17, color: c.ink2 },
  rowTitle: { fontSize: 16, fontWeight: "700", color: c.ink },
  rowMeta: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 5 },
  lastText: { fontSize: 13, fontWeight: "500", color: c.ink2, flexShrink: 1, marginTop: 2 },
  deleteAction: { backgroundColor: c.danger, width: 92, alignItems: "center", justifyContent: "center", gap: 2 },
  deleteText: { color: "#FFFFFF", fontWeight: "700", fontSize: 12 },
  hint: { color: c.ink2, fontSize: 13, textAlign: "center", marginTop: 10 },
  sessionRow: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 12, paddingHorizontal: 14, minHeight: 56 },
  doneMark: { width: 10, height: 10, borderRadius: 3, backgroundColor: c.lit },
  bottomBar: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 16,
    paddingTop: 12,
    backgroundColor: c.ground,
    borderTopWidth: 1,
    borderTopColor: c.seam,
  },
}));
