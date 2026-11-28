import { Pressable } from "react-native";
import { useTheme } from "../../theme";
import Icon from "./Icon";

// Round icon-only button with a 44pt touch target. tone: neutral | line | danger
export default function IconButton({ icon, onPress, size = 36, tone = "neutral", style, accessibilityLabel, disabled }) {
  const { colors } = useTheme();
  const fg = { neutral: colors.ink, line: colors.lineText, danger: colors.danger }[tone];
  const slop = Math.max(0, (44 - size) / 2);
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      hitSlop={slop}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled: !!disabled }}
      style={({ pressed }) => [
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: colors.raised,
          alignItems: "center",
          justifyContent: "center",
          opacity: disabled ? 0.35 : pressed ? 0.7 : 1,
        },
        style,
      ]}
    >
      <Icon name={icon} size={size * 0.46} color={fg} weight="bold" />
    </Pressable>
  );
}
