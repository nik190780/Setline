import { router } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { useCallback } from "react";
import { FlatList, Pressable, Text, View } from "react-native";
import Badge from "../../components/ui/Badge";
import EmptyState from "../../components/ui/EmptyState";
import Icon from "../../components/ui/Icon";
import LargeHeader from "../../components/ui/LargeHeader";
import { formatDateInline, localISODate } from "../../constants/days";
import { getAllSetsChrono } from "../../db/queries";
import { useFocusData } from "../../hooks/useFocusData";
import { computePRs, formatWeight, groupByExercise, isPR } from "../../lib/stats";
import { fonts, makeStyles, radius, useInset, useTheme } from "../../theme";

function Trend({ sessions }) {
  const styles = useStyles();
  const { colors } = useTheme();
  if (sessions.length < 2) return <Badge label="First log" />;
  const delta = sessions[sessions.length - 1].best.weight - sessions[0].best.weight;
  const [icon, text, color] =
    delta > 0
      ? ["trendUp", `+${formatWeight(delta)} lb`, colors.ink]
      : delta < 0
        ? ["trendDown", `${formatWeight(delta)} lb`, colors.ink2]
        : ["steady", "Steady", colors.ink2];
  return (
    <View style={styles.trend} accessible accessibilityLabel={`Top weight ${text} since first log`}>
      <Icon name={icon} size={12} color={color} weight="bold" />
      <Text style={[styles.trendText, { color }]}>{text}</Text>
    </View>
  );
}

// Every exercise keeps the same furniture in the same places: name, since/sessions, best, trend.
function ExerciseRow({ ex, isFirst, isLast }) {
  const styles = useStyles();
  const { colors } = useTheme();
  const n = ex.sessions.length;
  return (
    <Pressable
      onPress={() => router.push({ pathname: "/exercise-history", params: { name: ex.name } })}
      style={({ pressed }) => [
        styles.row,
        isFirst && styles.rowFirst,
        isLast && styles.rowLast,
        !isLast && styles.rowSeam,
        pressed && styles.rowPressed,
      ]}
      accessibilityRole="button"
      accessibilityLabel={`${ex.name}, best ${formatWeight(ex.best.weight)} pounds for ${ex.best.reps}, ${n} sessions`}
    >
      <View style={styles.left}>
        <Text style={styles.name} numberOfLines={1}>
          {ex.name}
        </Text>
        <Text style={styles.meta} numberOfLines={1}>
          Since {formatDateInline(ex.sessions[0].performedOn)} · {n} session{n === 1 ? "" : "s"}
        </Text>
      </View>
      <View style={styles.right}>
        <Text style={styles.best} numberOfLines={1}>
          {formatWeight(ex.best.weight)}
          <Text style={styles.bestUnit}> lb × {ex.best.reps}</Text>
        </Text>
        <Trend sessions={ex.sessions} />
      </View>
      <Icon name="chevronRight" size={12} color={colors.ink3} />
    </Pressable>
  );
}

export default function ProgressScreen() {
  const db = useSQLiteContext();
  const inset = useInset();
  const styles = useStyles();
  const { colors } = useTheme();

  const load = useCallback(async () => {
    const rows = await getAllSetsChrono(db);
    const exercises = groupByExercise(rows);
    // PRs in the last 30 days
    const prs = computePRs(rows);
    const since = localISODate(new Date(Date.now() - 30 * 86400000));
    const sessionDates = new Map(rows.map((r) => [r.session_id, r.performed_on]));
    let recentPRs = 0;
    for (const [sessionId, map] of prs) {
      if (sessionDates.get(sessionId) < since) continue;
      for (const info of map.values()) if (isPR(info)) recentPRs++;
    }
    const totalVolume = rows.reduce((sum, r) => sum + r.weight * r.reps, 0);
    return { exercises, recentPRs, totalVolume, workouts: sessionDates.size };
  }, [db]);
  const { data, error } = useFocusData(load);

  const exercises = data?.exercises ?? [];
  // Null-safe top-level reads: the React Compiler can hoist property reads into memo guards.
  const recentPRs = data?.recentPRs ?? 0;

  return (
    <FlatList
      style={{ backgroundColor: colors.ground }}
      data={exercises}
      keyExtractor={(ex) => ex.key}
      contentContainerStyle={styles.list}
      ListHeaderComponent={
        <View>
          <LargeHeader
            title="Progress"
            subtitle={
              data
                ? `${exercises.length} exercise${exercises.length === 1 ? "" : "s"} tracked · ${recentPRs} record${recentPRs === 1 ? "" : "s"} in 30 days`
                : " "
            }
          />
          {error && <Text style={styles.error}>Couldn&apos;t load your progress. Reopen the tab to retry.</Text>}
        </View>
      }
      ListEmptyComponent={
        data && (
          <EmptyState
            icon="chart"
            style={{ paddingHorizontal: inset + 8 }}
            title="No progress yet"
            message="Log a workout and every exercise gets its own chart, best set and trend."
            actionLabel="Go to this week"
            onAction={() => router.navigate("/")}
          />
        )
      }
      renderItem={({ item, index }) => (
        <View style={[styles.item, { paddingHorizontal: inset }]}>
          <ExerciseRow ex={item} isFirst={index === 0} isLast={index === exercises.length - 1} />
        </View>
      )}
    />
  );
}

const useStyles = makeStyles((c) => ({
  list: { paddingBottom: 32 },
  error: { color: c.danger, textAlign: "center", margin: 16, fontWeight: "600" },
  item: { paddingHorizontal: 16 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 14,
    paddingHorizontal: 16,
    backgroundColor: c.panel,
    minHeight: 72,
  },
  rowFirst: { borderTopLeftRadius: radius.panel, borderTopRightRadius: radius.panel },
  rowLast: { borderBottomLeftRadius: radius.panel, borderBottomRightRadius: radius.panel },
  rowSeam: { borderBottomWidth: 1, borderBottomColor: c.seam },
  rowPressed: { backgroundColor: c.raised },
  left: { flex: 1, minWidth: 0 },
  name: { fontSize: 17, fontWeight: "800", color: c.ink },
  meta: { fontSize: 13, fontWeight: "500", color: c.ink2, marginTop: 3 },
  right: { alignItems: "flex-end", gap: 4 },
  best: { fontFamily: fonts.display, fontSize: 24, lineHeight: 28, color: c.ink },
  bestUnit: { fontFamily: fonts.ui, fontSize: 13, fontWeight: "600", color: c.ink2 },
  trend: { flexDirection: "row", alignItems: "center", gap: 4 },
  trendText: { fontSize: 13, fontWeight: "700" },
}));
