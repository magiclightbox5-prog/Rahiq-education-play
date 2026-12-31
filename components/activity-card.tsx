import { uiText } from '@/shared/ui-translations';
import { useLanguage } from '@/lib/language';
import { englishText } from '@/shared/english-games';
import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { MaterialCommunityIcons } from "@/components/app-icon";

import { ActivityPlay } from "@/components/activity-play";
import { ExerciseImages } from "@/components/exercise-images";
import { ALL_METHODS, type GeneratedActivity, type ImageKind } from "@/shared/learning";

type ActivityCardProps = {
  activity: GeneratedActivity;
  index: number;
  initiallyExpanded?: boolean;
  lesson: string;
  gradeId: string;
  onImage?: (kind: ImageKind, url: string) => void;
};

export function ActivityCard({ activity, index, initiallyExpanded = false, lesson, gradeId, onImage }: ActivityCardProps) {
  const {isEnglish}=useLanguage();
  const [expanded, setExpanded] = useState(initiallyExpanded);
  const [playing, setPlaying] = useState(false);
  const method = ALL_METHODS.find((item) => item.id === activity.methodId);
  const accent = method?.color ?? "#2B806B";

  return (
    <View style={{
      marginBottom: 12,
      backgroundColor: "#FFFFFF",
      borderRadius: 22,
      borderWidth: 1,
      borderColor: "#ECE8DF",
      overflow: "hidden",
      shadowColor: "#243D35",
      shadowOpacity: 0.04,
      shadowRadius: 10,
      shadowOffset: { width: 0, height: 4 },
      elevation: 1,
    }}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded }}
        onPress={() => setExpanded((value) => !value)}
        style={({ pressed }) => ({
          paddingHorizontal: 16,
          paddingVertical: 15,
          flexDirection: "row",
          alignItems: "center",
          opacity: pressed ? 0.86 : 1,
        })}
      >
        <View style={{
          width: 40,
          height: 40,
          borderRadius: 14,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: `${accent}18`,
          marginLeft: 12,
        }}>
          <Text style={{ color: accent, fontSize: 17, fontWeight: "800" }}>
            {String(index + 1).padStart(2, "0")}
          </Text>
        </View>
        <View style={{ flex: 1, alignItems: "flex-end" }}>
          <Text style={{ color: "#778078", fontSize: 11, fontWeight: "700", marginBottom: 4 }}>
            {method ? (isEnglish ? englishText(method.name) : method.name) : uiText(isEnglish, "Learning activity")} · {isEnglish ? englishText(method?.code ?? "") : method?.code ?? ""}
          </Text>
          <Text style={{ color: "#20372F", fontSize: 16, fontWeight: "800", textAlign: "auto" }}>
            {activity.title}
          </Text>
        </View>
        <View style={{ marginRight: 10 }}>
          <MaterialCommunityIcons
            name={expanded ? "chevron-up" : "chevron-down"}
            size={22}
            color="#79827B"
          />
        </View>
      </Pressable>

      {expanded && (
        <View style={{ paddingHorizontal: 16, paddingBottom: 16 }}>
          <View style={{ height: 1, backgroundColor: "#F0EDE7", marginBottom: 13 }} />
          <Text style={{ color: "#46534B", fontSize: 14, lineHeight: 22, textAlign: "auto" }}>
            {activity.goal}
          </Text>

          {activity.phases && <View style={{ marginTop: 14, gap: 8 }}>
            {([[uiText(isEnglish, "1. Watch and Save — Hologram"), activity.phases.watch], [uiText(isEnglish, "2. The App and Putting It Back Together"), activity.phases.apply], [uiText(isEnglish, "Check and Compare"), activity.phases.verify]] as const).map(([label, text]) => <View key={label} style={{ backgroundColor: '#F6F4EF', padding: 12, borderRadius: 12 }}><Text style={{ textAlign: "auto", fontWeight: '800', color: accent }}>{label}</Text><Text style={{ textAlign: "auto", color: '#46534B', lineHeight: 21, marginTop: 4 }}>{text}</Text></View>)}
          </View>}
          <ExerciseImages activity={activity} lesson={lesson} gradeId={gradeId} onImage={onImage}/>
          <Pressable accessibilityRole="button" onPress={() => setPlaying(true)} style={({ pressed }) => ({ minHeight: 50, backgroundColor: "#176B56", borderRadius: 16, alignItems: "center", justifyContent: "center", flexDirection: "row", gap: 8, marginTop: 13, opacity: pressed ? 0.82 : 1 })}><MaterialCommunityIcons name="play-circle-outline" size={24} color="#FFF"/><Text style={{ color: "#FFF", fontSize: 16, fontWeight: "800" }}>{uiText(isEnglish, "Show the activity to your child")}</Text></Pressable>
          <Text style={{ color: accent, fontSize: 12, fontWeight: "800", textAlign: "auto", marginTop: 15, marginBottom: 7 }}>{" " + uiText(isEnglish, "How do we play?") + " "}</Text>
          {activity.steps.map((step, stepIndex) => (
            <View key={`${stepIndex}-${step}`} style={{ flexDirection: "row", alignItems: "flex-start", marginBottom: 7 }}>
              <View style={{ width: 20, height: 20, borderRadius: 10, backgroundColor: `${accent}18`, alignItems: "center", justifyContent: "center", marginLeft: 8, marginTop: 1 }}>
                <Text style={{ color: accent, fontSize: 10, fontWeight: "800" }}>{stepIndex + 1}</Text>
              </View>
              <Text style={{ flex: 1, color: "#46534B", fontSize: 13, lineHeight: 21, textAlign: "auto" }}>{step}</Text>
            </View>
          ))}

          <View style={{ backgroundColor: "#F6F4EF", borderRadius: 14, padding: 12, marginTop: 8 }}>
            <Text style={{ color: "#788179", fontSize: 11, fontWeight: "700", textAlign: "auto", marginBottom: 5 }}>{uiText(isEnglish, "Materials")}</Text>
            <Text style={{ color: "#3D4C44", fontSize: 13, lineHeight: 20, textAlign: "auto" }}>
              {activity.materials.join(" · ")}
            </Text>
          </View>

          <View style={{ flexDirection: "row", alignItems: "flex-start", marginTop: 12 }}>
            <MaterialCommunityIcons name="help-circle-outline" size={19} color="#D28A39" style={{ marginLeft: 7, marginTop: 1 }} />
            <Text style={{ flex: 1, color: "#45544B", fontSize: 13, lineHeight: 20, textAlign: "auto" }}>
              <Text style={{ fontWeight: "800", color: "#9A672C" }}>{"" + uiText(isEnglish, "Verification question:") + " "}</Text>{activity.checkQuestion}
            </Text>
          </View>
          <View style={{ flexDirection: "row", alignItems: "flex-start", marginTop: 10 }}>
            <MaterialCommunityIcons name="account-child-outline" size={19} color="#6E80AE" style={{ marginLeft: 7, marginTop: 1 }} />
            <Text style={{ flex: 1, color: "#59635D", fontSize: 12, lineHeight: 19, textAlign: "auto" }}>
              <Text style={{ fontWeight: "800", color: "#5D6F9B" }}>{"" + uiText(isEnglish, "For the selected age:") + " "}</Text>{activity.ageAdaptation}
            </Text>
          </View>
        </View>
      )}
      {playing && <ActivityPlay activity={activity} visible={playing} close={() => setPlaying(false)} />}
    </View>
  );
}
