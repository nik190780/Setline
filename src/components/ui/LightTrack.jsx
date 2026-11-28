import { useEffect, useState } from "react";
import { View } from "react-native";
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from "react-native-reanimated";
import { useTheme } from "../../theme";

const EASE = Easing.out(Easing.exp);

/**
 * The signature move: one crisp line of light that shows where you are.
 * progress: 0..1. `nub` keeps a short lit segment at 0 ("you are here").
 * The lit part travels with a fast exponential ease-out; Reduce Motion makes it instant.
 * `duration` lets a draining timer run linearly between its ticks.
 */
export default function LightTrack({
  progress = 0,
  color,
  trackColor,
  height = 3,
  nub = false,
  duration = 240,
  linear = false,
  style,
  accessibilityLabel,
}) {
  const { colors } = useTheme();
  const reduce = useReducedMotion();
  const [width, setWidth] = useState(0);
  const lit = useSharedValue(0);

  const clamped = Math.max(0, Math.min(1, progress || 0));
  const target = width === 0 ? 0 : Math.max(nub ? Math.min(14, width) : 0, clamped * width);

  useEffect(() => {
    lit.value = reduce
      ? target
      : withTiming(target, { duration, easing: linear ? Easing.linear : EASE });
  }, [target, reduce, duration, linear, lit]);

  const fill = useAnimatedStyle(() => ({ width: lit.value }));

  return (
    <View
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      style={[{ height, borderRadius: height, backgroundColor: trackColor ?? colors.seam, overflow: "hidden" }, style]}
      accessible={!!accessibilityLabel}
      accessibilityRole="progressbar"
      accessibilityLabel={accessibilityLabel}
      accessibilityValue={{ min: 0, max: 100, now: Math.round(clamped * 100) }}
    >
      <Animated.View style={[{ height, borderRadius: height, backgroundColor: color ?? colors.line }, fill]} />
    </View>
  );
}
