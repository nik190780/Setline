import { useId } from "react";
import { StyleSheet, View } from "react-native";
import Svg, { Circle, Defs, Pattern, Rect } from "react-native-svg";
import { radius, useTheme } from "../../theme";

// A plate under a strip of perforated steel: several rows of dots across the top, and
// everything readable sits on the solid plate below. Use it for the one plate a screen leads
// with (Today, a finished workout), never for every container.
export default function Perforated({ children, style, contentStyle, band = 30 }) {
  const { colors } = useTheme();
  const id = `perf${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  return (
    <View style={[styles.wrap, { backgroundColor: colors.panel }, style]}>
      <Svg style={StyleSheet.absoluteFill} pointerEvents="none">
        <Defs>
          <Pattern id={id} width={9} height={9} patternUnits="userSpaceOnUse">
            <Circle cx={4.5} cy={4.5} r={1.35} fill={colors.perf} />
          </Pattern>
        </Defs>
        <Rect width="100%" height="100%" fill={`url(#${id})`} />
      </Svg>
      <View
        style={[
          { marginTop: band, backgroundColor: colors.panel },
          contentStyle,
        ]}
      >
        {children}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { borderRadius: radius.panel, overflow: "hidden" },
});
