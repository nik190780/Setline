import { router, Stack, useLocalSearchParams } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { useCallback, useEffect } from "react";
import { Alert, Pressable, ScrollView, Text, View } from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Badge from "../../components/ui/Badge";
import Button from "../../components/ui/Button";
import Icon from "../../components/ui/Icon";
import LightTrack from "../../components/ui/LightTrack";
import Perforated from "../../components/ui/Perforated";
import { DAYS, formatDate } from "../../constants/days";
import { deleteSession, getAllSetsChrono, getSession } from "../../db/queries";
import { useFocusData } from "../../hooks/useFocusData";
import { haptics } from "../../lib/haptics";
import { bestSet, computePRs, e1rm, formatDuration, formatVolume, formatWeight, isPR, nameKey } from "../../lib/stats";
import { fonts, makeStyles, radius, useHeaderTheme, useInset, useTheme } from "../../theme";

function prLabel(info) {
  if (info.weightPR && info.e1rmPR) return "Weight & 1RM PR";
  if (info.weightPR) return "Weight PR";
  return "Est. 1RM PR";
}

export default function SessionScreen() {
  const db = useSQLiteContext();
  const header = useHeaderTheme();
  const inset = useInset();
  const styles = useStyles();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams();
  const id = Number(params.id);
  const finished = params.finished === "1";

  const load = useCallback(async () => {
    const [session, rows] = await Promise.all([getSession(db, id), getAllSetsChrono(db)]);
    return { session, prs: computePRs(rows).get(id) ?? new Map() };
  }, [db, id]);
  const { data, error } = useFocusData(load);

  const session = data?.session;
  const prs = data?.prs; // null-safe: see note in (tabs)/history.jsx
  const prList = session
    ? session.exercises
        .map((ex) => ({ ex, info: prs?.get(nameKey(ex.name)) }))
        .filter(({ info }) => isPR(info))
    : [];

  // Celebrate new records once the summary is on screen.
  const prTotal = prList.length;
  useEffect(() => {
    if (finished && prTotal > 0) {
      const t = setTimeout(() => haptics.success(), 450);
      return () => clearTimeout(t);
    }
  }, [finished, prTotal]);

  const confirmDelete = () => {
    Alert.alert("Delete workout?", "This removes the workout and its sets from your history.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          await deleteSession(db, id);
          router.back();
        },
      },
    ]);
  };

  const done = () => (router.canDismiss() ? router.dismissAll() : router.replace("/"));

  if (error) return <Text style={styles.error}>Couldn&apos;t load this workout.</Text>;
  if (data && !session) return <Text style={styles.error}>This workout no longer exists.</Text>;
  if (!session) return null;

  const totals = [
    formatDate(session.performed_on),
    session.duration_sec ? formatDuration(session.duration_sec) : null,
    `${session.set_count} set${session.set_count === 1 ? "" : "s"}`,
    `${formatVolume(session.volume)} lb`,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <View style={{ flex: 1, backgroundColor: colors.ground }}>
      <Stack.Screen
        options={{
          ...header,
          title: finished ? "Summary" : formatDate(session.performed_on),
          headerBackVisible: !finished,
          gestureEnabled: !finished,
        }}
      />
      <ScrollView contentContainerStyle={[styles.container, { paddingHorizontal: inset, paddingBottom: insets.bottom + 32 }]}>
        {finished ? (
          <Perforated contentStyle={styles.plate}>
            <View style={styles.plateTitleRow}>
              <Text
                style={styles.plateDay}
                accessibilityRole="header"
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.7}
                maxFontSizeMultiplier={1.15}
              >
                {DAYS[session.day].toUpperCase()}
              </Text>
              <Badge label="Complete" icon="check" tone="lit" />
            </View>
            <Text style={styles.plateSub}>{totals}</Text>
            {/* The authored moment: the line sweeps full, then each record lights gold in turn. */}
            <LightTrack
              progress={1}
              color={prList.length ? colors.record : colors.lit}
              duration={700}
              style={styles.sweep}
            />
            {prList.length > 0 ? (
              <View style={styles.prBox}>
                <Text style={styles.prHeading}>
                  {prList.length} new personal record{prList.length === 1 ? "" : "s"}
                </Text>
                {prList.map(({ ex, info }, i) => (
                  <Animated.View key={ex.name} entering={FadeIn.delay(520 + i * 110).duration(220)} style={styles.prRow}>
                    <Icon name="trophy" size={15} color={colors.recordText} />
                    <Text style={styles.prName} numberOfLines={1}>
                      {ex.name}
                    </Text>
                    <Text style={styles.prValue}>
                      {formatWeight(info.best.weight)}
                      <Text style={styles.prUnit}> × {info.best.reps}</Text>
                    </Text>
                  </Animated.View>
                ))}
                <Text style={styles.prKinds}>{[...new Set(prList.map(({ info }) => prLabel(info)))].join(" · ")}</Text>
              </View>
            ) : (
              <Text style={styles.noPr}>No records this time. Every logged set raises the bar for next time.</Text>
            )}
          </Perforated>
        ) : (
          <View>
            <View style={styles.plainHeader}>
              <Text style={styles.plainTitle} accessibilityRole="header">
                {DAYS[session.day].toUpperCase()}
              </Text>
              {prList.length > 0 && (
                <Badge label={`${prList.length} PR${prList.length === 1 ? "" : "s"}`} icon="trophy" tone="record" />
              )}
            </View>
            <Text style={styles.plateSub}>{totals}</Text>
          </View>
        )}

        {session.exercises.map((ex) => {
          const info = prs?.get(nameKey(ex.name));
          const top = bestSet(ex.sets);
          return (
            <View key={ex.name} style={styles.exPanel}>
              <Pressable
                onPress={() => router.push({ pathname: "/exercise-history", params: { name: ex.name } })}
                style={styles.exHeader}
                accessibilityRole="button"
                accessibilityLabel={`${ex.name}. Open history`}
              >
                <Text style={styles.exName} numberOfLines={1}>
                  {ex.name}
                </Text>
                {isPR(info) && <Badge label={prLabel(info)} icon="trophy" tone="record" />}
                {info?.firstLog && <Badge label="First log" />}
                <Icon name="chevronRight" size={12} color={colors.ink3} style={{ marginLeft: "auto" }} />
              </Pressable>
              {ex.sets.map((s, i) => {
                const isTop = s === top;
                return (
                  <View key={i} style={[styles.setRow, i < ex.sets.length - 1 && styles.setSeam]}>
                    <Text style={styles.setIdx}>{i + 1}</Text>
                    <Text style={styles.setVal}>
                      {formatWeight(s.weight)}
                      <Text style={styles.setUnit}> lb × </Text>
                      {s.reps}
                    </Text>
                    {isTop && (
                      <View style={styles.topTag}>
                        <Text style={styles.topTagText}>Top set · e1RM {Math.round(e1rm(s.weight, s.reps))}</Text>
                      </View>
                    )}
                  </View>
                );
              })}
            </View>
          );
        })}

        {finished ? (
          <Button title="Done" size="lg" onPress={done} style={{ marginTop: 4 }} />
        ) : (
          <Button title="Delete workout" variant="danger" icon="trash" onPress={confirmDelete} />
        )}
      </ScrollView>
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  container: { padding: 16, gap: 12 },
  error: { color: c.danger, textAlign: "center", fontWeight: "600", margin: 24 },
  plate: { padding: 18 },
  plateTitleRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  plateDay: { flexShrink: 1, fontFamily: fonts.display, fontSize: 36, lineHeight: 42, color: c.ink, letterSpacing: 0.5 },
  plateSub: { color: c.ink2, fontSize: 15, fontWeight: "600", marginTop: 2 },
  sweep: { marginTop: 16, marginBottom: 14 },
  prBox: { gap: 10 },
  prHeading: { fontSize: 15, fontWeight: "800", color: c.recordText },
  prRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  prName: { flex: 1, fontSize: 16, fontWeight: "700", color: c.ink },
  prValue: { fontFamily: fonts.display, fontSize: 22, color: c.recordText },
  prUnit: { fontFamily: fonts.ui, fontSize: 15, fontWeight: "600", color: c.ink2 },
  prKinds: { fontSize: 12, fontWeight: "600", color: c.ink2 },
  noPr: { fontSize: 15, color: c.ink2, lineHeight: 21 },
  plainHeader: { flexDirection: "row", alignItems: "center", gap: 10 },
  plainTitle: { fontFamily: fonts.display, fontSize: 30, color: c.ink, letterSpacing: 0.5 },
  exPanel: { backgroundColor: c.panel, borderRadius: radius.panel, paddingHorizontal: 16, paddingTop: 12, paddingBottom: 6 },
  exHeader: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 6, flexWrap: "wrap", minHeight: 32 },
  exName: { fontSize: 17, fontWeight: "800", color: c.ink, flexShrink: 1 },
  setRow: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 9 },
  setSeam: { borderBottomWidth: 1, borderBottomColor: c.seam },
  setIdx: { width: 18, fontFamily: fonts.display, fontSize: 15, color: c.ink2, textAlign: "center" },
  setVal: { fontFamily: fonts.display, fontSize: 18, color: c.ink },
  setUnit: { fontFamily: fonts.ui, fontSize: 14, fontWeight: "600", color: c.ink2 },
  topTag: { marginLeft: "auto", backgroundColor: c.lit, borderRadius: 6, paddingHorizontal: 7, paddingVertical: 3 },
  topTagText: { fontSize: 12, fontWeight: "800", color: c.onLit },
}));
