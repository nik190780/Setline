import { Text, View } from "react-native";
import { makeStyles, useTheme } from "../../theme";
import Button from "./Button";
import Icon from "./Icon";

export default function EmptyState({ icon, title, message, actionLabel, onAction, style }) {
  const styles = useStyles();
  const { colors } = useTheme();
  return (
    <View style={[styles.wrap, style]}>
      <View style={styles.iconPlate}>
        <Icon name={icon} size={26} color={colors.ink2} />
      </View>
      <Text style={styles.title}>{title}</Text>
      {message && <Text style={styles.message}>{message}</Text>}
      {actionLabel && <Button title={actionLabel} onPress={onAction} size="md" style={styles.action} />}
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  wrap: { alignItems: "center", paddingVertical: 32, paddingHorizontal: 24 },
  iconPlate: {
    width: 56,
    height: 56,
    borderRadius: 14,
    backgroundColor: c.raised,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 14,
  },
  title: { fontSize: 18, fontWeight: "800", color: c.ink, textAlign: "center" },
  message: { fontSize: 15, color: c.ink2, textAlign: "center", marginTop: 6, lineHeight: 21, maxWidth: 300 },
  action: { marginTop: 18, alignSelf: "stretch" },
}));
