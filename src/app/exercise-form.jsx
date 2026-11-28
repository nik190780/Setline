import { router, Stack, useLocalSearchParams } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { useEffect, useState } from "react";
import { Alert, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import Button from "../components/ui/Button";
import Icon from "../components/ui/Icon";
import Stepper from "../components/ui/Stepper";
import { DAYS, parseDayParam } from "../constants/days";
import {
  addExercise,
  deleteExercise,
  getDayExercises,
  getExercise,
  getKnownExerciseNames,
  updateExercise,
} from "../db/queries";
import { haptics } from "../lib/haptics";
import { makeStyles, radius, useHeaderTheme, useTheme } from "../theme";

function parsePositiveInt(text) {
  const n = Number(String(text).trim());
  return Number.isInteger(n) && n > 0 ? n : null;
}

export default function ExerciseFormScreen() {
  const db = useSQLiteContext();
  const header = useHeaderTheme();
  const styles = useStyles();
  const { colors } = useTheme();
  const params = useLocalSearchParams();
  const day = parseDayParam(params.day);
  const id = params.id ? Number(params.id) : null;
  const isEdit = id !== null;

  const [name, setName] = useState("");
  const [originalName, setOriginalName] = useState("");
  const [sets, setSets] = useState("3");
  const [reps, setReps] = useState("8");
  const [known, setKnown] = useState([]);
  const [error, setError] = useState(null);

  useEffect(() => {
    let isActive = true;
    (async () => {
      try {
        const [names, onDay, ex] = await Promise.all([
          getKnownExerciseNames(db),
          day === null ? [] : getDayExercises(db, day),
          isEdit ? getExercise(db, id) : null,
        ]);
        if (!isActive) return;
        // Suggest names not already on this day.
        const taken = new Set(onDay.map((e) => e.name.toLowerCase()));
        setKnown(names.filter((n) => !taken.has(n.toLowerCase())));
        if (isEdit) {
          if (!ex) return setError("This exercise no longer exists.");
          setName(ex.name);
          setOriginalName(ex.name);
          setSets(String(ex.target_sets));
          setReps(String(ex.target_reps));
        }
      } catch (e) {
        console.error("Failed to load exercise form", e);
        if (isActive) setError("Couldn't load the exercise. Go back and try again.");
      }
    })();
    return () => {
      isActive = false;
    };
  }, [db, day, id, isEdit]);

  const query = name.trim().toLowerCase();
  const suggestions = isEdit
    ? []
    : known.filter((n) => n.toLowerCase().includes(query) && n.toLowerCase() !== query).slice(0, 8);

  async function handleSave() {
    setError(null);
    const trimmed = name.trim();
    const targetSets = parsePositiveInt(sets);
    const targetReps = parsePositiveInt(reps);
    if (!trimmed) return setError("Give the exercise a name.");
    if (!targetSets || !targetReps) return setError("Sets and reps must be whole numbers above 0.");

    try {
      if (isEdit) {
        await updateExercise(db, id, { name: trimmed, targetSets, targetReps });
      } else {
        await addExercise(db, { day, name: trimmed, targetSets, targetReps });
      }
      haptics.success();
      router.back();
    } catch (e) {
      console.error("Failed to save exercise", e);
      setError("Couldn't save the exercise. Try again.");
    }
  }

  function handleDelete() {
    Alert.alert("Remove exercise", `Remove ${name} from this day? Its history is kept.`, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Remove",
        style: "destructive",
        onPress: async () => {
          try {
            await deleteExercise(db, id);
            router.back();
          } catch (e) {
            console.error("Failed to delete exercise", e);
            setError("Couldn't remove the exercise. Try again.");
          }
        },
      },
    ]);
  }

  if (day === null) return <Text style={styles.error}>Unknown day.</Text>;

  const renamed = isEdit && originalName && name.trim().toLowerCase() !== originalName.toLowerCase();

  return (
    <ScrollView
      contentContainerStyle={styles.container}
      keyboardShouldPersistTaps="handled"
      style={{ backgroundColor: colors.ground }}
    >
      <Stack.Screen options={{ ...header, title: isEdit ? "Edit exercise" : `Add to ${DAYS[day]}` }} />

      <Text style={styles.label} nativeID="exerciseLabel">
        Exercise
      </Text>
      <View style={styles.inputWrap}>
        <Icon name="barbell" size={18} color={colors.ink2} />
        <TextInput
          style={styles.input}
          value={name}
          onChangeText={setName}
          placeholder="e.g. Bench Press"
          placeholderTextColor={colors.ink3}
          autoFocus={!isEdit}
          autoCapitalize="words"
          returnKeyType="done"
          selectionColor={colors.line}
          accessibilityLabelledBy="exerciseLabel"
          accessibilityLabel="Exercise name"
        />
        {name.length > 0 && (
          <Pressable onPress={() => setName("")} hitSlop={12} accessibilityRole="button" accessibilityLabel="Clear name">
            <Icon name="clear" size={18} color={colors.ink3} />
          </Pressable>
        )}
      </View>

      {suggestions.length > 0 && (
        <View style={styles.suggestWrap}>
          <Text style={styles.suggestLabel}>{query ? "Matches" : "Your exercises"}</Text>
          <View style={styles.chips}>
            {suggestions.map((n) => (
              <Pressable
                key={n}
                onPress={() => {
                  haptics.selection();
                  setName(n);
                }}
                style={({ pressed }) => [styles.chip, pressed && { backgroundColor: colors.seam }]}
                accessibilityRole="button"
                accessibilityLabel={`Use ${n}`}
              >
                <Text style={styles.chipText}>{n}</Text>
              </Pressable>
            ))}
          </View>
        </View>
      )}

      <View style={styles.row}>
        <View style={{ flex: 1 }}>
          <Text style={styles.label}>Target sets</Text>
          <Stepper value={sets} onChange={setSets} step={1} large accessibilityLabel="Target sets" />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.label}>Target reps</Text>
          <Stepper value={reps} onChange={setReps} step={1} large accessibilityLabel="Target reps" />
        </View>
      </View>

      {renamed && (
        <View style={styles.note}>
          <Icon name="info" size={16} color={colors.coldText} />
          <Text style={styles.noteText}>
            Renaming starts a separate history. Past sessions stay under &quot;{originalName}&quot;.
          </Text>
        </View>
      )}

      {error && <Text style={styles.error}>{error}</Text>}

      <View style={styles.buttons}>
        <Button title={isEdit ? "Save changes" : "Add exercise"} icon="check" size="lg" onPress={handleSave} />
        {isEdit && <Button title="Remove from this day" variant="danger" icon="trash" onPress={handleDelete} />}
      </View>
    </ScrollView>
  );
}

const useStyles = makeStyles((c) => ({
  container: { padding: 20, gap: 4 },
  label: { fontSize: 14, fontWeight: "700", color: c.ink2, marginBottom: 8, marginTop: 14 },
  inputWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: c.panel,
    borderRadius: radius.control,
    borderWidth: 1.5,
    borderColor: c.seam,
    paddingHorizontal: 14,
    minHeight: 54,
  },
  input: { flex: 1, paddingVertical: 14, fontSize: 17, fontWeight: "600", color: c.ink },
  suggestWrap: { marginTop: 14 },
  suggestLabel: { fontSize: 13, color: c.ink2, fontWeight: "600", marginBottom: 8 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: { backgroundColor: c.raised, paddingHorizontal: 12, minHeight: 36, justifyContent: "center", borderRadius: 9 },
  chipText: { color: c.ink, fontWeight: "700", fontSize: 14 },
  row: { flexDirection: "row", gap: 12 },
  note: {
    flexDirection: "row",
    gap: 8,
    alignItems: "flex-start",
    backgroundColor: c.panel,
    borderWidth: 1,
    borderColor: c.seam,
    padding: 12,
    borderRadius: radius.control,
    marginTop: 16,
  },
  noteText: { flex: 1, color: c.ink, fontSize: 14, lineHeight: 19 },
  buttons: { gap: 10, marginTop: 28 },
  error: { color: c.danger, textAlign: "center", fontWeight: "600", marginTop: 12 },
}));
