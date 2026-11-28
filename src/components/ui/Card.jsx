import { Pressable, View } from "react-native";
import { makeStyles, radius } from "../../theme";

// A plain panel. Becomes pressable when onPress/onLongPress is given.
// Group rows inside one panel with hairline seams rather than stacking panels.
export default function Card({ children, onPress, onLongPress, style, accessibilityLabel }) {
  const styles = useStyles();
  if (!onPress && !onLongPress) return <View style={[styles.card, style]}>{children}</View>;
  return (
    <Pressable
      onPress={onPress}
      onLongPress={onLongPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={({ pressed }) => [styles.card, pressed && styles.pressed, style]}
    >
      {children}
    </Pressable>
  );
}

const useStyles = makeStyles((c) => ({
  card: {
    backgroundColor: c.panel,
    borderRadius: radius.panel,
    padding: 16,
  },
  pressed: { backgroundColor: c.raised },
}));
