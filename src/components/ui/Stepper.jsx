import { Pressable, TextInput, View } from "react-native";
import { haptics } from "../../lib/haptics";
import { makeStyles, useTheme } from "../../theme";
import Icon from "./Icon";

// − [value] +   value is a string so the field can be empty while typing. 44pt tall.
export default function Stepper({
  value,
  onChange,
  step = 1,
  decimal = false,
  invalid,
  done,
  focused,
  placeholder,
  accessibilityLabel,
  large,
}) {
  const styles = useStyles();
  const { colors } = useTheme();

  const bump = (dir) => {
    const current = Number(String(value).replace(",", ".")) || 0;
    const next = Math.max(0, Math.round((current + dir * step) * 100) / 100);
    haptics.selection();
    onChange(String(next));
  };

  return (
    <View
      style={[
        styles.wrap,
        large && styles.large,
        focused && styles.wrapFocused,
        done && styles.wrapDone,
        invalid && styles.wrapInvalid,
      ]}
    >
      <Pressable
        onPress={() => bump(-1)}
        hitSlop={{ top: 4, bottom: 4 }}
        style={({ pressed }) => [styles.btn, pressed && styles.btnPressed]}
        accessibilityRole="button"
        accessibilityLabel={`Decrease ${accessibilityLabel ?? ""}`.trim()}
      >
        <Icon name="minus" size={13} color={colors.ink2} weight="bold" />
      </Pressable>
      <TextInput
        style={[styles.input, large && styles.inputLarge, done && styles.inputDone]}
        value={value}
        onChangeText={onChange}
        keyboardType={decimal ? "decimal-pad" : "number-pad"}
        placeholder={placeholder}
        placeholderTextColor={colors.ink3}
        selectTextOnFocus
        maxLength={6}
        selectionColor={colors.line}
        accessibilityLabel={accessibilityLabel}
        maxFontSizeMultiplier={1.3}
      />
      <Pressable
        onPress={() => bump(1)}
        hitSlop={{ top: 4, bottom: 4 }}
        style={({ pressed }) => [styles.btn, pressed && styles.btnPressed]}
        accessibilityRole="button"
        accessibilityLabel={`Increase ${accessibilityLabel ?? ""}`.trim()}
      >
        <Icon name="add" size={13} color={colors.ink2} weight="bold" />
      </Pressable>
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  wrap: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: c.raised,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: "transparent",
    height: 44,
    minWidth: 0,
  },
  large: { height: 54 },
  wrapFocused: { backgroundColor: c.ground },
  wrapDone: { backgroundColor: "transparent" },
  wrapInvalid: { borderColor: c.danger },
  btn: { width: 30, height: "100%", alignItems: "center", justifyContent: "center", borderRadius: 9 },
  btnPressed: { backgroundColor: c.seam },
  input: {
    flex: 1,
    minWidth: 0,
    textAlign: "center",
    fontSize: 17,
    fontWeight: "700",
    fontVariant: ["tabular-nums"],
    color: c.ink,
    paddingVertical: 0,
    paddingHorizontal: 0,
  },
  inputLarge: { fontSize: 20 },
  inputDone: { color: c.ink2 },
}));
