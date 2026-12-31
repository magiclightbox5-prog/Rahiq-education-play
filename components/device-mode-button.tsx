import { uiText } from '@/shared/ui-translations';
import { useLanguage } from '@/lib/language';
import { Pressable, Text } from "react-native";
import { MaterialCommunityIcons } from "@/components/app-icon";

import { useDeviceMode } from "@/lib/device-mode";

export function DeviceModeButton() {
  const {isEnglish}=useLanguage();
  const { mode, resetMode } = useDeviceMode();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={uiText(isEnglish, "Change device")}
      onPress={resetMode}
      style={({ pressed }) => ({
        flexDirection: "row-reverse",
        alignItems: "center",
        borderRadius: 10,
        backgroundColor: "#F3F6F0",
        paddingHorizontal: 9,
        paddingVertical: 6,
        marginTop: 7,
        opacity: pressed ? 0.75 : 1,
      })}
    >
      <MaterialCommunityIcons name="swap-horizontal" size={14} color="#54705C" />
      <Text style={{ color: "#54705C", fontSize: 10, fontWeight: "700", marginRight: 4 }}>{" " + uiText(isEnglish, "Change device ·") + " "}{mode === "computer" ? uiText(isEnglish, "Computer") : uiText(isEnglish, "Mobile phone")}
      </Text>
    </Pressable>
  );
}
