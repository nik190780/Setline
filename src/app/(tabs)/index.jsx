import { router } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { useCallback } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import Badge from "../../components/ui/Badge";
import Button from "../../components/ui/Button";
import Digits from "../../components/ui/Digits";
import Icon from "../../components/ui/Icon";
import LargeHeader from "../../components/ui/LargeHeader";
import LightTrack from "../../components/ui/LightTrack";
import Perforated from "../../components/ui/Perforated";
import { DAYS, formatLongDate, localISODate, startOfWeekISO, todayIndex } from "../../constants/days";
import { getActiveWorkout, getAllSetsChrono, getDayExercises, getSessionList, getWeekSummary } from "../../db/queries";
import { countSets } from "../../hooks/useActiveWorkout";
import { useFocusData } from "../../hooks/useFocusData";
import { useNow } from "../../hooks/useNow";
import { computePRs, formatClock, formatVolume, prCount } from "../../lib/stats";
import { openWorkout } from "../../lib/workoutNav";
import { fonts, makeStyles, radius, useInset, useTheme } from "../../theme";

const openDay = (day) => router.push({ pathname: "/day/[day]", params: { day: String(day) } });

function TodayPanel({ today, active, todaysSession, plannedSets, db }) {
  const styles = useStyles();
  const { colors } = useTheme();
  const now = useNow(1000, !!active);

  let title = today.name;
  let meta;
  let track = { progress: 0, color: colors.line, nub: true };
  let action;

  if (active) {
    const { done, total } = countSets(active);
    title = DAYS[active.day];
    meta = (
      <View style={styles.metaRow}>
        <Digits value={formatClock((now - active.startedAt) / 1000)} size={15} color={colors.ink} roll={false} />
        <Text style={styles.metaInline}>
          elapsed · {done} of {total} sets
        </Text>
      </View>
    );
    track = { progress: total ? done / total : 0, color: colors.line, nub: true };
    action = <Button title="Resume workout" icon="play" size="lg" onPress={() => openWorkout(db, active.day)} />;
  } else if (today.loggedToday) {
    meta = (
      <Text style={styles.meta}>
        Done today
        {todaysSession ? ` · ${todaysSession.set_count} sets · ${formatVolume(todaysSession.volume)} lb` : ""}
      </Text>
    );
    track = { progress: 1, color: colors.lit, nub: false };
    action = (
      <Button
        title="View session"
        variant="secondary"
        size="lg"
        onPress={() =>
          todaysSession
            ? router.push({ pathname: "/session/[id]", params: { id: String(todaysSession.id) } })
            : openDay(today.day)
        }
      />
    );
  } else if (today.count > 0) {
    meta = (
      <>
        <Text style={styles.exerciseLine} numberOfLines={2}>
          {today.exerciseNames.join(" · ")}
        </Text>
        <Text style={styles.meta}>
          {today.count} exercise{today.count === 1 ? "" : "s"} · {plannedSets} sets
        </Text>
      </>
    );
    action = <Button title="Start workout" icon="play" size="lg" onPress={() => openWorkout(db, today.day)} />;
  } else {
    meta = <Text style={styles.meta}>Rest day. Nothing planned for {today.name}.</Text>;
    track = { progress: 1, color: colors.cold, nub: false };
    action = <Button title={`Plan ${today.name}`} icon="add" variant="secondary" size="lg" onPress={() => openDay(today.day)} />;
  }

  return (
    <Perforated style={styles.today} contentStyle={styles.todayInner}>
      <View style={styles.titleRow}>
        <Text
          style={styles.dayName}
          accessibilityRole="header"
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.7}
          maxFontSizeMultiplier={1.15}
        >
          {title.toUpperCase()}
        </Text>
        <Badge label={!active ? "Today" : active.day === today.day ? "In progress" : "Unfinished"} tone="line" />
      </View>
      {meta}
      <LightTrack
        {...track}
        style={styles.todayTrack}
        accessibilityLabel={active ? "Workout progress" : "Today's progress"}
      />
      {action}
    </Perforated>
  );
}

function WeekSlots({ week, volumes, activeDay }) {
  const styles = useStyles();
  const { colors } = useTheme();
  const today = todayIndex();
  const max = Math.max(1, ...Object.values(volumes));

  return (
    <View style={styles.slots}>
      {week.map((d) => {
        const isToday = d.day === today;
        const vol = volumes[d.day] ?? 0;
        let bar;
        let state;
        if (d.loggedThisWeek) {
          bar = { height: `${30 + 70 * (vol / max)}%`, backgroundColor: colors.lit };
          state = `done, ${formatVolume(vol)} pounds`;
        } else if (d.count === 0) {
          bar = { height: 4, backgroundColor: colors.cold, opacity: 0.8 };
          state = "rest day";
        } else if (d.day === activeDay) {
          bar = { height: "62%", borderWidth: 2, borderColor: colors.line };
          state = "workout in progress";
        } else if (isToday) {
          bar = { height: "62%", borderWidth: 2, borderColor: colors.line };
          state = "planned today";
        } else {
          bar = { height: "44%", backgroundColor: colors.panel, borderWidth: 1.5, borderColor: colors.seam };
          state = d.day < today ? "planned, missed" : "planned";
        }
        return (
          <Pressable
            key={d.day}
            onPress={() => openDay(d.day)}
            style={styles.slot}
            accessibilityRole="button"
            accessibilityLabel={`${d.name}, ${state}`}
          >
            <View style={styles.slotWell}>
              <View style={[styles.slotBar, bar]} />
            </View>
            <Text style={[styles.slotLetter, isToday && { color: colors.lineText }]}>{d.name.slice(0, 1)}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export default function WeekScreen() {
  const db = useSQLiteContext();
  const inset = useInset();
  const styles = useStyles();
  const { colors } = useTheme();

  const load = useCallback(async () => {
    const today = todayIndex();
    const [week, active, sessions, rows, todayExercises] = await Promise.all([
      getWeekSummary(db),
      getActiveWorkout(db),
      getSessionList(db),
      getAllSetsChrono(db),
      getDayExercises(db, today),
    ]);
    const weekStart = startOfWeekISO();
    const thisWeek = sessions.filter((s) => s.performed_on >= weekStart);
    const todaysSession = sessions.find((s) => s.performed_on === localISODate() && s.day === today);
    const volumes = {};
    for (const s of thisWeek) volumes[s.day] = (volumes[s.day] ?? 0) + s.volume;
    const prs = computePRs(rows);
    const weekPRs = thisWeek.reduce((n, s) => n + prCount(prs.get(s.id)), 0);
    const plannedSets = todayExercises.reduce((n, e) => n + e.target_sets, 0);
    return { week, active, thisWeek, todaysSession, volumes, weekPRs, plannedSets };
  }, [db]);
  const { data, error } = useFocusData(load);

  const today = todayIndex();
  // Null-safe top-level reads: the React Compiler can hoist property reads into memo guards.
  const week = data?.week;
  const active = data?.active ?? null;
  const todaysSession = data?.todaysSession ?? null;
  const plannedSets = data?.plannedSets ?? 0;
  const volumes = data?.volumes ?? {};
  const thisWeek = data?.thisWeek ?? [];
  const weekPRs = data?.weekPRs ?? 0;
  const planned = week ? week.filter((d) => d.count > 0).length : 0;
  const lifted = thisWeek.reduce((sum, s) => sum + s.volume, 0);

  return (
    <ScrollView contentContainerStyle={styles.container} style={{ backgroundColor: colors.ground }}>
      <LargeHeader title="This Week" subtitle={formatLongDate()} />
      {error && <Text style={styles.error}>Couldn&apos;t load your week. Pull down or reopen the tab to retry.</Text>}
      {week && (
        <View style={[styles.body, { paddingHorizontal: inset }]}>
          <TodayPanel
            today={week[today]}
            active={active}
            todaysSession={todaysSession}
            plannedSets={plannedSets}
            db={db}
          />

          <WeekSlots week={week} volumes={volumes} activeDay={active?.day ?? null} />

          <View style={styles.readout} accessible accessibilityLabel={`${thisWeek.length} of ${planned} workouts, ${formatVolume(lifted)} pounds lifted, ${weekPRs} records this week`}>
            <Text style={styles.readoutText}>
              <Text style={styles.readoutNum}>{thisWeek.length}</Text>
              <Text style={styles.readoutUnit}> of {planned} workouts</Text>
            </Text>
            <View style={styles.readoutSeam} />
            <Text style={styles.readoutText}>
              <Text style={styles.readoutNum}>{formatVolume(lifted)}</Text>
              <Text style={styles.readoutUnit}> lb</Text>
            </Text>
            <View style={styles.readoutSeam} />
            <Text style={styles.readoutText}>
              <Text style={[styles.readoutNum, weekPRs > 0 && { color: colors.recordText }]}>{weekPRs}</Text>
              <Text style={styles.readoutUnit}> {weekPRs === 1 ? "record" : "records"}</Text>
            </Text>
          </View>

          <Text style={styles.sectionTitle} accessibilityRole="header">
            Program
          </Text>
          <View style={styles.group}>
            {week.map((d, i) => {
              const isToday = d.day === today;
              return (
                <Pressable
                  key={d.day}
                  onPress={() => openDay(d.day)}
                  style={({ pressed }) => [styles.row, i < week.length - 1 && styles.rowSeam, pressed && styles.rowPressed]}
                  accessibilityRole="button"
                  accessibilityLabel={`${d.name}${isToday ? ", today" : ""}: ${d.count === 0 ? "rest day" : d.exerciseNames.join(", ")}${d.loggedThisWeek ? ", done this week" : ""}`}
                >
                  <View style={styles.dayCol}>
                    <Text style={[styles.dayCode, isToday && { color: colors.lineText }]} numberOfLines={1} maxFontSizeMultiplier={1.3}>
                      {d.name.slice(0, 3).toUpperCase()}
                    </Text>
                    {isToday && (
                      <Text style={styles.todayTag} numberOfLines={1} maxFontSizeMultiplier={1.3}>
                        Today
                      </Text>
                    )}
                  </View>
                  <Text style={[styles.rowText, d.count === 0 && styles.rowRest]} numberOfLines={1}>
                    {d.count === 0 ? "Rest" : d.exerciseNames.join(" · ")}
                  </Text>
                  {d.loggedThisWeek && <View style={styles.doneDot} />}
                  <Icon name="chevronRight" size={13} color={colors.ink3} />
                </Pressable>
              );
            })}
          </View>
        </View>
      )}
    </ScrollView>
  );
}

const useStyles = makeStyles((c) => ({
  container: { paddingBottom: 32 },
  body: { paddingHorizontal: 16, gap: 16 },
  error: { color: c.danger, textAlign: "center", margin: 16, fontWeight: "600" },

  today: {},
  todayInner: { padding: 18, paddingTop: 14 },
  titleRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  dayName: { flexShrink: 1, fontFamily: fonts.display, color: c.ink, fontSize: 38, lineHeight: 44, letterSpacing: 0.5 },
  exerciseLine: { color: c.ink, fontSize: 16, fontWeight: "600", marginTop: 4, lineHeight: 21 },
  meta: { color: c.ink2, fontSize: 15, fontWeight: "600", marginTop: 4 },
  metaRow: { flexDirection: "row", alignItems: "baseline", gap: 6, marginTop: 4, flexWrap: "wrap" },
  metaInline: { color: c.ink2, fontSize: 15, fontWeight: "600" },
  todayTrack: { marginTop: 16, marginBottom: 16 },

  slots: { flexDirection: "row", gap: 6, height: 128, paddingHorizontal: 2 },
  slot: { flex: 1, alignItems: "center", gap: 8 },
  slotWell: { flex: 1, width: "100%", justifyContent: "flex-end" },
  slotBar: { width: "100%", borderRadius: 5 },
  slotLetter: { fontSize: 13, fontWeight: "800", color: c.ink2 },

  readout: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 4 },
  readoutText: { flexShrink: 1 },
  readoutNum: { fontFamily: fonts.display, fontSize: 20, color: c.ink },
  readoutUnit: { fontSize: 13, fontWeight: "600", color: c.ink2 },
  readoutSeam: { width: 1, alignSelf: "stretch", backgroundColor: c.seam },

  sectionTitle: { fontSize: 22, fontWeight: "800", color: c.ink, marginTop: 8, marginBottom: -6 },
  group: { backgroundColor: c.panel, borderRadius: radius.panel, overflow: "hidden" },
  row: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 16, minHeight: 56 },
  rowSeam: { borderBottomWidth: 1, borderBottomColor: c.seam },
  rowPressed: { backgroundColor: c.raised },
  dayCol: { width: 56 },
  dayCode: { fontFamily: fonts.display, fontSize: 16, color: c.ink2, letterSpacing: 0.5 },
  todayTag: { fontSize: 11, fontWeight: "800", color: c.lineText, marginTop: -1 },
  rowText: { flex: 1, fontSize: 16, fontWeight: "600", color: c.ink },
  rowRest: { color: c.coldText, fontWeight: "600" },
  doneDot: { width: 10, height: 10, borderRadius: 3, backgroundColor: c.lit },
}));
