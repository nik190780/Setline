import { Text, useWindowDimensions, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";
import { fonts, useTheme } from "../../theme";

// Cell widths in em. Chakra Petch's widest digit ("0") is 0.652em.
const NARROW = new Set([":", ".", ",", " "]);
const MEDIUM = new Set(["×", "/", "+", "-", "–"]);

/**
 * Display numerals in Chakra Petch. Its digits are proportional, so live values (clocks,
 * counters) set each character in a fixed-width cell and never jitter. A changed digit rolls
 * in from above; unchanged digits stay put. `roll={false}` for values that don't tick.
 * Scales with the system text size like the text around it (cells scale too), up to `maxScale`.
 * In a row with other text, give the row `alignItems: "baseline"`.
 */
export default function Digits({ value, size = 28, color, roll = true, maxScale = 2, style, accessibilityLabel }) {
  const { colors } = useTheme();
  const { fontScale } = useWindowDimensions();
  const px = size * Math.min(fontScale, maxScale);
  const chars = String(value).split("");
  const cell = px * 0.67;
  const textStyle = {
    fontFamily: fonts.display,
    fontSize: px,
    lineHeight: px * 1.15,
    color: color ?? colors.ink,
    textAlign: "center",
  };

  return (
    <View
      style={[{ flexDirection: "row", alignItems: "baseline" }, style]}
      accessible
      accessibilityLabel={accessibilityLabel ?? String(value)}
    >
      {chars.map((ch, i) => {
        const w = NARROW.has(ch) ? px * 0.32 : MEDIUM.has(ch) ? px * 0.52 : cell;
        const Cell = roll ? Animated.View : View;
        return (
          <Cell
            key={roll ? `${i}-${ch}` : i}
            entering={roll ? FadeInDown.duration(160) : undefined}
            style={{ width: w, alignItems: "center" }}
          >
            {/* Scaling is applied above (cells must scale with the glyphs), so the system
                multiplier is off here rather than applied twice. */}
            <Text style={textStyle} allowFontScaling={false}>
              {ch}
            </Text>
          </Cell>
        );
      })}
    </View>
  );
}
