import { useState } from "react";
import { Text, View } from "react-native";
import Svg, { Circle, Line, Path, Text as SvgText } from "react-native-svg";
import { haptics } from "../../lib/haptics";
import { fonts, makeStyles, useTheme } from "../../theme";

// Smooth path through points without overshooting vertically (horizontal-midpoint béziers).
function smoothPath(points) {
  if (points.length === 0) return "";
  let d = `M ${points[0].x} ${points[0].y}`;
  for (let i = 1; i < points.length; i++) {
    const p0 = points[i - 1];
    const p1 = points[i];
    const mx = (p0.x + p1.x) / 2;
    d += ` C ${mx} ${p0.y} ${mx} ${p1.y} ${p1.x} ${p1.y}`;
  }
  return d;
}

/**
 * data: [{ label, value, record? }] oldest -> newest
 * The line is drawn in white light; record sessions carry a gold mark; the inspected
 * point takes the infrared. Touch and drag across the chart to inspect sessions.
 */
export default function LineChart({ data, height = 200, formatValue = String }) {
  const styles = useStyles();
  const { colors } = useTheme();
  const stroke = colors.lit;
  const [width, setWidth] = useState(0);
  const [selected, setSelected] = useState(null);

  const pad = { left: 44, right: 14, top: 30, bottom: 26 };
  const innerW = Math.max(0, width - pad.left - pad.right);
  const innerH = height - pad.top - pad.bottom;

  const values = data.map((d) => d.value);
  let min = Math.min(...values);
  let max = Math.max(...values);
  if (min === max) {
    min -= Math.max(1, Math.abs(min) * 0.1);
    max += Math.max(1, Math.abs(max) * 0.1);
  } else {
    const extra = (max - min) * 0.12;
    min -= extra;
    max += extra;
  }
  if (min < 0 && Math.min(...values) >= 0) min = 0;

  const points = data.map((d, i) => ({
    x: pad.left + (data.length === 1 ? innerW / 2 : (i * innerW) / (data.length - 1)),
    y: pad.top + innerH - ((d.value - min) / (max - min)) * innerH,
  }));
  const line = smoothPath(points);
  const bottom = pad.top + innerH;
  const area =
    points.length > 1 ? `${line} L ${points[points.length - 1].x} ${bottom} L ${points[0].x} ${bottom} Z` : "";

  const pick = (x) => {
    if (points.length === 0) return;
    let best = 0;
    for (let i = 1; i < points.length; i++) {
      if (Math.abs(points[i].x - x) < Math.abs(points[best].x - x)) best = i;
    }
    if (best !== selected) haptics.selection();
    setSelected(best);
  };

  const active = selected ?? points.length - 1;
  const grid = [0, 0.5, 1].map((t) => ({ y: pad.top + innerH * t, value: max - (max - min) * t }));

  return (
    <View
      style={{ height }}
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      onStartShouldSetResponder={() => true}
      onMoveShouldSetResponder={() => true}
      onResponderGrant={(e) => pick(e.nativeEvent.locationX)}
      onResponderMove={(e) => pick(e.nativeEvent.locationX)}
      onResponderRelease={() => setSelected(null)}
      onResponderTerminate={() => setSelected(null)}
      accessible
      accessibilityLabel={
        data.length
          ? `Chart of ${data.length} sessions, from ${formatValue(data[0].value)} on ${data[0].label} to ${formatValue(data[data.length - 1].value)} on ${data[data.length - 1].label}`
          : "Empty chart"
      }
    >
      {width > 0 && data.length > 0 && (
        <Svg width={width} height={height}>
          {grid.map((g, i) => (
            <Line key={i} x1={pad.left} x2={width - pad.right} y1={g.y} y2={g.y} stroke={colors.seam} strokeWidth={1} />
          ))}
          {grid.map((g, i) => (
            <SvgText key={`l${i}`} x={pad.left - 8} y={g.y + 4} fontSize={11} fontWeight="600" fill={colors.ink2} textAnchor="end">
              {formatValue(Math.round(g.value))}
            </SvgText>
          ))}

          {area !== "" && <Path d={area} fill={stroke} fillOpacity={0.07} />}
          {points.length > 1 && <Path d={line} stroke={stroke} strokeWidth={2.5} fill="none" strokeLinecap="round" />}

          {data.length <= 30 &&
            points.map((p, i) =>
              data[i].record ? (
                <Circle key={i} cx={p.x} cy={p.y} r={4.5} fill={colors.record} stroke={colors.panel} strokeWidth={2} />
              ) : (
                <Circle key={i} cx={p.x} cy={p.y} r={3} fill={colors.panel} stroke={stroke} strokeWidth={1.5} />
              )
            )}
          <Line
            x1={points[active].x}
            x2={points[active].x}
            y1={pad.top - 8}
            y2={bottom}
            stroke={colors.line}
            strokeOpacity={selected === null ? 0 : 0.6}
            strokeWidth={1.5}
          />
          <Circle cx={points[active].x} cy={points[active].y} r={6} fill={colors.line} stroke={colors.panel} strokeWidth={2.5} />
          <SvgText x={pad.left} y={height - 6} fontSize={11} fontWeight="600" fill={colors.ink2}>
            {data[0].label}
          </SvgText>
          {data.length > 1 && (
            <SvgText x={width - pad.right} y={height - 6} fontSize={11} fontWeight="600" fill={colors.ink2} textAnchor="end">
              {data[data.length - 1].label}
            </SvgText>
          )}
        </Svg>
      )}

      {width > 0 && data.length > 0 && (
        <View
          pointerEvents="none"
          style={[styles.tooltip, { left: Math.min(Math.max(points[active].x - 70, 0), width - 140) }]}
        >
          <Text style={styles.tooltipText} numberOfLines={1}>
            <Text style={styles.tooltipValue}>{formatValue(data[active].value)}</Text>
            {"  "}
            {data[active].label}
          </Text>
        </View>
      )}
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  tooltip: { position: "absolute", top: 0, width: 140, alignItems: "center" },
  tooltipText: { fontSize: 12, fontWeight: "600", color: c.ink2 },
  tooltipValue: { fontFamily: fonts.display, fontSize: 15, color: c.ink },
}));
