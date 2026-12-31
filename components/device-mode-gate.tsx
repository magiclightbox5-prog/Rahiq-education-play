import { uiText } from '@/shared/ui-translations';
import { LanguageButton, useLanguage } from '@/lib/language';
import { useState } from "react";
import {
  ActivityIndicator,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { MaterialCommunityIcons } from "@/components/app-icon";

import { ScreenContainer } from "@/components/screen-container";
import { useDeviceMode } from "@/lib/device-mode";
import { getDeviceModeMaxWidth, type DeviceMode } from "@/shared/device-mode";

function ChoiceCard({
  icon,
  title,
  detail,
  onPress,
}: {
  icon: "cellphone" | "desktop-classic";
  title: string;
  detail: string;
  onPress: () => void;
}) {
  const {isEnglish}=useLanguage();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => ({
        flex: 1,
        minHeight: 148,
        borderRadius: 22,
        borderWidth: 1,
        borderColor: "#E5E8DE",
        backgroundColor: pressed ? "#F3F7F0" : "#FFFFFF",
        padding: 20,
        alignItems: "flex-end",
        justifyContent: "space-between",
        opacity: pressed ? 0.86 : 1,
      })}
    >
      <View style={{ width: 48, height: 48, borderRadius: 16, backgroundColor: "#EAF2EC", alignItems: "center", justifyContent: "center" }}>
        <MaterialCommunityIcons name={icon} size={24} color="#176B56" />
      </View>
      <View style={{ alignItems: "flex-end", marginTop: 14 }}>
        <Text style={{ color: "#21372F", fontSize: 17, fontWeight: "900", textAlign: "right" }}>{title}</Text>
        <Text style={{ color: "#747E75", fontSize: 12, lineHeight: 19, textAlign: "right", marginTop: 5 }}>{detail}</Text>
      </View>
      <View style={{ flexDirection: "row-reverse", alignItems: "center", marginTop: 14 }}>
        <Text style={{ color: "#176B56", fontSize: 12, fontWeight: "800" }}>{uiText(isEnglish, "Select")}</Text>
        <MaterialCommunityIcons name={isEnglish?"arrow-right":"arrow-left"} size={16} color="#176B56" style={{ marginRight: 5 }} />
      </View>
    </Pressable>
  );
}

function PlatformChoiceScreen({
  onChoose,
  showComputerInfo,
}: {
  onChoose: (mode: DeviceMode) => void;
  showComputerInfo: boolean;
}) {
  const {isEnglish}=useLanguage();
  const { width } = useWindowDimensions();
  const wide = Platform.OS === "web" && width >= 650;
  const onWeb = Platform.OS === "web";

  return (
    <ScreenContainer edges={["top", "bottom", "left", "right"]} containerClassName="bg-[#F8F6F0]" safeAreaClassName="bg-[#F8F6F0]">
      <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: "center", paddingHorizontal: 20, paddingVertical: 28, maxWidth: 900, width: "100%", alignSelf: "center" }}>
        <View style={{alignSelf:"flex-end",marginBottom:12}}><LanguageButton /></View><View style={{ alignItems: "center", marginBottom: 25 }}>
          <View style={{ width: 62, height: 62, borderRadius: 21, backgroundColor: "#176B56", alignItems: "center", justifyContent: "center", marginBottom: 15 }}>
            <MaterialCommunityIcons name="lightbulb-on-outline" size={30} color="#FFF4DC" />
          </View>
          <Text style={{ color: "#21372F", fontSize: 22, fontWeight: "900", textAlign: "center" }}>{uiText(isEnglish, "Light Box")}</Text>
          <Text style={{ color: "#176B56", fontSize: 17, fontWeight: "800", textAlign: "center", marginTop: 17 }}>{uiText(isEnglish, "Where would you like to use the app?")}</Text>
          <Text style={{ color: "#747E75", fontSize: 12, lineHeight: 20, textAlign: "center", marginTop: 7, maxWidth: 480 }}>{" " + uiText(isEnglish, "Choose a phone or computer. You can change your choice later. Saved plans stay in this browser only.") + " "}</Text>
        </View>

        <View style={{ flexDirection: wide ? "row-reverse" : "column", gap: 12 }}>
          <ChoiceCard
            icon="cellphone"
            title={uiText(isEnglish, "Use on mobile")}
            detail={onWeb ? uiText(isEnglish, "Preview at a phone-friendly size in your browser.") : uiText(isEnglish, "Continue in the Android app on this device.")}
            onPress={() => onChoose("mobile")}
          />
          <ChoiceCard
            icon="desktop-classic"
            title={uiText(isEnglish, "Use on a computer")}
            detail={onWeb ? uiText(isEnglish, "Continue in the current web preview on your computer.") : uiText(isEnglish, "Open the web preview from the Manus dashboard on your computer.")}
            onPress={() => onChoose("computer")}
          />
        </View>

        {showComputerInfo ? (
          <View style={{ backgroundColor: "#FFF3DA", borderRadius: 17, padding: 15, marginTop: 16 }}>
            <Text style={{ color: "#795D2A", fontSize: 12, lineHeight: 20, textAlign: "right" }}>{" " + uiText(isEnglish, "The computer version works on this website. Packs are saved in your browser and don’t sync with the mobile app or other devices.") + " "}</Text>
            <Pressable accessibilityRole="button" onPress={() => onChoose("mobile")} style={({ pressed }) => ({ alignSelf: "flex-start", marginTop: 12, borderRadius: 12, backgroundColor: "#176B56", paddingHorizontal: 15, paddingVertical: 10, opacity: pressed ? 0.82 : 1 })}>
              <Text style={{ color: "#FFFFFF", fontSize: 12, fontWeight: "800" }}>{uiText(isEnglish, "Continue on mobile")}</Text>
            </Pressable>
          </View>
        ) : null}

        <Text style={{ color: "#8B938A", fontSize: 10, lineHeight: 17, textAlign: "center", marginTop: 22 }}>{" " + uiText(isEnglish, "Packs are saved only on this device and browser. They don’t sync across devices.") + " "}</Text>
      </ScrollView>
    </ScreenContainer>
  );
}

export function DeviceModeGate({ children }: { children: React.ReactNode }) {
  const { mode, ready, selectMode } = useDeviceMode();
  const { isEnglish } = useLanguage();
  const [showComputerInfo, setShowComputerInfo] = useState(false);

  const chooseMode = (nextMode: DeviceMode) => {
    if (nextMode === "computer" && Platform.OS !== "web") {
      setShowComputerInfo(true);
      return;
    }
    setShowComputerInfo(false);
    selectMode(nextMode);
  };

  return (
    <View style={{ flex: 1, backgroundColor: "#F8F6F0", direction: isEnglish ? "ltr" : "rtl" }}>
      {ready ? (
        <View style={{ flex: 1, width: "100%", maxWidth: getDeviceModeMaxWidth(mode), alignSelf: "center" }}>
          {children}
        </View>
      ) : null}
      {!ready ? (
        <View style={[StyleSheet.absoluteFill, { alignItems: "center", justifyContent: "center", backgroundColor: "#F8F6F0" }]}>
          <ActivityIndicator color="#176B56" />
        </View>
      ) : mode === null ? (
        <View style={StyleSheet.absoluteFill}>
          <PlatformChoiceScreen onChoose={chooseMode} showComputerInfo={showComputerInfo} />
        </View>
      ) : null}
    </View>
  );
}
