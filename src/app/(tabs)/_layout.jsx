import { Tabs } from "expo-router";
import TabBar from "../../components/ui/TabBar";

export default function TabLayout() {
  return (
    <Tabs screenOptions={{ headerShown: false }} tabBar={(props) => <TabBar {...props} />}>
      <Tabs.Screen name="index" options={{ title: "Week", tabIcon: "week" }} />
      <Tabs.Screen name="history" options={{ title: "History", tabIcon: "history" }} />
      <Tabs.Screen name="progress" options={{ title: "Progress", tabIcon: "progress" }} />
    </Tabs>
  );
}
