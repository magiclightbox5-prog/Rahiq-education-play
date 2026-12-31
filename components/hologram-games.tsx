import { useCallback, useState } from "react";
import { Pressable, View, Text, StyleSheet } from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { MaterialCommunityIcons as Icon } from "@/components/app-icon";
import { useLanguage } from "@/lib/language";
import { readLetters } from "@/lib/letter-progress";

export function HologramGames() {
  const { isEnglish, language } = useLanguage();
  const router = useRouter();
  const total = isEnglish ? 26 : 28;
  const [count, setCount] = useState(0);
  useFocusEffect(
    useCallback(() => {
      let active = true;
      void readLetters(language).then((chars) => {
        if (active) setCount(chars.length);
      });
      return () => {
        active = false;
      };
    }, [language]),
  );
  return (
    <View style={{ gap: 8 }}>
      <View style={s.titleRow}>
        <Icon name="cube-scan" size={21} color="#176B56" />
        <Text accessibilityRole="header" style={s.heading}>
          {isEnglish ? "Hologram Games" : "ألعاب الهولوغرام"}
        </Text>
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={isEnglish ? "Rahiq Letters" : "رحيق الحروف"}
        onPress={() => router.push("/rahiq-letters")}
        style={({ pressed }) => [s.card, { opacity: pressed ? 0.86 : 1 }]}
      >
        <View style={s.logo}>
          <View style={s.ring} />
          <Text style={s.letter}>{isEnglish ? "A" : "ب"}</Text>
          <Text
            style={{
              position: "absolute",
              top: 5,
              left: 7,
              color: "#B3FFFF",
              fontSize: 15,
            }}
          >
            ✦
          </Text>
          <Text
            style={{
              position: "absolute",
              top: 18,
              right: 6,
              color: "#FFD486",
              fontSize: 10,
            }}
          >
            ✦
          </Text>
        </View>
        <View style={{ flex: 1, alignItems: "flex-start", gap: 4 }}>
          <Text style={s.name}>{isEnglish ? "Rahiq Letters" : "رحيق الحروف"}</Text>
          <Text style={[s.copy, {textAlign: isEnglish ? "left" : "right"}]}>
            {isEnglish
              ? "3D 360° · English letters · Listen & play"
              : "حروف ثلاثية الأبعاد 360° · استمع واختبر نفسك"}
          </Text>
          <View style={s.progress}>
            <Text style={{ color: "#A9F3EF", fontSize: 13, fontWeight: "700" }}>
              {count} / {total}
            </Text>
            <View style={s.track}>
              <View
                style={{
                  backgroundColor: "#5EE7D7",
                  width: ((count / total) * 100 + "%") as `${number}%`,
                  height: 5,
                  borderRadius: 5,
                }}
              />
            </View>
          </View>
        </View>
        <View style={s.play}>
          <Icon name="play" size={27} color="#102842" />
        </View>
      </Pressable>
    </View>
  );
}
const s = StyleSheet.create({
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    flexWrap: "wrap",
  },
  heading: { fontSize: 19, fontWeight: "900", color: "#183C38" },
  sub: {
    color: "#526E65",
    fontSize: 14,
    fontWeight: "600",
    marginRight: "auto",
  },
  card: {
    backgroundColor: "#102842",
    borderRadius: 23,
    padding: 15,
    gap: 12,
    flexDirection: "row",
    alignItems: "center",
    overflow: "hidden",
  },
  logo: {
    height: 74,
    width: 70,
    backgroundColor: "#173A57",
    alignItems: "center",
    borderRadius: 18,
    justifyContent: "center",
  },
  letter: {
    fontSize: 40,
    fontWeight: "bold",
    color: "#98FAFF",
    textShadowColor: "#12B4CF",
    textShadowRadius: 10,
    textShadowOffset: { width: 0, height: 0 },
    marginBottom: 15,
  },
  ring: {
    borderColor: "#4FE2E2",
    borderWidth: 1.5,
    width: 48,
    height: 9,
    borderRadius: 24,
    position: "absolute",
    bottom: 9,
    backgroundColor: "#245178",
  },
  name: { fontSize: 21, fontWeight: "900", color: "#FFFFFF" },
  copy: { fontSize: 14, lineHeight: 21, textAlign: "right", color: "#D3E5F6" },
  progress: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    width: "100%",
    maxWidth: 210,
    marginTop: 3,
  },
  track: {
    height: 5,
    borderRadius: 5,
    backgroundColor: "#42617B",
    alignItems: "flex-end",
    flex: 1,
  },
  play: {
    borderRadius: 25,
    width: 42,
    height: 42,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FFDA82",
  },
});
