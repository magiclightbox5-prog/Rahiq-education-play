import { useState, useEffect } from "react";
import {
  Pressable,
  View,
  Text,
  ActivityIndicator,
  StyleSheet,
} from "react-native";
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { MaterialCommunityIcons as Icon } from "@/components/app-icon";
import { LetterStage } from "@/components/letter-stage";
import { readLetters } from "@/lib/letter-progress";
import { currentMusicTrack, startMusic, stopMusic } from "@/lib/game-sounds";
import { useLanguage } from "@/lib/language";
import game from "@/assets/letters/game";

export default function RahiqLetters() {
  const router = useRouter();
  const { language, isEnglish, toggleLanguage } = useLanguage();
  const [content, setContent] = useState<{language: string; html: string} | null>(null);
  const html = content?.language === language ? content.html : "";
  useEffect(() => {
    const playing = !!currentMusicTrack();
    stopMusic();
    return () => { if (playing) void startMusic().catch(() => {}); };
  }, []);
  useEffect(() => {
    let active = true;
    void readLetters(language).then(chars => {
      if (active) setContent({ language, html: game.replace("<head>", () =>
        "<head><script>window.__rahiqLanguage=" + JSON.stringify(language) +
        ";window.__rahiqInitial=" + JSON.stringify(chars) + "</script>") });
    });
    return () => { active = false; };
  }, [language]);
  function close() {
    if (router.canGoBack()) router.back();
    else router.replace("/(tabs)");
  }
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#091A34" }}>
      <View style={[s.header, {flexDirection: "row"}]}>
        <Pressable
          onPress={close}
          accessibilityRole="button"
          accessibilityLabel={isEnglish ? "Back to Rahiq" : "العودة إلى رحيق"}
          style={s.back}
        >
          <Icon name={isEnglish ? "chevron-left" : "chevron-right"} color="#102842" size={22} />
          <Text style={s.backText}>{isEnglish ? "Back" : "رجوع"}</Text>
        </Pressable>
        <Text style={s.title}>{isEnglish ? "Rahiq Letters" : "رحيق الحروف"}</Text>
        <Pressable accessibilityRole="button" accessibilityLabel={isEnglish ? "Switch to Arabic" : "التبديل إلى الإنجليزية"} onPress={toggleLanguage} style={s.back}><Text style={s.backText}>{isEnglish ? "العربية" : "English"}</Text></Pressable>
      </View>
      {html ? (
        <LetterStage key={language} html={html} language={language} />
      ) : (
        <ActivityIndicator style={{ flex: 1 }} color="#7CECE2" />
      )}
    </SafeAreaView>
  );
}
const s = StyleSheet.create({
  header: {
    backgroundColor: "#102842",
    paddingHorizontal: 14,
    paddingVertical: 10,
    flexDirection: "row-reverse",
    justifyContent: "space-between",
    alignItems: "center",
  },
  title: { fontSize: 20, fontWeight: "900", color: "#FFF" },
  back: {
    height: 40,
    width: 80,
    backgroundColor: "#CCF7F3",
    justifyContent: "center",
    alignItems: "center",
    flexDirection: "row-reverse",
    borderRadius: 15,
  },
  backText: { fontSize: 16, fontWeight: "700", color: "#102842" },
});
