import { useEffect, useRef, useState } from "react";
import { Pressable, Text, View } from "react-native";
import Swipeable from "react-native-gesture-handler/ReanimatedSwipeable";
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import { haptics } from "../../lib/haptics";
import { formatWeight, parseRepsInput, parseWeightInput } from "../../lib/stats";
import { fonts, makeStyles, useTheme } from "../../theme";
import Icon from "../ui/Icon";
import Stepper from "../ui/Stepper";
import SwipeReveal from "../ui/SwipeReveal";

export const WEIGHT_STEP = 5;

/**
 * One set: number · previous · weight · reps · tick.
 * `focused` marks the next set to do: outlined in infrared with an infrared tick, so the
 * eye lands on it after every rest. Done sets go to white light.
 */
export default function SetRow({ set, index, previous, canRemove, focused, onChange, onToggleDone, onRemove }) {
  const styles = useStyles();
  const { colors } = useTheme();
  const reduce = useReducedMotion();
  const swipeRef = useRef(null);
  const [invalid, setInvalid] = useState({ weight: false, reps: false });
  const pop = useSharedValue(1);
  const wasDone = useRef(set.done);

  useEffect(() => {
    if (set.done && !wasDone.current && !reduce) {
      pop.value = withSequence(withTiming(1.14, { duration: 90 }), withTiming(1, { duration: 140 }));
    }
    wasDone.current = set.done;
  }, [set.done, reduce, pop]);

  const popStyle = useAnimatedStyle(() => ({ transform: [{ scale: pop.value }] }));

  const change = (patch) => {
    setInvalid({ weight: false, reps: false });
    onChange(patch);
  };

  const handleCheck = () => {
    if (set.done) {
      haptics.light();
      onToggleDone(false);
      return;
    }
    const weightOk = parseWeightInput(set.weight) !== null;
    const repsOk = parseRepsInput(set.reps) !== null;
    if (!weightOk || !repsOk) {
      setInvalid({ weight: !weightOk, reps: !repsOk });
      haptics.warning();
      return;
    }
    haptics.medium();
    onToggleDone(true);
  };

  const copyPrevious = () => {
    if (!previous) return;
    haptics.selection();
    change({ weight: formatWeight(previous.weight), reps: String(previous.reps) });
  };

  const checkBg = set.done ? colors.lit : focused ? colors.line : colors.raised;
  const checkFg = set.done ? colors.onLit : focused ? colors.onLine : colors.ink3;

  return (
    <Swipeable
      ref={swipeRef}
      friction={2}
      rightThreshold={40}
      enabled={canRemove}
      renderRightActions={(progress) => (
        <SwipeReveal progress={progress}>
          <Pressable
            style={styles.deleteAction}
            accessibilityRole="button"
            accessibilityLabel={`Remove set ${index + 1}`}
            onPress={() => {
              haptics.light();
              swipeRef.current?.close();
              onRemove();
            }}
          >
            <Icon name="trash" size={18} color={colors.onLine} />
          </Pressable>
        </SwipeReveal>
      )}
    >
      <View style={[styles.row, focused && styles.rowFocused]}>
        <View style={[styles.setBadge, set.done && styles.setBadgeDone]}>
          <Text style={[styles.setNumber, set.done && { color: colors.onLit }]} maxFontSizeMultiplier={1.2}>
            {index + 1}
          </Text>
        </View>

        <Pressable
          onPress={copyPrevious}
          disabled={!previous}
          style={styles.previous}
          hitSlop={6}
          accessibilityRole="button"
          accessibilityLabel={previous ? `Copy previous: ${formatWeight(previous.weight)} pounds, ${previous.reps} reps` : "No previous set"}
        >
          <Text style={styles.previousText} numberOfLines={1} maxFontSizeMultiplier={1.2}>
            {previous ? `${formatWeight(previous.weight)}×${previous.reps}` : "–"}
          </Text>
        </Pressable>

        <View style={{ flex: 1.2, minWidth: 0 }}>
          <Stepper
            value={set.weight}
            onChange={(weight) => change({ weight })}
            step={WEIGHT_STEP}
            decimal
            placeholder="lb"
            invalid={invalid.weight}
            done={set.done}
            focused={focused}
            accessibilityLabel={`Set ${index + 1} weight`}
          />
        </View>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Stepper
            value={set.reps}
            onChange={(reps) => change({ reps })}
            step={1}
            placeholder="reps"
            invalid={invalid.reps}
            done={set.done}
            focused={focused}
            accessibilityLabel={`Set ${index + 1} reps`}
          />
        </View>

        <Animated.View style={popStyle}>
          <Pressable
            onPress={handleCheck}
            hitSlop={4}
            style={({ pressed }) => [styles.check, { backgroundColor: checkBg }, pressed && { opacity: 0.8 }]}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: set.done }}
            accessibilityLabel={`Set ${index + 1} complete`}
          >
            <Icon name="check" size={18} color={checkFg} weight="heavy" />
          </Pressable>
        </Animated.View>
      </View>
    </Swipeable>
  );
}

const useStyles = makeStyles((c) => ({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingVertical: 6,
    paddingHorizontal: 8,
    marginHorizontal: 6,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: "transparent",
    backgroundColor: c.panel,
  },
  rowFocused: { borderColor: c.line },
  setBadge: {
    width: 26,
    height: 26,
    borderRadius: 7,
    backgroundColor: c.raised,
    alignItems: "center",
    justifyContent: "center",
  },
  setBadgeDone: { backgroundColor: c.lit },
  setNumber: { fontFamily: fonts.display, fontSize: 14, color: c.ink2 },
  previous: { width: 54, minHeight: 44, alignItems: "center", justifyContent: "center" },
  previousText: { fontSize: 13, color: c.ink2, fontWeight: "600", fontVariant: ["tabular-nums"] },
  check: { width: 44, height: 44, borderRadius: 11, alignItems: "center", justifyContent: "center" },
  deleteAction: {
    backgroundColor: c.danger,
    width: 72,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 12,
    marginRight: 6,
  },
}));
