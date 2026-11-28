import { useEffect, useState } from "react";
import { Pressable, Text, View } from "react-native";
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from "react-native-reanimated";
import { haptics } from "../../lib/haptics";
import { makeStyles } from "../../theme";

// options: [{ label, value }]. The selected segment slides like the tab bar's light.
export default function SegmentedControl({ options, value, onChange, style }) {
  const styles = useStyles();
  const reduce = useReducedMotion();
  const [width, setWidth] = useState(0);
  const index = Math.max(0, options.findIndex((o) => o.value === value));
  const segW = width > 0 ? (width - 6) / options.length : 0;
  const x = useSharedValue(0);

  useEffect(() => {
    const to = index * segW;
    x.value = reduce ? to : withTiming(to, { duration: 220, easing: Easing.out(Easing.exp) });
  }, [index, segW, reduce, x]);

  const thumb = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));

  return (
    <View style={[styles.track, style]} onLayout={(e) => setWidth(e.nativeEvent.layout.width)} accessibilityRole="tablist">
      {segW > 0 && <Animated.View style={[styles.thumb, { width: segW }, thumb]} />}
      {options.map((o) => {
        const active = o.value === value;
        return (
          <Pressable
            key={o.value}
            onPress={() => {
              if (!active) haptics.selection();
              onChange(o.value);
            }}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            style={styles.segment}
          >
            <Text style={[styles.text, active && styles.activeText]} numberOfLines={1}>
              {o.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  track: { flexDirection: "row", backgroundColor: c.raised, borderRadius: 12, padding: 3 },
  thumb: {
    position: "absolute",
    top: 3,
    bottom: 3,
    left: 3,
    borderRadius: 9,
    backgroundColor: c.panel,
    borderWidth: 1,
    borderColor: c.seam,
  },
  segment: { flex: 1, minHeight: 38, borderRadius: 9, alignItems: "center", justifyContent: "center" },
  text: { fontSize: 14, fontWeight: "600", color: c.ink2 },
  activeText: { color: c.ink, fontWeight: "800" },
}));
