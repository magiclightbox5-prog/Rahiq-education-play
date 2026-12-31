import { uiText } from '@/shared/ui-translations';
import { Tabs } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { HapticTab } from "@/components/haptic-tab";
import { Platform } from "react-native";
import { useColors } from "@/hooks/use-colors";
import { MaterialCommunityIcons } from "@/components/app-icon";
import { useLanguage } from "@/lib/language";

export default function TabLayout() {
  const { isEnglish } = useLanguage();
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const bottomPadding = Platform.OS === "web" ? 12 : Math.max(insets.bottom, 8);
  const tabBarHeight = 64 + bottomPadding;

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: "#176B56",
        tabBarInactiveTintColor: "#637A70",
        tabBarLabelStyle: { fontSize: 11, fontWeight: "700", lineHeight: 16, paddingBottom: 2 },
        headerShown: false,
        tabBarButton: HapticTab,
        tabBarStyle: {
          paddingTop: 6,
          paddingBottom: bottomPadding,
          height: tabBarHeight,
          backgroundColor: colors.background,
          borderTopColor: colors.border,
          borderTopWidth: 0.5,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: uiText(isEnglish, "Lesson Studio"),
          tabBarIcon: ({ color }) => <MaterialCommunityIcons size={24} name="lightbulb-on-outline" color={typeof color === "string" ? color : "#176B56"} />,
        }}
      />
      <Tabs.Screen
        name="curriculum"
        options={{ title: uiText(isEnglish, "Library"), tabBarIcon: ({ color }) => <MaterialCommunityIcons size={25} name="bookshelf" color={typeof color === "string" ? color : "#176B56"} /> }}
      />
      <Tabs.Screen
        name="play"
        options={{
          title: isEnglish ? "Play with Tuta" : "العب مع توتة",
          tabBarIcon: ({ color }) => <MaterialCommunityIcons size={28} name="gamepad-variant-outline" color={typeof color === "string" ? color : "#176B56"} />,
        }}
      />
      <Tabs.Screen
        name="saved"
        options={{
          title: uiText(isEnglish, "My Activities"),
          tabBarIcon: ({ color }) => <MaterialCommunityIcons size={24} name="bookmark-multiple-outline" color={typeof color === "string" ? color : "#176B56"} />,
        }}
      />
      <Tabs.Screen
        name="sound-settings"
        options={{
          title: uiText(isEnglish, "Sound"),
          tabBarIcon: ({ color }) => <MaterialCommunityIcons size={24} name="volume-high" color={typeof color === "string" ? color : "#176B56"} />,
        }}
      />
    </Tabs>
  );
}
