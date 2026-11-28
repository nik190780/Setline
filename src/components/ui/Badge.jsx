import { Text, View } from "react-native";
import { useTheme } from "../../theme";
import Icon from "./Icon";

// Small squared label. tone: neutral | line | record | cold | lit | danger
export default function Badge({ label, icon, tone = "neutral", style }) {
  const { colors } = useTheme();
  const map = {
    neutral: [colors.raised, colors.ink2],
    line: [colors.raised, colors.lineText],
    record: [colors.record, colors.onRecord],
    cold: [colors.raised, colors.coldText],
    lit: [colors.lit, colors.onLit],
    danger: [colors.raised, colors.danger],
  };
  const [bg, fg] = map[tone];
  return (
    <View
      style={[
        {
          flexDirection: "row",
          alignItems: "center",
          gap: 4,
          alignSelf: "flex-start",
          backgroundColor: bg,
          paddingHorizontal: 7,
          paddingVertical: 3,
          borderRadius: 6,
        },
        style,
      ]}
    >
      {icon && <Icon name={icon} size={11} color={fg} weight="bold" />}
      <Text style={{ color: fg, fontSize: 12, fontWeight: "800", letterSpacing: 0.2 }} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}
