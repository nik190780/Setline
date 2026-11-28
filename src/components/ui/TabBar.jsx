import { useEffect, useState } from "react";
import { Pressable, Text, View } from "react-native";
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from "react-native-reanimated";
import { haptics } from "../../lib/haptics";
import { makeStyles, useTheme } from "../../theme";
import Icon from "./Icon";

const SEGMENT = 28; // width of the light segment above the active tab

// Standard three-tab bar; the world adds one thing: a line of light that slides to the active tab.
export default function TabBar({ state, descriptors, navigation, insets }) {
  const styles = useStyles();
  const { colors } = useTheme();
  const reduce = useReducedMotion();
  const [width, setWidth] = useState(0);
  const tabW = width / state.routes.length;
  const x = useSharedValue(0);

  useEffect(() => {
    if (!tabW) return;
    const to = state.index * tabW + (tabW - SEGMENT) / 2;
    x.value = reduce ? to : withTiming(to, { duration: 240, easing: Easing.out(Easing.exp) });
  }, [state.index, tabW, reduce, x]);

  const light = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));

  return (
    <View
      style={[styles.bar, { paddingBottom: Math.max(insets.bottom, 8) }]}
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      accessibilityRole="tablist"
    >
      {width > 0 && <Animated.View style={[styles.light, light]} />}
      {state.routes.map((route, i) => {
        const { options } = descriptors[route.key];
        const focused = state.index === i;
        const color = focused ? colors.ink : colors.ink3;
        const onPress = () => {
          const event = navigation.emit({ type: "tabPress", target: route.key, canPreventDefault: true });
          if (!focused && !event.defaultPrevented) {
            haptics.selection();
            navigation.navigate(route.name, route.params);
          }
        };
        return (
          <Pressable
            key={route.key}
            onPress={onPress}
            onLongPress={() => navigation.emit({ type: "tabLongPress", target: route.key })}
            accessibilityRole="tab"
            accessibilityState={{ selected: focused }}
            accessibilityLabel={options.title}
            style={styles.tab}
          >
            <Icon name={options.tabIcon} size={22} color={color} weight={focused ? "bold" : "regular"} />
            <Text style={[styles.label, { color }]} numberOfLines={1} maxFontSizeMultiplier={1.2}>
              {options.title}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  bar: {
    flexDirection: "row",
    backgroundColor: c.ground,
    borderTopWidth: 1,
    borderTopColor: c.seam,
    paddingTop: 8,
  },
  light: {
    position: "absolute",
    top: -1.5,
    left: 0,
    width: SEGMENT,
    height: 3,
    borderRadius: 2,
    backgroundColor: c.line,
  },
  tab: { flex: 1, alignItems: "center", justifyContent: "center", gap: 3, minHeight: 44 },
  label: { fontSize: 11, fontWeight: "700", letterSpacing: 0.2 },
}));
