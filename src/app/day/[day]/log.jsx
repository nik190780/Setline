import { router, useLocalSearchParams } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { useEffect, useState } from "react";
import { ActivityIndicator, Alert, KeyboardAvoidingView, Platform, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Button from "../../../components/ui/Button";
import Digits from "../../../components/ui/Digits";
import EmptyState from "../../../components/ui/EmptyState";
import IconButton from "../../../components/ui/IconButton";
import LightTrack from "../../../components/ui/LightTrack";
import DatePickerField from "../../../components/workout/DatePickerField";
import ExerciseCard from "../../../components/workout/ExerciseCard";
import RestTimerBar from "../../../components/workout/RestTimerBar";
import { DAYS, parseDayParam } from "../../../constants/days";
import { getSetting, setSetting } from "../../../db/queries";
import { countSets, useActiveWorkout } from "../../../hooks/useActiveWorkout";
import { useNow } from "../../../hooks/useNow";
import { useRestTimer } from "../../../hooks/useRestTimer";
import { haptics } from "../../../lib/haptics";
import { formatClock } from "../../../lib/stats";
import { fonts, makeStyles, useInset, useTheme } from "../../../theme";

// The first set not yet done, in workout order: where the light sits.
function findFocus(workout) {
  for (const e of workout?.entries ?? []) {
    const s = e.sets.find((x) => !x.done);
    if (s) return { entryId: e.id, setId: s.id };
  }
  return null;
}

export default function ActiveWorkoutScreen() {
  const db = useSQLiteContext();
  const styles = useStyles();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const inset = useInset(12);
  const day = parseDayParam(useLocalSearchParams().day);
  const { workout, error, updateSet, addSet, removeSet, setPerformedOn, finish, discard, flush } =
    useActiveWorkout(db, day);
  const timer = useRestTimer(db);
  const now = useNow(1000, !!workout);
  const [saving, setSaving] = useState(false);
  const [hintSeen, setHintSeen] = useState(true);

  const { done, total, pending } = countSets(workout);
  const focus = findFocus(workout);
  const startedAt = workout?.startedAt;

  const hide = async () => {
    await flush();
    router.back();
  };

  const confirmDiscard = () => {
    haptics.warning();
    Alert.alert("Discard workout?", "Nothing from this workout will be saved.", [
      { text: "Keep going", style: "cancel" },
      {
        text: "Discard",
        style: "destructive",
        onPress: async () => {
          await discard();
          router.back();
        },
      },
    ]);
  };

  const doFinish = async () => {
    setSaving(true);
    try {
      const id = await finish();
      haptics.success();
      router.replace({ pathname: "/session/[id]", params: { id: String(id), finished: "1" } });
    } catch (e) {
      setSaving(false);
      haptics.warning();
      Alert.alert("Couldn't finish workout", `${e.message} Your sets are still here; try Finish again.`);
    }
  };

  const handleFinish = () => {
    if (done === 0) {
      haptics.warning();
      Alert.alert("No sets logged yet", "Tick each set as you finish it, then tap Finish.");
      return;
    }
    if (pending > 0) {
      Alert.alert(
        "Finish workout?",
        `${pending} unticked set${pending === 1 ? "" : "s"} won't be saved.`,
        [
          { text: "Keep going", style: "cancel" },
          { text: "Finish", onPress: doFinish },
        ]
      );
      return;
    }
    doFinish();
  };

  const toggleDone = (entryId, setId, value) => {
    updateSet(entryId, setId, { done: value });
    if (value) timer.start();
  };

  const complete = total > 0 && done === total;

  // The "prefilled from last time" hint shows once: until dismissed or the first set is ticked.
  useEffect(() => {
    getSetting(db, "prefill_hint_seen", "0")
      .then((v) => setHintSeen(v === "1"))
      .catch(() => {});
  }, [db]);
  useEffect(() => {
    if (done > 0 && !hintSeen) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- one-off flag flip when the first set is ticked
      setHintSeen(true);
      setSetting(db, "prefill_hint_seen", "1").catch(() => {});
    }
  }, [done, hintSeen, db]);
  const dismissHint = () => {
    setHintSeen(true);
    setSetting(db, "prefill_hint_seen", "1").catch(() => {});
  };

  return (
    <View style={styles.screen}>
      <View style={[styles.header, { paddingTop: insets.top + 6 }]}>
        <IconButton icon="chevronDown" onPress={hide} accessibilityLabel="Hide workout (it keeps running)" />
        <View style={styles.headerCenter}>
          <Text style={styles.headerTitle} numberOfLines={1}>
            {day !== null ? DAYS[day].toUpperCase() : "WORKOUT"}
          </Text>
          {startedAt ? (
            <Digits
              value={formatClock((now - startedAt) / 1000)}
              size={15}
              color={colors.ink2}
              roll={false}
              accessibilityLabel={`Elapsed ${formatClock((now - startedAt) / 1000)}`}
            />
          ) : (
            <Text style={styles.headerTime}> </Text>
          )}
        </View>
        <Button
          title="Finish"
          size="sm"
          variant={complete ? "primary" : "secondary"}
          onPress={handleFinish}
          loading={saving}
          disabled={!workout || total === 0}
          style={styles.finishBtn}
        />
      </View>
      <LightTrack
        progress={total ? done / total : 0}
        color={complete ? colors.lit : colors.line}
        nub={total > 0}
        height={3}
        style={styles.progress}
        accessibilityLabel={`${done} of ${total} sets done`}
      />
      {workout && <DatePickerField value={workout.performedOn} onChange={setPerformedOn} />}

      {error && <Text style={styles.error}>{error}</Text>}
      {!workout && !error && <ActivityIndicator style={{ marginTop: 40 }} color={colors.line} />}

      {workout && workout.entries.length === 0 && (
        <EmptyState
          icon="barbell"
          title="No exercises planned"
          message={`Add exercises to ${DAYS[day]} first, then start the workout.`}
          actionLabel="Back to program"
          onAction={() => router.back()}
        />
      )}

      {workout && workout.entries.length > 0 && (
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
          <ScrollView
            contentContainerStyle={[styles.content, { paddingHorizontal: inset, paddingBottom: insets.bottom + 132 }]}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
          >
            {!hintSeen && (
              <View style={styles.tip}>
                <Text style={styles.tipText}>Prefilled from last time. Adjust, then tick.</Text>
                <Button title="Got it" size="sm" variant="ghost" onPress={dismissHint} style={styles.tipButton} />
              </View>
            )}

            {workout.entries.map((entry) => (
              <ExerciseCard
                key={entry.id}
                entry={entry}
                focusSetId={focus?.entryId === entry.id ? focus.setId : null}
                onUpdateSet={(setId, patch) => updateSet(entry.id, setId, patch)}
                onToggleDone={(setId, value) => toggleDone(entry.id, setId, value)}
                onAddSet={() => addSet(entry.id)}
                onRemoveSet={(setId) => removeSet(entry.id, setId)}
                onOpenHistory={() => router.push({ pathname: "/exercise-history", params: { name: entry.name } })}
              />
            ))}

            {complete && (
              <Button title="Finish workout" icon="check" size="lg" onPress={handleFinish} loading={saving} />
            )}
            <Button title="Discard workout" variant="danger" icon="trash" onPress={confirmDiscard} />
          </ScrollView>
        </KeyboardAvoidingView>
      )}

      <RestTimerBar timer={timer} bottomInset={insets.bottom} sideInset={inset} />
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  screen: { flex: 1, backgroundColor: c.ground },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingBottom: 10,
    gap: 10,
    backgroundColor: c.ground,
  },
  headerCenter: { flex: 1, alignItems: "center" },
  headerTitle: { fontFamily: fonts.display, fontSize: 20, color: c.ink, letterSpacing: 0.6 },
  headerTime: { fontSize: 15 },
  finishBtn: { paddingHorizontal: 16 },
  progress: { borderRadius: 0 },
  content: { padding: 12, gap: 12 },
  tip: { flexDirection: "row", alignItems: "center", gap: 8, paddingLeft: 4 },
  tipText: { flex: 1, fontSize: 14, color: c.ink2, lineHeight: 19 },
  tipButton: { paddingHorizontal: 10 },
  error: { color: c.danger, textAlign: "center", fontWeight: "600", margin: 16 },
}));
