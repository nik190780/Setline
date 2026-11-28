import { router } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { useCallback, useState } from "react";
import { Pressable, SectionList, Text, View } from "react-native";
import MonthCalendar from "../../components/calendar/MonthCalendar";
import Badge from "../../components/ui/Badge";
import Card from "../../components/ui/Card";
import EmptyState from "../../components/ui/EmptyState";
import Icon from "../../components/ui/Icon";
import LargeHeader from "../../components/ui/LargeHeader";
import { DAYS, MONTHS, parseISODate } from "../../constants/days";
import { getAllSetsChrono, getSessionList } from "../../db/queries";
import { useFocusData } from "../../hooks/useFocusData";
import { computePRs, formatDuration, formatVolume, prCount } from "../../lib/stats";
import { fonts, makeStyles, radius, useInset, useTheme } from "../../theme";

const openSession = (id) => router.push({ pathname: "/session/[id]", params: { id: String(id) } });

// Volume terciles over every logged day, so a mark's size means the same thing in every month.
function volumeMarks(sessions) {
  const byDate = new Map();
  for (const s of sessions) byDate.set(s.performed_on, (byDate.get(s.performed_on) ?? 0) + s.volume);
  const sorted = [...byDate.values()].sort((a, b) => a - b);
  const t1 = sorted[Math.floor(sorted.length / 3)] ?? 0;
  const t2 = sorted[Math.floor((sorted.length * 2) / 3)] ?? 0;
  const marks = new Map();
  for (const [iso, v] of byDate) marks.set(iso, sorted.length < 3 ? 2 : v < t1 ? 1 : v < t2 ? 2 : 3);
  return marks;
}

function SessionRow({ session, prs, isFirst, isLast }) {
  const styles = useStyles();
  const { colors } = useTheme();
  const date = parseISODate(session.performed_on);
  return (
    <Pressable
      onPress={() => openSession(session.id)}
      style={({ pressed }) => [
        styles.row,
        isFirst && styles.rowFirst,
        isLast && styles.rowLast,
        !isLast && styles.rowSeam,
        pressed && styles.rowPressed,
      ]}
      accessibilityRole="button"
      accessibilityLabel={`${DAYS[session.day]} workout on ${date.getDate()} ${MONTHS[date.getMonth()]}, ${session.set_count} sets, ${formatVolume(session.volume)} pounds${prs ? `, ${prs} records` : ""}`}
    >
      <View style={styles.dateBlock}>
        <Text style={styles.dateDay}>{date.getDate()}</Text>
        <Text style={styles.dateWeekday}>{DAYS[(date.getDay() + 6) % 7].slice(0, 3).toUpperCase()}</Text>
      </View>
      <View style={{ flex: 1, minWidth: 0 }}>
        <View style={styles.rowTitleLine}>
          <Text style={styles.rowTitle} numberOfLines={1}>
            {DAYS[session.day]}
          </Text>
          {prs > 0 && <Badge label={`${prs} PR${prs === 1 ? "" : "s"}`} icon="trophy" tone="record" />}
        </View>
        <Text style={styles.rowSub} numberOfLines={1}>
          {session.exercise_count} exercise{session.exercise_count === 1 ? "" : "s"} · {session.set_count} set{session.set_count === 1 ? "" : "s"}
          {session.duration_sec ? ` · ${formatDuration(session.duration_sec)}` : ""}
        </Text>
      </View>
      <Text style={styles.volume}>
        {formatVolume(session.volume)}
        <Text style={styles.volumeUnit}> lb</Text>
      </Text>
      <Icon name="chevronRight" size={12} color={colors.ink3} />
    </Pressable>
  );
}

export default function HistoryScreen() {
  const db = useSQLiteContext();
  const inset = useInset();
  const styles = useStyles();
  const { colors } = useTheme();
  const now = new Date();
  const [month, setMonth] = useState({ year: now.getFullYear(), month: now.getMonth() });

  const load = useCallback(async () => {
    const [sessions, rows] = await Promise.all([getSessionList(db), getAllSetsChrono(db)]);
    return { sessions, prs: computePRs(rows), marks: volumeMarks(sessions) };
  }, [db]);
  const { data, error } = useFocusData(load);

  const sessions = data?.sessions ?? [];
  // Read null-safely here: the React Compiler hoists property reads from callbacks like
  // renderItem into render, where `data` is still null before the first load.
  const prs = data?.prs;
  const marks = data?.marks ?? new Map();
  const monthPrefix = `${month.year}-${String(month.month + 1).padStart(2, "0")}`;
  const inMonth = sessions.filter((s) => s.performed_on.startsWith(monthPrefix));
  const monthSets = inMonth.reduce((n, s) => n + s.set_count, 0);
  const monthVolume = inMonth.reduce((n, s) => n + s.volume, 0);

  // Group into sections by month, newest first (sessions already sorted newest first).
  const sections = [];
  for (const s of sessions) {
    const d = parseISODate(s.performed_on);
    const title = `${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
    let section = sections[sections.length - 1];
    if (!section || section.title !== title) {
      section = { title, data: [] };
      sections.push(section);
    }
    section.data.push(s);
  }

  const header = (
    <View>
      <LargeHeader
        title="History"
        subtitle={data ? `${sessions.length} workout${sessions.length === 1 ? "" : "s"} logged` : " "}
      />
      {error && <Text style={styles.error}>Couldn&apos;t load your history. Reopen the tab to retry.</Text>}
      {data && sessions.length > 0 && (
        <View style={[styles.top, { paddingHorizontal: inset }]}>
          <Card style={styles.calendarCard}>
            <MonthCalendar
              month={month}
              onChangeMonth={setMonth}
              marks={marks}
              summary={
                inMonth.length === 0
                  ? "No workouts this month"
                  : `${inMonth.length} workout${inMonth.length === 1 ? "" : "s"} · ${monthSets} set${monthSets === 1 ? "" : "s"} · ${formatVolume(monthVolume)} lb`
              }
              onPressDate={(iso) => {
                const s = sessions.find((x) => x.performed_on === iso);
                if (s) openSession(s.id);
              }}
            />
          </Card>
        </View>
      )}
    </View>
  );

  return (
    <SectionList
      style={{ backgroundColor: colors.ground }}
      sections={sections}
      keyExtractor={(s) => String(s.id)}
      ListHeaderComponent={header}
      ListEmptyComponent={
        data && (
          <EmptyState
            icon="history"
            style={{ paddingHorizontal: inset + 8 }}
            title="No workouts yet"
            message="Finish a workout and it shows up here, with your sets, volume and personal records."
            actionLabel="Go to this week"
            onAction={() => router.navigate("/")}
          />
        )
      }
      renderSectionHeader={({ section }) => (
        <Text style={[styles.sectionTitle, { paddingHorizontal: inset + 4 }]} accessibilityRole="header">
          {section.title}
        </Text>
      )}
      renderItem={({ item, index, section }) => (
        <View style={[styles.item, { paddingHorizontal: inset }]}>
          <SessionRow
            session={item}
            prs={prCount(prs?.get(item.id))}
            isFirst={index === 0}
            isLast={index === section.data.length - 1}
          />
        </View>
      )}
      stickySectionHeadersEnabled={false}
      contentContainerStyle={styles.list}
    />
  );
}

const useStyles = makeStyles((c) => ({
  list: { paddingBottom: 32 },
  error: { color: c.danger, textAlign: "center", margin: 16, fontWeight: "600" },
  top: { paddingHorizontal: 16, gap: 12 },
  calendarCard: { paddingHorizontal: 12, paddingTop: 12, paddingBottom: 8 },
  sectionTitle: { fontSize: 22, fontWeight: "800", color: c.ink, paddingHorizontal: 20, marginTop: 26, marginBottom: 10 },
  item: { paddingHorizontal: 16 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 12,
    paddingHorizontal: 14,
    backgroundColor: c.panel,
    minHeight: 64,
  },
  rowFirst: { borderTopLeftRadius: radius.panel, borderTopRightRadius: radius.panel },
  rowLast: { borderBottomLeftRadius: radius.panel, borderBottomRightRadius: radius.panel },
  rowSeam: { borderBottomWidth: 1, borderBottomColor: c.seam },
  rowPressed: { backgroundColor: c.raised },
  dateBlock: {
    width: 46,
    height: 48,
    borderRadius: 10,
    backgroundColor: c.raised,
    alignItems: "center",
    justifyContent: "center",
  },
  dateDay: { fontFamily: fonts.display, fontSize: 20, lineHeight: 23, color: c.ink },
  dateWeekday: { fontSize: 10, fontWeight: "800", color: c.ink2, letterSpacing: 0.6 },
  rowTitleLine: { flexDirection: "row", alignItems: "center", gap: 8 },
  rowTitle: { fontSize: 16, fontWeight: "700", color: c.ink, flexShrink: 1 },
  rowSub: { fontSize: 13, fontWeight: "500", color: c.ink2, marginTop: 3 },
  volume: { fontFamily: fonts.display, fontSize: 17, color: c.ink },
  volumeUnit: { fontFamily: fonts.ui, fontSize: 12, fontWeight: "600", color: c.ink2 },
}));
