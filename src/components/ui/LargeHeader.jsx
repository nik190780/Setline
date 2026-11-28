import { Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { makeStyles, useInset } from "../../theme";

// Large title for tab screens (which hide the navigation header). The subtitle sits beneath.
export default function LargeHeader({ title, subtitle, right }) {
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const inset = useInset(20);
  return (
    <View style={[styles.wrap, { paddingTop: insets.top + 10, paddingHorizontal: inset }]}>
      <View style={{ flex: 1 }}>
        <Text style={styles.title} accessibilityRole="header">
          {title}
        </Text>
        {!!subtitle && <Text style={styles.subtitle}>{subtitle}</Text>}
      </View>
      {right}
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  wrap: { flexDirection: "row", alignItems: "flex-end", paddingHorizontal: 20, paddingBottom: 16 },
  title: { fontSize: 34, fontWeight: "800", color: c.ink, letterSpacing: -0.6 },
  subtitle: { fontSize: 15, fontWeight: "600", color: c.ink2, marginTop: 2 },
}));
