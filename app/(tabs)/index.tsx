import { uiText } from '@/shared/ui-translations';
import { HologramGames } from '@/components/hologram-games';
import { englishText } from '@/shared/english-games';
import { useMemo, useState } from "react";
import { useRouter } from "expo-router";
import { ActivityIndicator, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { MaterialCommunityIcons } from "@/components/app-icon";

import { ActivityCard } from "@/components/activity-card";
import { TutaMascot } from "@/components/tuta-mascot";
import { ScreenContainer } from "@/components/screen-container";
import { DeviceModeButton } from "@/components/device-mode-button";
import { useDeviceMode } from "@/lib/device-mode";
import { saveActivityPack } from "@/lib/learning-storage";
import { trpc } from "@/lib/trpc";
import { TECHNIQUES, GRADES, SUBJECTS, isValidLessonText, MAX_LESSON_LENGTH, type TechniqueId, type ImageKind, type SavedActivityPack } from "@/shared/learning";
import { getDeviceModeMaxWidth } from "@/shared/device-mode";
import { LanguageButton, useLanguage } from "@/lib/language";
import { SupabaseProgressPanel } from "@/components/supabase-progress-panel";
import { FriendInviteButton } from "@/components/friend-invite-button";
import { getSectionVisualTheme } from "@/shared/rahiq-visual-identity";

const COLORS = { background: "#F8F6F0", ink: "#21372F", muted: "#768078", green: "#176B56", paleGreen: "#EAF2EC", line: "#EAE6DC", amber: "#EAB953" };
const DURATIONS = [10, 15, 20, 30] as const;
type AppSubject = (typeof SUBJECTS)[number];

function SectionTitle({ number, title, detail }: { number: string; title: string; detail?: string }) {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", marginBottom: 11 }}>
      <View style={{ width: 27, height: 27, borderRadius: 10, backgroundColor: "#EDF1E8", alignItems: "center", justifyContent: "center", marginLeft: 9 }}>
        <Text style={{ color: COLORS.green, fontSize: 12, fontWeight: "800" }}>{number}</Text>
      </View>
      <View style={{ flex: 1, alignItems: "flex-end" }}>
        <Text style={{ color: COLORS.ink, fontSize: 17, fontWeight: "800", textAlign: "auto" }}>{title}</Text>
        {detail ? <Text style={{ color: COLORS.muted, fontSize: 11, marginTop: 3, textAlign: "auto" }}>{detail}</Text> : null}
      </View>
    </View>
  );
}

function ChoiceChip({ label, selected, onPress, color = COLORS.green }: { label: string; selected: boolean; onPress: () => void; color?: string }) {
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ selected }} onPress={onPress} style={({ pressed }) => ({
      borderRadius: 14, paddingHorizontal: 14, paddingVertical: 12, minHeight: 46, marginLeft: 7, marginBottom: 7,
      borderWidth: 1, borderColor: selected ? color : COLORS.line,
      backgroundColor: selected ? `${color}14` : "#FFFFFF", opacity: pressed ? 0.82 : 1,
    })}>
      <Text style={{ color: selected ? color : "#657068", fontSize: 14, fontWeight: selected ? "800" : "600" }}>{label}</Text>
    </Pressable>
  );
}

export default function HomeScreen() {
  const { mode } = useDeviceMode();
  const { isEnglish } = useLanguage();
  const router = useRouter();
  const familyTheme = getSectionVisualTheme("family");
  const assemblyTheme = getSectionVisualTheme("assembly");
  const lightTheme = getSectionVisualTheme("light");
  const [lesson, setLesson] = useState("");
  const [subject, setSubject] = useState<AppSubject>("العلوم");
  const [gradeId, setGradeId] = useState<(typeof GRADES)[number]["id"]>("kg");
  const [durationMinutes, setDurationMinutes] = useState<(typeof DURATIONS)[number]>(15);
  const [selectedMethods, setSelectedMethods] = useState<TechniqueId[]>(TECHNIQUES.map((method) => method.id));
  const [showMethods, setShowMethods] = useState(false);
  const [generatedPack, setGeneratedPack] = useState<SavedActivityPack | null>(null);
  const [isSaved, setIsSaved] = useState(false);
  const [notice, setNotice] = useState("");
  const generate = trpc.learning.generate.useMutation();
  const selectedGrade = useMemo(() => GRADES.find((grade) => grade.id === gradeId) ?? GRADES[0], [gradeId]);
  const lessonIsValid = isValidLessonText(lesson);
  const canGenerate = lessonIsValid && selectedMethods.length > 0 && !generate.isPending;

  const toggleMethod = (id: TechniqueId) => {
    setSelectedMethods((current) => current.includes(id) ? current.filter((methodId) => methodId !== id) : [...current, id]);
  };

  const handleGenerate = async () => {
    setNotice("");
    setIsSaved(false);
    const cleanLesson = lesson.trim();
    if (!isValidLessonText(cleanLesson)) {
      setNotice("Add a topic or lesson section first.");
      return;
    }
    if (selectedMethods.length === 0) {
      setNotice("Choose at least one technology.");
      return;
    }
    try {
      const result = await generate.mutateAsync({ lesson: cleanLesson, subject, gradeId, durationMinutes, methodIds: selectedMethods, language: isEnglish ? "en" : "ar" });
      const nextPack: SavedActivityPack = {
        ...result,
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        createdAt: new Date().toISOString(),
        lesson: cleanLesson,
        subject,
        gradeId,
        gradeLabel: selectedGrade.label,
        durationMinutes,
        methodIds: [...selectedMethods],
      };
      setGeneratedPack(nextPack);
    } catch {
      setNotice("The bundle didn’t finish this time. The lesson text is unchanged—you can try again in a little while.");
    }
  };

  const handleSave = async () => {
    if (!generatedPack) return;
    try {
      await saveActivityPack(generatedPack);
      setIsSaved(true);
      setNotice("The pack has been saved on this device.");
    } catch {
      setNotice("Unable to save right now. Check your device’s storage and try again.");
    }
  };

  const updateImage = (packId: string, methodId: string, kind: ImageKind, url: string) => {
    setGeneratedPack(current => current?.id === packId ? { ...current, activities: current.activities.map(a => a.methodId === methodId ? { ...a, images: { ...a.images, [kind]: url } } : a) } : current);
    setIsSaved(false);
  };
  const setAllMethods = (include: boolean) => setSelectedMethods(include ? TECHNIQUES.map((method) => method.id) : []);

  return (
    <ScreenContainer edges={["top", "left", "right"]} containerClassName="bg-[#F8F6F0]" safeAreaClassName="bg-[#F8F6F0]">
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: 18, paddingTop: 10, paddingBottom: 30, maxWidth: getDeviceModeMaxWidth(mode), width: "100%", alignSelf: "center" }} showsVerticalScrollIndicator={false}>
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 8, marginBottom: 18 }}>
          <View style={{ alignItems: "flex-end", marginLeft:"auto" }}>
            <View style={{ backgroundColor: "#FFF2D6", borderRadius: 13, paddingHorizontal: 10, paddingVertical: 7, flexDirection: "row", alignItems: "center" }}>
              <MaterialCommunityIcons name="lightbulb-on-outline" size={16} color="#B27B27" />
              <Text style={{ color: "#916B2B", fontSize: 11, fontWeight: "700", marginRight: 5 }}>{uiText(isEnglish, "14 techniques")}</Text>
            </View>
            <View style={{ flexDirection: "row", gap: 7, alignItems: "center" }}><LanguageButton /><DeviceModeButton /></View>
          </View>
        </View>

        <View style={{ marginBottom: 10 }}><SectionTitle number="✦" title={uiText(isEnglish, "Choose your Rahiq adventure")} detail={uiText(isEnglish, "Watch · Discover · Play and Learn")} /></View>

        <Pressable accessibilityRole="button" onPress={() => router.push("/(tabs)/play")} style={({ pressed }) => ({ backgroundColor: "#FFEDC1", borderRadius: 24, padding: 16, marginBottom: 16, flexDirection: "row", alignItems: "center", gap: 12, opacity: pressed ? 0.82 : 1 })}>
          <View style={{ width: 72, height: 86, borderRadius: 24, backgroundColor: "#FFF8E8", alignItems: "center", justifyContent: "center", overflow: "hidden" }}><TutaMascot size={58} /></View>
          <View style={{ flex: 1 }}><Text style={{ color: COLORS.ink, fontSize: 20, fontWeight: "900", textAlign: "auto" }}>{uiText(isEnglish, "Let’s play with Tuta!")}</Text><Text style={{ color: "#79501C", fontSize: 13, lineHeight: 21, textAlign: "auto" }}>{uiText(isEnglish, "Tuta guides children through colors, shapes, and dot games")}</Text></View>
          <MaterialCommunityIcons name="play-circle" size={34} color="#9B5414" />
        </Pressable>
        <Pressable accessibilityRole="button" onPress={() => router.push("/family-games")} style={({pressed})=>({backgroundColor:familyTheme.stage,borderColor:familyTheme.border,borderWidth:1,borderRadius:24,padding:16,marginBottom:16,flexDirection:"row",alignItems:"center",gap:12,opacity:pressed?.82:1})}>
          <View style={{width:72,height:86,borderRadius:24,backgroundColor:familyTheme.accentSoft,alignItems:"center",justifyContent:"center"}}><MaterialCommunityIcons name="account-group" size={43} color={familyTheme.accent}/></View>
          <View style={{flex:1}}><Text style={{color:COLORS.ink,fontSize:20,fontWeight:"900",textAlign:"auto"}}>{isEnglish?"Rahiq & Family Games":"ألعاب رحيق والعائلة"}</Text><Text style={{color:familyTheme.accent,fontSize:13,lineHeight:21,textAlign:"auto"}}>{isEnglish?"Professions and social stories":"المهن والرحيق الاجتماعي"}</Text></View>
        </Pressable>
        <View style={{ backgroundColor: "#FFFDF7", borderRadius: 28, borderWidth: 1, borderColor: "#E9DFC7", padding: 13, marginBottom: 16, gap: 10 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 5, paddingVertical: 4 }}>
          <MaterialCommunityIcons name="lightbulb-on-outline" size={28} color="#B27B27" />
          <View style={{ flex: 1 }}><Text style={{ color: COLORS.ink, fontSize: 21, fontWeight: "900", textAlign: "auto" }}>{isEnglish ? "Rahiq Games & The Lightbox" : "ألعاب رحيق والصندوق الضوئي"}</Text><Text style={{ color: "#7B6A46", fontSize: 12, lineHeight: 18, textAlign: "auto" }}>{isEnglish ? "Assembly, light and coloring games" : "ألعاب التركيب والضوء والتلوين"}</Text></View>
        </View>
        <Pressable accessibilityRole="button" onPress={()=>router.push("/assembly-games")} style={({pressed})=>({backgroundColor:assemblyTheme.stage,borderColor:assemblyTheme.border,borderWidth:1,borderRadius:24,padding:16,marginBottom:2,flexDirection:"row",alignItems:"center",gap:12,opacity:pressed?.82:1})}>
          <View style={{width:72,height:86,borderRadius:24,backgroundColor:assemblyTheme.accentSoft,alignItems:"center",justifyContent:"center"}}><MaterialCommunityIcons name="puzzle" size={43} color={assemblyTheme.accent}/></View>
          <View style={{flex:1}}><Text style={{color:COLORS.ink,fontSize:20,fontWeight:"900",textAlign:"auto"}}>{isEnglish?"Rahiq Assembly Games":"ألعاب رحيق التركيبية"}</Text><Text style={{color:assemblyTheme.accent,fontSize:13,lineHeight:21,textAlign:"auto"}}>{isEnglish?"Assemble animals · Assemble dinosaurs":"ركّب الحيوانات · ركّب الديناصورات"}</Text></View>
          <MaterialCommunityIcons name="play-circle" size={32} color={assemblyTheme.accent}/>
        </Pressable>
        <Pressable accessibilityRole="button" onPress={()=>router.push("/light-coloring")} style={({pressed})=>({backgroundColor:lightTheme.stage,borderColor:lightTheme.border,borderWidth:1,borderRadius:24,padding:16,marginBottom:2,flexDirection:"row",alignItems:"center",gap:12,opacity:pressed?.82:1})}>
          <View style={{width:72,height:86,borderRadius:24,backgroundColor:lightTheme.accentSoft,alignItems:"center",justifyContent:"center"}}><MaterialCommunityIcons name="palette" size={43} color={lightTheme.accent}/></View>
          <View style={{flex:1}}><Text style={{color:COLORS.ink,fontSize:20,fontWeight:"900",textAlign:"auto"}}>{isEnglish?"Rahiq Light & Coloring":"رحيق الضوء والتلوين"}</Text><Text style={{color:lightTheme.accent,fontSize:13,lineHeight:21,textAlign:"auto"}}>{isEnglish?"Color by number":"لوّن بالأرقام"}</Text></View>
          <MaterialCommunityIcons name="play-circle" size={32} color={lightTheme.accent}/>
        </Pressable>
        </View>
        <View style={{ marginBottom: 16 }}><HologramGames /></View>
        <View style={{ marginTop: 2, marginBottom: 10 }}><SectionTitle number="+" title={uiText(isEnglish, "More ways to learn")} detail={uiText(isEnglish, "Progress, friends and teaching tools")} /></View>
        <FriendInviteButton isEnglish={isEnglish} />
        <SupabaseProgressPanel isEnglish={isEnglish} />
        <Pressable accessibilityRole="button" onPress={() => router.push("/(tabs)/curriculum")} style={{ backgroundColor: "#EAF2EC", borderRadius: 22, padding: 16, marginBottom: 16, flexDirection: "row", alignItems: "center", gap: 12 }}>
          <MaterialCommunityIcons name="bookshelf" size={38} color={COLORS.green}/><View style={{flex:1}}><Text style={{color:COLORS.ink,fontSize:19,fontWeight:"900",textAlign: "auto"}}>{uiText(isEnglish, "Educational Templates Library")}</Text><Text style={{color:COLORS.green,fontSize:13,lineHeight:21,textAlign: "auto"}}>{uiText(isEnglish, "Kindergarten to Grade 8 · 126 ready-to-use activities")}</Text></View><MaterialCommunityIcons name={isEnglish ? "chevron-right" : "chevron-left"} size={25} color={COLORS.green}/>
        </Pressable>
        <View style={{ backgroundColor: COLORS.green, borderRadius: 26, padding: 20, marginBottom: 22, overflow: "hidden" }}>
          <View style={{ position: "absolute", right: -18, top: -28, width: 104, height: 104, borderRadius: 52, backgroundColor: "#FFFFFF12" }} />
          <View style={{ position: "absolute", right: 33, top: 31, width: 8, height: 8, borderRadius: 4, backgroundColor: COLORS.amber }} />
          <View style={{ position: "absolute", right: 62, top: 51, width: 5, height: 5, borderRadius: 3, backgroundColor: "#DCE8C8" }} />
          <Text style={{ color: "#D7E8D6", fontSize: 12, fontWeight: "700", textAlign: "auto" }}>{uiText(isEnglish, "Lesson setup • for teachers and parents")}</Text>
          <Text style={{ color: "#FFFFFF", fontSize: 22, fontWeight: "900", lineHeight: 31, textAlign: "auto", marginTop: 7 }}>{uiText(isEnglish, "Turn your idea into")}{"\n"}{uiText(isEnglish, "activities that light up learning")}</Text>
          <Text style={{ color: "#DDEBE3", fontSize: 12, lineHeight: 20, textAlign: "auto", marginTop: 9, maxWidth: 310, alignSelf: "flex-end" }}>{" " + uiText(isEnglish, "Enter a learning topic, choose a grade level and tools, and we’ll suggest games and activities to try.") + " "}</Text>
        </View>

        <View style={{ backgroundColor: "#FFFFFF", borderRadius: 24, borderWidth: 1, borderColor: COLORS.line, padding: 17, marginBottom: 18 }}>
          <SectionTitle number="1" title={uiText(isEnglish, "Which lesson should we light up?")} detail={uiText(isEnglish, "A concept or short excerpt from the material")} />
          <TextInput
            value={lesson}
            onChangeText={(value) => { setLesson(value.slice(0, MAX_LESSON_LENGTH)); setNotice(""); }}
            placeholder={uiText(isEnglish, "Example: A plant has roots, a stem, and leaves, and each part has a job…")}
            placeholderTextColor="#9AA19A"
            multiline
            textAlign={isEnglish?"left":"right"}
            textAlignVertical="top"
            maxLength={MAX_LESSON_LENGTH}
            style={{ minHeight: 112, borderRadius: 17, backgroundColor: "#F8F7F3", borderWidth: 1, borderColor: "#F0EDE6", paddingHorizontal: 14, paddingVertical: 13, color: COLORS.ink, fontSize: 14, lineHeight: 22, writingDirection: isEnglish?"ltr":"rtl" }}
          />
          <View style={{ flexDirection: "row", justifyContent: "space-between", marginTop: 7 }}>
            <Text style={{ color: "#9A9E97", fontSize: 10 }}>{uiText(isEnglish, "Don’t enter the child’s name or personal information.")}</Text>
            <Text style={{ color: "#9A9E97", fontSize: 10 }}>{lesson.length}/6000</Text>
          </View>

          <View style={{ marginTop: 20 }}>
            <SectionTitle number="2" title={uiText(isEnglish, "Choose a subject and grade level")} />
            <Text style={{ color: "#848B84", fontSize: 11, textAlign: "auto", marginBottom: 7 }}>{uiText(isEnglish, "Subject")}</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ flexDirection: "row", paddingBottom: 2 }}>
              {SUBJECTS.map((item) => <ChoiceChip key={item} label={isEnglish?englishText(item):item} selected={subject === item} onPress={() => setSubject(item)} />)}
            </ScrollView>
            <Text style={{ color: "#848B84", fontSize: 11, textAlign: "auto", marginTop: 8, marginBottom: 7 }}>{uiText(isEnglish, "Class")}</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ flexDirection: "row", paddingBottom: 2 }}>
              {GRADES.map((grade) => <ChoiceChip key={grade.id} label={isEnglish?englishText(grade.label):grade.short} selected={gradeId === grade.id} onPress={() => setGradeId(grade.id)} />)}
            </ScrollView>
          </View>

          <View style={{ marginTop: 18 }}>
            <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
              <Text style={{ color: "#848B84", fontSize: 11 }}>{uiText(isEnglish, "Estimated lesson time")}</Text>
              <View style={{ flexDirection: "row", alignItems: "center" }}>
                <MaterialCommunityIcons name="clock-outline" size={15} color="#849087" />
                <Text style={{ color: "#849087", fontSize: 11, marginRight: 5 }}>{uiText(isEnglish, "Choose what works for you")}</Text>
              </View>
            </View>
            <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
              {DURATIONS.map((minutes) => <ChoiceChip key={minutes} label={`${minutes} ${isEnglish ? "min" : "دقيقة"}`} selected={durationMinutes === minutes} onPress={() => setDurationMinutes(minutes)} />)}
            </View>
          </View>
        </View>

        <View style={{ backgroundColor: "#FFFFFF", borderRadius: 24, borderWidth: 1, borderColor: COLORS.line, padding: 17, marginBottom: 18 }}>
          <Pressable onPress={() => setShowMethods((value) => !value)} style={({ pressed }) => ({ flexDirection: "row", alignItems: "center", opacity: pressed ? 0.8 : 1 })}>
            <View style={{ flex: 1, alignItems: "flex-end" }}>
              <Text style={{ color: COLORS.ink, fontSize: 15, fontWeight: "800", textAlign: "auto" }}>{uiText(isEnglish, "The 14 learning techniques")}</Text>
              <Text style={{ color: COLORS.muted, fontSize: 11, marginTop: 4, textAlign: "auto" }}>{uiText(isEnglish, "Choose what you’d like to turn into an activity.")}</Text>
            </View>
            <View style={{ backgroundColor: COLORS.paleGreen, borderRadius: 13, paddingHorizontal: 10, paddingVertical: 7, marginRight: 10 }}>
              <Text style={{ color: COLORS.green, fontWeight: "800", fontSize: 12 }}>{selectedMethods.length}{" " + uiText(isEnglish, "selected") + ""}</Text>
            </View>
            <MaterialCommunityIcons name={showMethods ? "chevron-up" : "chevron-down"} size={22} color="#7E877F" />
          </Pressable>

          {showMethods ? (
            <View style={{ marginTop: 14 }}>
              <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
                <Text style={{ color: "#6F786F", fontSize: 11 }}>{uiText(isEnglish, "The 14 techniques in the file")}</Text>
                <View style={{ flexDirection: "row" }}>
                  <Pressable onPress={() => setAllMethods(true)}><Text style={{ color: COLORS.green, fontWeight: "800", fontSize: 11, marginLeft: 14 }}>{uiText(isEnglish, "Select all")}</Text></Pressable>
                  <Pressable onPress={() => setAllMethods(false)}><Text style={{ color: "#8B918B", fontWeight: "700", fontSize: 11 }}>{uiText(isEnglish, "Clear")}</Text></Pressable>
                </View>
              </View>
              <View style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between" }}>
                {TECHNIQUES.map((method) => {
                  const selected = selectedMethods.includes(method.id);
                  return (
                    <Pressable key={method.id} accessibilityRole="button" accessibilityState={{ selected }} onPress={() => toggleMethod(method.id)} style={({ pressed }) => ({ width: "48.5%", minHeight: 58, marginBottom: 8, borderRadius: 15, borderWidth: 1, borderColor: selected ? method.color : COLORS.line, backgroundColor: selected ? `${method.color}12` : "#FCFBF8", flexDirection: "row", alignItems: "center", paddingHorizontal: 10, opacity: pressed ? 0.82 : 1 })}>
                      <View style={{ width: 30, height: 30, borderRadius: 10, backgroundColor: `${method.color}22`, marginLeft: 7, alignItems: "center", justifyContent: "center" }}><MaterialCommunityIcons name={method.icon} size={20} color={method.color} /></View>
                      <Text numberOfLines={2} style={{ flex: 1, color: selected ? COLORS.ink : "#707870", fontSize: 13, fontWeight: selected ? "800" : "600", textAlign: "auto" }}>{isEnglish?englishText(method.name):method.name}</Text>
                      <MaterialCommunityIcons name={selected ? "check-circle" : "circle-outline"} size={16} color={selected ? method.color : "#B9BDB7"} style={{ marginRight: 5 }} />
                    </Pressable>
                  );
                })}
              </View>
              <View style={{ backgroundColor: '#EAF2EC', padding: 12, borderRadius: 14, marginTop: 8 }}><Text style={{ color: COLORS.green, fontWeight: '800', textAlign: "auto" }}>{uiText(isEnglish, "Each technique has two connected stages.")}</Text><Text style={{ color: COLORS.muted, textAlign: "auto", lineHeight: 20, marginTop: 4 }}>{uiText(isEnglish, "Watch and remember with a hologram → apply and recreate through shadow play or a hands-on activity. The first ten techniques are for the transparent strip, and the last four are for related activities.")}</Text></View>
            </View>
          ) : null}
        </View>

        <Pressable accessibilityRole="button" disabled={!canGenerate} accessibilityState={{ disabled: !canGenerate }} onPress={handleGenerate} style={({ pressed }) => ({
          backgroundColor: generate.isPending ? "#7FA99C" : canGenerate ? COLORS.green : "#A7B8AF", minHeight: 58, borderRadius: 19,
          flexDirection: "row", alignItems: "center", justifyContent: "center", marginBottom: 10,
          opacity: pressed ? 0.88 : 1, shadowColor: COLORS.green, shadowOpacity: canGenerate ? 0.16 : 0,
          shadowRadius: 10, shadowOffset: { width: 0, height: 5 }, elevation: 2,
        })}>
          {generate.isPending ? <ActivityIndicator color="#FFFFFF" size="small" /> : <MaterialCommunityIcons name="creation" size={20} color="#FFF8E9" />}
          <Text style={{ color: "#FFFFFF", fontSize: 15, fontWeight: "800", marginRight: 9 }}>{generate.isPending ? uiText(isEnglish, "Let’s put our bright ideas in order…") : uiText(isEnglish, "Create an activity pack")}</Text>
        </Pressable>
        {!generate.isPending && !lessonIsValid ? (
          <Text style={{ color: "#8B918B", fontSize: 11, lineHeight: 18, textAlign: "center", marginBottom: 8 }}>{" " + uiText(isEnglish, "Enter a topic or part of the lesson using at least 3 characters to enable the button.") + " "}</Text>
        ) : !generate.isPending && selectedMethods.length === 0 ? (
          <Text style={{ color: "#8B918B", fontSize: 11, lineHeight: 18, textAlign: "center", marginBottom: 8 }}>{" " + uiText(isEnglish, "Choose at least one learning technology to enable the button.") + " "}</Text>
        ) : null}
        <Text style={{ color: "#969B94", fontSize: 10, lineHeight: 17, textAlign: "center", marginBottom: 17 }}>{" " + uiText(isEnglish, "When requested, the lesson text is sent to the built-in AI service to generate ideas. Don’t enter personal information, and review activities before using them.") + " "}</Text>

        {notice ? (
          <View style={{ backgroundColor: isSaved ? "#E9F3EC" : "#FFF1E7", borderRadius: 14, paddingHorizontal: 14, paddingVertical: 11, marginBottom: 14 }}>
            <Text style={{ color: isSaved ? "#286B4F" : "#9D6237", fontSize: 12, lineHeight: 19, textAlign: "auto" }}>{uiText(isEnglish,notice)}</Text>
          </View>
        ) : null}

        {generatedPack ? (
          <View style={{ marginTop: 7 }}>
            <View style={{ backgroundColor: "#EAF2EC", borderRadius: 24, padding: 17, marginBottom: 14 }}>
              <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" }}>
                <View style={{ flex: 1, alignItems: "flex-end" }}>
                  <Text style={{ color: COLORS.green, fontSize: 11, fontWeight: "800" }}>{uiText(isEnglish, "Ready-to-use review pack")}</Text>
                  <Text style={{ color: COLORS.ink, fontSize: 20, fontWeight: "900", textAlign: "auto", marginTop: 5 }}>{generatedPack.title}</Text>
                </View>
                <View style={{ width: 40, height: 40, borderRadius: 14, backgroundColor: "#FFFFFF", alignItems: "center", justifyContent: "center", marginRight: 9 }}>
                  <MaterialCommunityIcons name="lightbulb-on-outline" size={21} color="#C28B31" />
                </View>
              </View>
              <Text style={{ color: "#4E6256", fontSize: 13, lineHeight: 21, textAlign: "auto", marginTop: 10 }}>{generatedPack.learningGoal}</Text>
              <View style={{ flexDirection: "row", flexWrap: "wrap", marginTop: 12 }}>
                {[isEnglish?englishText(generatedPack.gradeLabel):generatedPack.gradeLabel, isEnglish?englishText(generatedPack.subject):generatedPack.subject, `${generatedPack.durationMinutes} ${isEnglish?"min":"دقيقة"}`, `${generatedPack.activities.length} ${isEnglish?"activities":"نشاط"}`].map((label) => (
                  <View key={label} style={{ backgroundColor: "#FFFFFFB8", borderRadius: 10, paddingHorizontal: 9, paddingVertical: 6, marginLeft: 6, marginBottom: 5 }}>
                    <Text style={{ color: "#53665B", fontSize: 10, fontWeight: "700" }}>{label}</Text>
                  </View>
                ))}
              </View>
              <View style={{ borderTopWidth: 1, borderTopColor: "#D9E6DC", marginTop: 8, paddingTop: 12, flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
                <View style={{ flexDirection: "row", alignItems: "center", flex: 1 }}>
                  <MaterialCommunityIcons name="shield-check-outline" size={17} color="#4E7660" />
                  <Text style={{ color: "#55705E", fontSize: 10, lineHeight: 16, marginRight: 5, flex: 1, textAlign: "auto" }}>{uiText(isEnglish, "Creative draft; choose what works for the lesson and review it for educational suitability.")}</Text>
                </View>
                <Pressable onPress={handleSave} disabled={isSaved} style={({ pressed }) => ({ backgroundColor: isSaved ? "#DCE9DD" : COLORS.green, borderRadius: 12, paddingHorizontal: 11, paddingVertical: 9, marginRight: 8, flexDirection: "row", alignItems: "center", opacity: pressed ? 0.82 : 1 })}>
                  <MaterialCommunityIcons name={isSaved ? "check" : "bookmark-outline"} size={15} color={isSaved ? COLORS.green : "#FFFFFF"} />
                  <Text style={{ color: isSaved ? COLORS.green : "#FFFFFF", fontSize: 10, fontWeight: "800", marginRight: 4 }}>{isSaved ? uiText(isEnglish, "Saved") : uiText(isEnglish, "Save")}</Text>
                </Pressable>
              </View>
            </View>
            <Text style={{ color: COLORS.ink, fontSize: 16, fontWeight: "900", textAlign: "auto", marginBottom: 10 }}>{uiText(isEnglish, "Activity ideas")}</Text>
            {generatedPack.activities.map((activity, index) => <ActivityCard key={`${generatedPack.id}-${activity.methodId}-${index}`} activity={activity} index={index} lesson={generatedPack.lesson} gradeId={generatedPack.gradeId} onImage={(kind, url) => updateImage(generatedPack.id, activity.methodId, kind, url)} initiallyExpanded={index === 0} />)}
            <Text style={{ color: "#919790", fontSize: 10, textAlign: "center", lineHeight: 17, marginTop: 2, marginBottom: 8 }}>{" " + uiText(isEnglish, "This pack includes options—you don’t need to do every activity in one lesson.") + " "}</Text>
          </View>
        ) : null}

        <View style={{ borderTopWidth: 1, borderTopColor: "#EAE6DC", marginTop: 9, paddingTop: 14, flexDirection: "row", alignItems: "center", justifyContent: "center" }}>
          <MaterialCommunityIcons name="lock-outline" size={14} color="#91978F" />
          <Text style={{ color: "#8F968E", fontSize: 10, marginRight: 5 }}>{uiText(isEnglish, "Package text and image links are saved on your device.")}</Text>
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}
