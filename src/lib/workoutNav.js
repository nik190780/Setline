import { router } from "expo-router";
import { Alert } from "react-native";
import { DAYS } from "../constants/days";
import { clearActiveWorkout, getActiveWorkout } from "../db/queries";

// Opens the workout screen for `day`. Only one workout can be in progress, so if another
// day's workout is active, ask whether to resume it or discard it and start fresh.
export async function openWorkout(db, day) {
  const go = (d) => router.push({ pathname: "/day/[day]/log", params: { day: String(d) } });
  const active = await getActiveWorkout(db);
  if (!active || active.day === day) return go(day);

  Alert.alert(
    "Workout in progress",
    `You have an unfinished ${DAYS[active.day]} workout.`,
    [
      { text: `Resume ${DAYS[active.day]}`, onPress: () => go(active.day) },
      {
        text: `Discard & start ${DAYS[day]}`,
        style: "destructive",
        onPress: async () => {
          await clearActiveWorkout(db);
          go(day);
        },
      },
      { text: "Cancel", style: "cancel" },
    ]
  );
}
