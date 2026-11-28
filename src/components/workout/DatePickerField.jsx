import DateTimePicker, { DateTimePickerAndroid } from "@react-native-community/datetimepicker";
import { Platform, Pressable, Text, View } from "react-native";
import { formatDate, localISODate, parseISODate } from "../../constants/days";
import { makeStyles, useInset, useTheme } from "../../theme";
import Badge from "../ui/Badge";
import Icon from "../ui/Icon";

// A slim accessory row under the workout header: the date, changeable to backfill a missed
// workout. Future dates are blocked.
export default function DatePickerField({ value, onChange }) {
  const styles = useStyles();
  const { colors, scheme } = useTheme();
  const inset = useInset(16);
  const date = parseISODate(value);
  const isToday = value === localISODate();

  const openAndroid = () =>
    DateTimePickerAndroid.open({
      value: date,
      mode: "date",
      maximumDate: new Date(),
      onChange: (event, picked) => {
        if (event.type === "set" && picked) onChange(localISODate(picked));
      },
    });

  return (
    <View style={[styles.row, { paddingHorizontal: inset }]}>
      <Icon name="calendar" size={15} color={colors.ink2} />
      <Text style={styles.label}>Workout date</Text>
      {!isToday && <Badge label="Past date" icon="pastDate" />}
      <View style={{ marginLeft: "auto" }}>
        {Platform.OS === "ios" ? (
          <DateTimePicker
            value={date}
            mode="date"
            display="compact"
            maximumDate={new Date()}
            themeVariant={scheme}
            accentColor={colors.line}
            onChange={(_, picked) => picked && onChange(localISODate(picked))}
          />
        ) : Platform.OS === "android" ? (
          <Pressable
            onPress={openAndroid}
            style={styles.chip}
            hitSlop={6}
            accessibilityRole="button"
            accessibilityLabel={`Workout date, ${formatDate(value)}. Change`}
          >
            <Text style={styles.chipText}>{formatDate(value)}</Text>
            <Icon name="chevronDown" size={12} color={colors.lineText} />
          </Pressable>
        ) : (
          <Text style={styles.chipText}>{formatDate(value)}</Text>
        )}
      </View>
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    minHeight: 44,
    backgroundColor: c.ground,
  },
  label: { fontSize: 15, fontWeight: "600", color: c.ink2 },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: c.raised,
    paddingHorizontal: 12,
    minHeight: 36,
    borderRadius: 10,
  },
  chipText: { color: c.lineText, fontWeight: "700" },
}));
