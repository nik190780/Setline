import { Pressable, Text, View } from "react-native";
import { localISODate, MONTHS, todayIndex } from "../../constants/days";
import { fonts, makeStyles, useTheme } from "../../theme";
import IconButton from "../ui/IconButton";

const LETTERS = ["M", "T", "W", "T", "F", "S", "S"];
const BAR = { 1: 4, 2: 8, 3: 12 }; // one fixed ramp: a day's mark grows with its volume

/**
 * month: { year, month } (month 0–11)
 * marks: Map of "YYYY-MM-DD" -> level 1..3 (volume tercile) for days with a workout
 * summary: the month's totals, shown under the month name
 */
export default function MonthCalendar({ month, onChangeMonth, marks, onPressDate, summary }) {
  const styles = useStyles();
  const { colors } = useTheme();
  const today = localISODate();
  const now = new Date();
  const isCurrentMonth = month.year === now.getFullYear() && month.month === now.getMonth();

  const first = new Date(month.year, month.month, 1);
  const daysInMonth = new Date(month.year, month.month + 1, 0).getDate();
  const cells = [
    ...Array.from({ length: todayIndex(first) }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];
  while (cells.length % 7) cells.push(null);

  const shift = (delta) => {
    const d = new Date(month.year, month.month + delta, 1);
    onChangeMonth({ year: d.getFullYear(), month: d.getMonth() });
  };

  return (
    <View>
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <Text style={styles.title} accessibilityRole="header">
            {MONTHS[month.month].toUpperCase()} <Text style={styles.year}>{month.year}</Text>
          </Text>
          {!!summary && <Text style={styles.summary}>{summary}</Text>}
        </View>
        <IconButton icon="chevronLeft" size={36} onPress={() => shift(-1)} accessibilityLabel="Previous month" />
        <IconButton
          icon="chevronRight"
          size={36}
          onPress={() => shift(1)}
          disabled={isCurrentMonth}
          accessibilityLabel="Next month"
        />
      </View>
      <View style={styles.row}>
        {LETTERS.map((l, i) => (
          <Text key={i} style={styles.letter}>
            {l}
          </Text>
        ))}
      </View>
      <View style={styles.grid}>
        {cells.map((d, i) => {
          if (d === null) return <View key={i} style={styles.cell} />;
          const iso = localISODate(new Date(month.year, month.month, d));
          const level = marks.get(iso);
          const isToday = iso === today;
          const future = iso > today;
          return (
            <Pressable
              key={i}
              disabled={!level}
              onPress={() => onPressDate(iso)}
              style={({ pressed }) => [styles.cell, pressed && styles.cellPressed]}
              accessibilityRole={level ? "button" : undefined}
              accessibilityLabel={`${d} ${MONTHS[month.month]}${level ? ", workout logged" : ""}${isToday ? ", today" : ""}`}
            >
              <Text
                style={[
                  styles.dayText,
                  future && { color: colors.ink3 },
                  level && styles.dayTrained,
                  isToday && { color: colors.lineText },
                ]}
              >
                {d}
              </Text>
              <View style={styles.markWell}>
                {level ? (
                  <View style={[styles.mark, { height: BAR[level] }]} />
                ) : isToday ? (
                  <View style={styles.todayLine} />
                ) : null}
              </View>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  header: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 12 },
  title: { fontFamily: fonts.display, fontSize: 20, color: c.ink, letterSpacing: 0.5 },
  summary: { fontSize: 14, fontWeight: "600", color: c.ink2, marginTop: 2 },
  year: { color: c.ink2 },
  row: { flexDirection: "row" },
  letter: { flex: 1, textAlign: "center", fontSize: 12, fontWeight: "700", color: c.ink2, marginBottom: 4 },
  grid: { flexDirection: "row", flexWrap: "wrap" },
  cell: { width: `${100 / 7}%`, height: 50, alignItems: "center", justifyContent: "center", borderRadius: 10 },
  cellPressed: { backgroundColor: c.raised },
  dayText: { fontSize: 15, fontWeight: "600", color: c.ink, fontVariant: ["tabular-nums"] },
  dayTrained: { fontWeight: "800" },
  markWell: { height: 12, width: "56%", justifyContent: "flex-end", marginTop: 3 },
  mark: { width: "100%", borderRadius: 2, backgroundColor: c.lit },
  todayLine: { width: "100%", height: 2, borderRadius: 1, backgroundColor: c.line },
}));
