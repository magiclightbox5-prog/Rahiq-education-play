import { uiText } from '@/shared/ui-translations';
import { ENGLISH_CURRICULUM } from '@/shared/curriculum-english';
import { curriculumPack, CURRICULUM_MODELS } from '@/shared/curriculum-models';
import { englishText } from '@/shared/english-games';
import { useCallback, useState } from "react";
import { useFocusEffect } from "expo-router";
import { Pressable, ScrollView, Text, View } from "react-native";
import { MaterialCommunityIcons } from "@/components/app-icon";

import { ActivityCard } from "@/components/activity-card";
import { TutaMascot } from "@/components/tuta-mascot";
import { ScreenContainer } from "@/components/screen-container";
import { DeviceModeButton } from "@/components/device-mode-button";
import { useDeviceMode } from "@/lib/device-mode";
import { getSavedPacks, updateSavedImage } from "@/lib/learning-storage";
import { getDeviceModeMaxWidth } from "@/shared/device-mode";
import type { SavedActivityPack, ImageKind } from "@/shared/learning";
import { useLanguage, LanguageButton } from "@/lib/language";

export default function SavedScreen() {
  const { mode } = useDeviceMode();
  const { isEnglish } = useLanguage();
  const [packs, setPacks] = useState<SavedActivityPack[]>([]);
  const [expandedIds, setExpandedIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [imageNotice, setImageNotice] = useState('');
  const updateImage = async (packId: string, methodId: string, kind: ImageKind, url: string) => {
    try { setPacks(await updateSavedImage(packId, methodId, kind, url)); setImageNotice("Image link saved."); } catch { setImageNotice("Couldn’t save the image link."); }
  };

  const refresh = useCallback(async () => {
    setLoading(true);
    const next = await getSavedPacks();
    setPacks(next);
    setLoading(false);
  }, []);

  useFocusEffect(useCallback(() => {
    void refresh();
  }, [refresh]));

  const togglePack = (id: string) => {
    setExpandedIds((current) => current.includes(id)
      ? current.filter((item) => item !== id)
      : [...current, id]);
  };

  return (
    <ScreenContainer edges={["top", "left", "right"]} containerClassName="bg-[#F8F6F0]" safeAreaClassName="bg-[#F8F6F0]">
      <ScrollView contentContainerStyle={{ paddingHorizontal: 18, paddingTop: 18, paddingBottom: 30, maxWidth: getDeviceModeMaxWidth(mode), width: "100%", alignSelf: "center" }} showsVerticalScrollIndicator={false}>
        <View style={{ flexDirection: "row", alignItems: "center", marginBottom: 20 }}>
          <View style={{ width: 46, height: 46, borderRadius: 16, backgroundColor: "#E9F0EA", alignItems: "center", justifyContent: "center", marginLeft: 11 }}>
            <MaterialCommunityIcons name="bookmark-multiple-outline" size={22} color="#176B56" />
          </View>
          <View style={{ flex: 1, alignItems: "flex-end" }}>
            <Text style={{ color: "#21372F", fontSize: 22, fontWeight: "900", textAlign: "auto" }}>{uiText(isEnglish, "My Activities")}</Text>
            <Text style={{ color: "#7B837B", fontSize: 12, marginTop: 4, textAlign: "auto" }}>{uiText(isEnglish, "Your activity packs saved on this device")}</Text>
            <View style={{ flexDirection: "row", gap: 8, alignItems: "center" }}><LanguageButton /><DeviceModeButton /></View>
          </View>
        </View>

        <View style={{ backgroundColor: "#EAF2EC", borderRadius: 17, padding: 13, flexDirection: "row", alignItems: "flex-start", marginBottom: 16 }}>
          <MaterialCommunityIcons name="cellphone-lock" size={18} color="#44765C" style={{ marginLeft: 8, marginTop: 1 }} />
          <Text style={{ flex: 1, color: "#55705F", fontSize: 11, lineHeight: 18, textAlign: "auto" }}>{uiText(isEnglish, "Activity text and image links are stored locally and are not synced between devices. Generated images require a server connection.")}</Text>
        </View>

        {imageNotice ? <Text style={{ textAlign: "auto", color: '#52695E', marginBottom: 8 }}>{uiText(isEnglish,imageNotice)}</Text> : null}
        {loading ? (
          <View style={{ paddingVertical: 50, alignItems: "center" }}>
            <Text style={{ color: "#778078", fontSize: 13 }}>{uiText(isEnglish, "Opening your library…")}</Text>
          </View>
        ) : packs.length === 0 ? (
          <View style={{ backgroundColor: "#FFFFFF", borderWidth: 1, borderColor: "#EAE6DC", borderRadius: 24, padding: 24, alignItems: "center", marginTop: 15 }}>
            <TutaMascot size={96} />
            <Text style={{ color: "#263B32", fontSize: 16, fontWeight: "800", textAlign: "center", marginTop: 10 }}>{uiText(isEnglish, "No saved packs yet")}</Text>
            <Text style={{ color: "#7E867E", fontSize: 12, lineHeight: 20, textAlign: "center", marginTop: 7 }}>{uiText(isEnglish, "Tuta is waiting for your first activity pack. Create one in Lesson Studio, then save it to find it here.")}</Text>
          </View>
        ) : (
          packs.map((storedPack) => {
            const model = storedPack.id.startsWith("curriculum-") ? (isEnglish ? ENGLISH_CURRICULUM : CURRICULUM_MODELS).find(m=>m.gradeId===storedPack.gradeId) : undefined;
            const pack = model ? {...storedPack,...curriculumPack(model),createdAt:storedPack.createdAt,activities:model.activities.map(a=>({...a,images:storedPack.activities.find(b=>b.methodId===a.methodId)?.images ?? a.images}))} : storedPack;
            const expanded = expandedIds.includes(pack.id);
            const date = new Date(pack.createdAt);
            const dateLabel = Number.isNaN(date.getTime()) ? "" : date.toLocaleDateString(isEnglish ? "en" : "ar", { day: "numeric", month: "short" });
            return (
              <View key={pack.id} style={{ backgroundColor: "#FFFFFF", borderRadius: 22, borderWidth: 1, borderColor: "#EAE6DC", padding: 16, marginBottom: 13 }}>
                <Pressable onPress={() => togglePack(pack.id)} accessibilityRole="button" accessibilityState={{ expanded }} style={({ pressed }) => ({ opacity: pressed ? 0.86 : 1 })}>
                  <View style={{ flexDirection: "row", alignItems: "center" }}>
                    <View style={{ width: 39, height: 39, borderRadius: 14, backgroundColor: "#EAF2EC", alignItems: "center", justifyContent: "center", marginLeft: 10 }}>
                      <MaterialCommunityIcons name="book-open-variant" size={19} color="#28745A" />
                    </View>
                    <View style={{ flex: 1, alignItems: "flex-end" }}>
                      <Text style={{ color: "#21372F", fontSize: 18, fontWeight: "800", textAlign: "auto" }}>{pack.title}</Text>
                      <Text style={{ color: "#818981", fontSize: 10, marginTop: 4, textAlign: "auto" }}>{isEnglish?englishText(pack.gradeLabel):pack.gradeLabel} · {isEnglish?englishText(pack.subject):pack.subject}{dateLabel ? ` · ${dateLabel}` : ""}</Text>
                    </View>
                    <MaterialCommunityIcons name={expanded ? "chevron-up" : "chevron-down"} size={21} color="#858D85" style={{ marginRight: 7 }} />
                  </View>
                  <Text numberOfLines={expanded ? 5 : 2} style={{ color: "#59665D", fontSize: 12, lineHeight: 19, textAlign: "auto", marginTop: 12 }}>{pack.learningGoal}</Text>
                  <View style={{ flexDirection: "row", alignItems: "center", marginTop: 10 }}>
                    <View style={{ backgroundColor: "#F2F5F0", borderRadius: 9, paddingHorizontal: 8, paddingVertical: 5, marginLeft: 6 }}><Text style={{ color: "#5D7163", fontSize: 10, fontWeight: "700" }}>{pack.activities.length} {uiText(isEnglish, "activities")}</Text></View>
                    <View style={{ backgroundColor: "#FBF3E5", borderRadius: 9, paddingHorizontal: 8, paddingVertical: 5 }}><Text style={{ color: "#8A6C36", fontSize: 10, fontWeight: "700" }}>{pack.id.startsWith("curriculum-") ? (uiText(isEnglish, "Multiple sessions")) : `${pack.durationMinutes} ${isEnglish ? "min" : "دقيقة"}`}</Text></View>
                  </View>
                </Pressable>
                {expanded ? (
                  <View style={{ borderTopWidth: 1, borderTopColor: "#F0EDE6", marginTop: 14, paddingTop: 13 }}>
                    {pack.activities.map((activity, index) => <ActivityCard key={`${pack.id}-${activity.methodId}-${index}`} activity={activity} index={index} lesson={pack.lesson} gradeId={pack.gradeId} onImage={(kind, url) => void updateImage(pack.id, activity.methodId, kind, url)} initiallyExpanded={false} />)}
                  </View>
                ) : null}
              </View>
            );
          })
        )}
      </ScrollView>
    </ScreenContainer>
  );
}
