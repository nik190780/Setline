import { ActivityIndicator, Pressable, Text, View } from "react-native";
import { makeStyles, radius, useTheme } from "../../theme";
import Icon from "./Icon";

/**
 * variant: primary (infrared: the one action) | secondary | ghost | danger | lit | cold
 * size: sm | md | lg  (sm keeps a 44pt touch target through hitSlop)
 */
export default function Button({
  title,
  onPress,
  variant = "primary",
  size = "md",
  icon,
  disabled,
  loading,
  style,
  accessibilityLabel,
}) {
  const styles = useStyles();
  const { colors } = useTheme();

  const look = {
    primary: { bg: colors.line, fg: colors.onLine, border: colors.line },
    secondary: { bg: colors.raised, fg: colors.ink, border: colors.raised },
    ghost: { bg: "transparent", fg: colors.lineText, border: "transparent" },
    danger: { bg: "transparent", fg: colors.danger, border: colors.danger },
    lit: { bg: colors.lit, fg: colors.onLit, border: colors.lit },
    cold: { bg: colors.cold, fg: colors.onCold, border: colors.cold },
  }[variant];

  const height = { sm: 36, md: 48, lg: 54 }[size];
  const font = { sm: 15, md: 16, lg: 17 }[size];

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      hitSlop={size === "sm" ? 6 : 0}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? title}
      accessibilityState={{ disabled: !!(disabled || loading), busy: !!loading }}
      style={({ pressed }) => [
        styles.base,
        { backgroundColor: look.bg, borderColor: look.border, minHeight: height },
        pressed && styles.pressed,
        (disabled || loading) && styles.disabled,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={look.fg} />
      ) : (
        <View style={styles.row}>
          {icon && <Icon name={icon} size={font} color={look.fg} weight="bold" />}
          <Text style={[styles.text, { color: look.fg, fontSize: font }]} numberOfLines={1}>
            {title}
          </Text>
        </View>
      )}
    </Pressable>
  );
}

const useStyles = makeStyles(() => ({
  base: {
    borderRadius: radius.control,
    paddingHorizontal: 18,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1.5,
  },
  row: { flexDirection: "row", alignItems: "center", gap: 8 },
  text: { fontWeight: "700" },
  pressed: { opacity: 0.86, transform: [{ scale: 0.985 }] },
  disabled: { opacity: 0.4 },
}));
