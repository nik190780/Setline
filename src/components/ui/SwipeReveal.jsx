import Animated, { useAnimatedStyle } from "react-native-reanimated";

// Swipe actions sit behind the row while it's at rest (gesture-handler 3), and their rounded
// edges would bleed through the row's anti-aliased corners. Show them only once a swipe starts.
export default function SwipeReveal({ progress, children }) {
  const visible = useAnimatedStyle(() => ({ opacity: progress.value > 0 ? 1 : 0 }));
  return <Animated.View style={[{ flexDirection: "row" }, visible]}>{children}</Animated.View>;
}
