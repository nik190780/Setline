import { router, Stack, useLocalSearchParams } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { useCallback, useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import LineChart from "../components/charts/LineChart";
import Badge from "../components/ui/Badge";
import Card from "../components/ui/Card";
import EmptyState from "../components/ui/EmptyState";
import Icon from "../components/ui/Icon";
import SegmentedControl from "../components/ui/SegmentedControl";
import { DAYS, formatDate, formatDateInline, formatShortDate } from "../constants/days";
import { getAllSetsChrono } from "../db/queries";
import { useFocusData } from "../hooks/useFocusData";
import { computePRs, formatVolume, formatWeight, groupByExercise, isPR, nameKey } from "../lib/stats";
import { fonts, makeStyles, radius, useHeaderTheme, useInset, useTheme } from "../theme";

const METRICS = [
  { value: "weight", label: "Top weight", pick: (s) => s.best.weight, format: (v) => `${formatWeight(v)} lb` },
  { value: "e1rm", label: "Est. 1RM", pick: (s) => Math.round(s.e1rm), format: (v) => `${Math.round(v)} lb` },
  { value: "volume", label: "Volume", pick: (s) => s.volume, format: (v) => `${formatVolume(v)} lb` },
];

export default function ExerciseDetailScreen() {
  const db = useSQLiteContext();
  const header = useHeaderTheme();
  const inset = useInset();
  const wide = inset > 24; // iPad: the title follows the content column
  const styles = useStyles();
  const { colors } = useTheme();
  const raw = useLocalSearchParams().name;
  const name = (Array.isArray(raw) ? raw[0] : raw) ?? "";
  const [metric, setMetric] = useState("weight");

  const load = useCallback(async () => {
    const rows = await getAllSetsChrono(db);
    const key = nameKey(name);
    const ex = groupByExercise(rows).find((e) => e.key === key) ?? null;
    return { ex, prs: computePRs(rows), key };
  }, [db, name]);
  const { data, error } = useFocusData(load);

  const ex = data?.ex;
  const prs = data?.prs; // null-safe: see note in (tabs)/history.jsx
  const key = data?.key;
  const m = METRICS.find((x) => x.value === metric);
  const recent = ex ? ex.sessions.slice(-30) : [];
  const points = recent.map((s) => ({
    label: formatShortDate(s.performedOn),
    value: m.pick(s),
    record: isPR(prs?.get(s.sessionId)?.get(key)),
  }));
  const first = points[0]?.value;
  const last = points[points.length - 1]?.value;
  const delta = points.length > 1 ? last - first : 0;

  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={[styles.container, { paddingHorizontal: inset }]}
      style={{ backgroundColor: colors.ground }}
    >
      <Stack.Screen
        options={{
          ...header,
          title: wide ? "" : (ex?.name ?? name),
          headerLargeTitle: !wide,
          // Exercise names are UI text, not day names: SF Pro, not the display face.
          headerLargeTitleStyle: { color: colors.ink, fontWeight: "800" },
        }}
      />
      {wide && (
        <Text style={styles.wideTitle} accessibilityRole="header">
          {ex?.name ?? name}
        </Text>
      )}
      {error && <Text style={styles.error}>Couldn&apos;t load history.</Text>}

      {data && !ex && (
        <Card>
          <EmptyState
            icon="chart"
            title="No sets logged yet"
            message="Log a workout with this exercise and your progress chart appears here."
          />
        </Card>
      )}

      {ex && (
        <>
          <SegmentedControl options={METRICS} value={metric} onChange={setMetric} />

          <View style={styles.chartPanel}>
            <View style={styles.chartHeader}>
              <Text style={styles.chartValue}>{m.format(last)}</Text>
              {points.length > 1 && (
                <Badge
                  label={`${delta >= 0 ? "+" : ""}${m.format(delta)} since ${points[0].label}`}
                  icon={delta > 0 ? "trendUp" : delta < 0 ? "trendDown" : "steady"}
                  tone={delta > 0 ? "lit" : "neutral"}
                />
              )}
            </View>
            <LineChart
              data={points}
              height={210}
              formatValue={(v) => (metric === "volume" ? formatVolume(v) : String(v))}
            />
            <Text style={styles.chartHint}>
              {points.length > 1 ? "Touch and drag to inspect a session · gold marks a record" : "Log more sessions to see a trend"}
            </Text>
          </View>

          <View style={styles.furniture}>
            <Text style={styles.furnitureLine}>
              Best <Text style={styles.furnitureNum}>{formatWeight(ex.best.weight)}</Text> lb ×{" "}
              <Text style={styles.furnitureNum}>{ex.best.reps}</Text> · est. 1RM{" "}
              <Text style={styles.furnitureNum}>{Math.round(ex.bestE1rm)}</Text> lb ·{" "}
              {ex.sessions.length} session{ex.sessions.length === 1 ? "" : "s"}
            </Text>
            <Text style={styles.since}>
              First logged {formatDateInline(ex.sessions[0].performedOn)} · last trained {formatDateInline(ex.lastTrained)}
            </Text>
          </View>

          <Text style={styles.sectionTitle} accessibilityRole="header">
            Sessions
          </Text>
          <View style={styles.group}>
            {[...ex.sessions].reverse().map((s, i, arr) => {
              const info = prs?.get(s.sessionId)?.get(key);
              return (
                <Pressable
                  key={s.sessionId}
                  onPress={() => router.push({ pathname: "/session/[id]", params: { id: String(s.sessionId) } })}
                  style={({ pressed }) => [styles.sessionRow, i < arr.length - 1 && styles.rowSeam, pressed && styles.rowPressed]}
                  accessibilityRole="button"
                >
                  <View style={styles.sessionHeader}>
                    <Text style={styles.sessionDate}>{formatDate(s.performedOn)}</Text>
                    <Text style={styles.sessionDay}>{DAYS[s.day]}</Text>
                    {isPR(info) && <Badge label="PR" icon="trophy" tone="record" style={{ marginLeft: "auto" }} />}
                    <Icon
                      name="chevronRight"
                      size={12}
                      color={colors.ink3}
                      style={isPR(info) ? undefined : { marginLeft: "auto" }}
                    />
                  </View>
                  <View style={styles.chips}>
                    {s.sets.map((set, j) => {
                      const top = set === s.best;
                      return (
                        <View key={j} style={[styles.chip, top && { backgroundColor: colors.lit }]}>
                          <Text style={[styles.chipText, top && { color: colors.onLit }]}>
                            {formatWeight(set.weight)} × {set.reps}
                          </Text>
                        </View>
                      );
                    })}
                  </View>
                </Pressable>
              );
            })}
          </View>
        </>
      )}
    </ScrollView>
  );
}

const useStyles = makeStyles((c) => ({
  container: { padding: 16, gap: 12, paddingBottom: 40 },
  error: { color: c.danger, textAlign: "center", fontWeight: "600" },
  chartPanel: { backgroundColor: c.panel, borderRadius: radius.panel, paddingHorizontal: 12, paddingTop: 14, paddingBottom: 12 },
  chartHeader: { flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 4, paddingHorizontal: 4, flexWrap: "wrap" },
  chartValue: { fontFamily: fonts.display, fontSize: 32, color: c.ink },
  chartHint: { fontSize: 12, fontWeight: "500", color: c.ink2, textAlign: "center", marginTop: 6 },
  wideTitle: { fontSize: 34, fontWeight: "800", color: c.ink, letterSpacing: -0.6, marginBottom: 4 },
  furniture: { gap: 4, paddingHorizontal: 4 },
  furnitureLine: { fontSize: 15, fontWeight: "600", color: c.ink2 },
  furnitureNum: { fontFamily: fonts.display, fontSize: 18, color: c.ink },
  since: { fontSize: 13, fontWeight: "500", color: c.ink2 },
  sectionTitle: { fontSize: 22, fontWeight: "800", color: c.ink, marginTop: 12 },
  group: { backgroundColor: c.panel, borderRadius: radius.panel, overflow: "hidden" },
  sessionRow: { paddingVertical: 12, paddingHorizontal: 14, gap: 10 },
  rowSeam: { borderBottomWidth: 1, borderBottomColor: c.seam },
  rowPressed: { backgroundColor: c.raised },
  sessionHeader: { flexDirection: "row", alignItems: "center", gap: 8 },
  sessionDate: { fontSize: 15, fontWeight: "800", color: c.ink },
  sessionDay: { fontSize: 13, fontWeight: "500", color: c.ink2 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  chip: { backgroundColor: c.raised, paddingHorizontal: 9, paddingVertical: 5, borderRadius: 7 },
  chipText: { fontFamily: fonts.displayMedium, fontSize: 14, color: c.ink },
}));
