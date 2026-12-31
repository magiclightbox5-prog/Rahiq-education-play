import { uiText } from '@/shared/ui-translations';
import { useLanguage } from '@/lib/language';
import { englishText } from '@/shared/english-games';
import { useEffect, useState } from "react";
import { Image, StyleSheet, Text, View } from "react-native";
import Svg, { Path, Circle, Rect } from "react-native-svg";
import { MaterialCommunityIcons as Icon } from "@/components/app-icon";
import { OUTFIT_STYLES, type TutaOutfit } from "@/shared/play-games";

export type TutaPose = "idle" | "happy" | "sad" | "determined" | "guide";

type Props = {
  animated?: boolean;
  size?: number;
  pose?: TutaPose;
  outfit?: TutaOutfit;
  label?: string;
  subtitle?: string;
  showBubble?: boolean;
  showOutfitBadge?: boolean;
  motion?: "wave" | "explain" | "celebrate" | "talk" | "blink";
};

const TUTA_SOURCES: Record<TutaPose, number> = {
  idle: require("../assets/images/tuta-idle.png"),
  happy: require("../assets/images/tuta-reaction-joy.png"),
  sad: require("../assets/images/tuta-reaction-sad.png"),
  determined: require("../assets/images/tuta-reaction-determined.png"),
  guide: require("../assets/images/tuta-reaction-guide.png"),
};

const CLAP_FRAME=require("../assets/images/tuta-reaction-clap.png");
const MOTION_FRAMES = {
  wave: [require("../assets/images/tuta-wave-0.png"), require("../assets/images/tuta-wave-1.png"), require("../assets/images/tuta-wave-2.png"), require("../assets/images/tuta-wave-3.png")],
  explain: [require("../assets/images/tuta-explain-0.png"), require("../assets/images/tuta-explain-1.png"), require("../assets/images/tuta-explain-2.png"), require("../assets/images/tuta-explain-3.png")],
  celebrate: [require("../assets/images/tuta-celebrate-0.png"), require("../assets/images/tuta-celebrate-1.png"), require("../assets/images/tuta-celebrate-2.png"), require("../assets/images/tuta-celebrate-3.png")],
  talk: [require("../assets/images/tuta-talk-0.png"), require("../assets/images/tuta-talk-1.png"), require("../assets/images/tuta-talk-2.png"), require("../assets/images/tuta-talk-3.png")],
  blink: [require("../assets/images/tuta-blink-0.png"), require("../assets/images/tuta-blink-1.png"), require("../assets/images/tuta-blink-2.png"), require("../assets/images/tuta-blink-3.png")],
};

const WARDROBE_MASKS: Record<number,number> = {
  [require("../assets/images/tuta-blink-0.png")]: require("../assets/images/wardrobe/tuta-blink-0.png"),
  [require("../assets/images/tuta-blink-1.png")]: require("../assets/images/wardrobe/tuta-blink-1.png"),
  [require("../assets/images/tuta-blink-2.png")]: require("../assets/images/wardrobe/tuta-blink-2.png"),
  [require("../assets/images/tuta-blink-3.png")]: require("../assets/images/wardrobe/tuta-blink-3.png"),
  [require("../assets/images/tuta-celebrate-0.png")]: require("../assets/images/wardrobe/tuta-celebrate-0.png"),
  [require("../assets/images/tuta-celebrate-1.png")]: require("../assets/images/wardrobe/tuta-celebrate-1.png"),
  [require("../assets/images/tuta-celebrate-2.png")]: require("../assets/images/wardrobe/tuta-celebrate-2.png"),
  [require("../assets/images/tuta-celebrate-3.png")]: require("../assets/images/wardrobe/tuta-celebrate-3.png"),
  [require("../assets/images/tuta-explain-0.png")]: require("../assets/images/wardrobe/tuta-explain-0.png"),
  [require("../assets/images/tuta-explain-1.png")]: require("../assets/images/wardrobe/tuta-explain-1.png"),
  [require("../assets/images/tuta-explain-2.png")]: require("../assets/images/wardrobe/tuta-explain-2.png"),
  [require("../assets/images/tuta-explain-3.png")]: require("../assets/images/wardrobe/tuta-explain-3.png"),
  [require("../assets/images/tuta-idle.png")]: require("../assets/images/wardrobe/tuta-idle.png"),
  [require("../assets/images/tuta-reaction-clap.png")]: require("../assets/images/wardrobe/tuta-reaction-clap.png"),
  [require("../assets/images/tuta-reaction-determined.png")]: require("../assets/images/wardrobe/tuta-reaction-determined.png"),
  [require("../assets/images/tuta-reaction-guide.png")]: require("../assets/images/wardrobe/tuta-reaction-guide.png"),
  [require("../assets/images/tuta-reaction-joy.png")]: require("../assets/images/wardrobe/tuta-reaction-joy.png"),
  [require("../assets/images/tuta-reaction-sad.png")]: require("../assets/images/wardrobe/tuta-reaction-sad.png"),
  [require("../assets/images/tuta-talk-0.png")]: require("../assets/images/wardrobe/tuta-talk-0.png"),
  [require("../assets/images/tuta-talk-1.png")]: require("../assets/images/wardrobe/tuta-talk-1.png"),
  [require("../assets/images/tuta-talk-2.png")]: require("../assets/images/wardrobe/tuta-talk-2.png"),
  [require("../assets/images/tuta-talk-3.png")]: require("../assets/images/wardrobe/tuta-talk-3.png"),
  [require("../assets/images/tuta-wave-0.png")]: require("../assets/images/wardrobe/tuta-wave-0.png"),
  [require("../assets/images/tuta-wave-1.png")]: require("../assets/images/wardrobe/tuta-wave-1.png"),
  [require("../assets/images/tuta-wave-2.png")]: require("../assets/images/wardrobe/tuta-wave-2.png"),
  [require("../assets/images/tuta-wave-3.png")]: require("../assets/images/wardrobe/tuta-wave-3.png"),
};

// Small garment layers are drawn over the original costume, in addition to its colored fabric.
function CostumeDetail({ outfit, size, color }: { outfit: TutaOutfit; size: number; color: string }) {
  const kind = outfit === "colors" || outfit === "dots" || outfit === "pattern-complete" ? "apron" :
    outfit === "letters" || outfit === "letter-word" || outfit === "numbers" ? "bow" :
    outfit === "animals" || outfit === "dino-puzzle" ? "vest" :
    outfit === "animal-sound" || outfit === "speed-match" || outfit === "fast-count" ? "sport" :
    outfit === "math" || outfit === "sequence" || outfit === "shapes" ? "collar" :
    outfit === "memory" || outfit === "memory-sequence" || outfit === "whats-missing" || outfit === "odd-one" || outfit === "shadow-match" ? "sash" : null;
  if (!kind) return null;
  return <View pointerEvents="none" style={{position:"absolute",width:size,height:size*1.24,alignItems:"center",justifyContent:"center"}}>
    <Svg width={size} height={size*1.24} viewBox="0 0 100 124">
      {kind === "apron" ? <><Path d="M45 64 L55 64 L61 80 Q50 84 39 80 Z" fill={color} stroke="#FFF8E8" strokeWidth="1.2"/><Path d="M46 73 L54 73 L54 78 Q50 81 46 78 Z" fill="#FFF8E8" opacity=".9"/></> : null}
      {kind === "bow" ? <><Path d="M49 65 L42 61 L42 69 L49 66 L58 61 L58 69 L51 66 Z" fill="#FFF8E8" stroke={color} strokeWidth="1.1"/><Circle cx="50" cy="65" r="2" fill={color}/></> : null}
      {kind === "vest" ? <><Path d="M43 63 L48 66 L48 78 L41 77 Z M57 63 L52 66 L52 78 L59 77 Z" fill="#D6C5A1" stroke="#775C36" strokeWidth=".8"/><Rect x="42.5" y="72" width="4" height="4" rx="1" fill={color}/><Rect x="53.5" y="72" width="4" height="4" rx="1" fill={color}/></> : null}
      {kind === "sport" ? <><Rect x="44" y="66" width="12" height="10" rx="2.5" fill="#FFF" stroke={color} strokeWidth="1.4"/><Path d="M46 72 L49 72 L51 68 L54 72" stroke={color} strokeWidth="1.5" fill="none"/></> : null}
      {kind === "collar" ? <><Path d="M42 63 L50 68 L58 63 L57 70 L50 73 L43 70 Z" fill="#FFF" stroke={color} strokeWidth=".8"/><Circle cx="50" cy="75" r="1.2" fill="#FFF"/></> : null}
      {kind === "sash" ? <Path d="M43 63 L46 62 L58 77 L55 79 Z" fill="#F8E2A4" stroke={color} strokeWidth=".9"/> : null}
    </Svg>
  </View>;
}

export function TutaMascot({
  animated = false,
  size = 116,
  pose = "idle",
  outfit = "default",
  label = "Tuta",
  subtitle,
  showBubble = false,
  showOutfitBadge = false,
  motion,
}: Props) {
  const {isEnglish}=useLanguage();
  const [frame,setFrame]=useState(0);
  const [blink,setBlink]=useState(false);
  useEffect(()=>{if(!animated||(!motion&&pose!=="happy"))return;setFrame(0);const id=setInterval(()=>setFrame(f=>(f+1)%4),motion==="talk"?140:210);return()=>clearInterval(id);},[animated,motion,pose]);
  useEffect(()=>{if(!animated||!motion)return;const id=setInterval(()=>setBlink(true),3500);return()=>clearInterval(id);},[animated,motion]);
  useEffect(()=>{if(!blink)return;const id=setTimeout(()=>setBlink(false),210);return()=>clearTimeout(id);},[blink]);
  const theme = OUTFIT_STYLES[outfit] ?? OUTFIT_STYLES.default;
  const hasThemedAccessory = outfit !== "default";
  const badgeSize = Math.max(24, Math.round(size * 0.34));

  const source = !animated ? TUTA_SOURCES.idle : pose==="happy"?(frame%2?CLAP_FRAME:TUTA_SOURCES.happy):pose!=="idle"?TUTA_SOURCES[pose]:motion ? blink ? MOTION_FRAMES.blink[2] : MOTION_FRAMES[motion][frame] : TUTA_SOURCES[pose];
  const mask = WARDROBE_MASKS[source];

  return (
    <View style={s.root} accessible accessibilityLabel={uiText(isEnglish,label)}>
      {showBubble ? (
        <View style={s.bubble}>
          <Text style={s.bubbleLabel}>{uiText(isEnglish,label)}</Text>
          {subtitle ? <Text style={s.bubbleSub}>{subtitle}</Text> : null}
        </View>
      ) : null}

      <View
        style={[
          s.stage,
          hasThemedAccessory
            ? {
                backgroundColor: theme.tint,
                borderColor: theme.ring,
                borderWidth: 2,
                borderRadius: Math.round(size * 0.65),
                padding: 4,
              }
            : null,
        ]}
      >
        <Image
          source={source}
          resizeMode="contain"
          style={{ width: size, height: size * 1.24 }}
        />

        {hasThemedAccessory && mask ? <Image source={mask} resizeMode="contain" style={{position:"absolute",width:size,height:size*1.24,tintColor:theme.ring}} /> : null}
        {hasThemedAccessory && animated ? <CostumeDetail outfit={outfit} size={size} color={theme.ring}/> : null}
        {hasThemedAccessory ? (
          <>
            <View
              pointerEvents="none"
              style={[
                s.headAccessory,
                {
                  top: -Math.round(badgeSize * 0.32),
                  right: Math.round(size * 0.08),
                  width: badgeSize + 4,
                  height: badgeSize + 4,
                  borderRadius: (badgeSize + 4) / 2,
                  borderColor: theme.ring,
                },
              ]}
            >
              <Text style={{ fontSize: Math.round(badgeSize * 0.66) }}>{theme.accessory}</Text>
            </View>
            <View
              pointerEvents="none"
              style={[
                s.sideIconBadge,
                {
                  bottom: 2,
                  left: -2,
                  backgroundColor: theme.ring,
                  width: Math.max(22, Math.round(badgeSize * 0.85)),
                  height: Math.max(22, Math.round(badgeSize * 0.85)),
                  borderRadius: 999,
                },
              ]}
            >
              <Icon
                name={theme.badgeIcon as never}
                size={Math.max(13, Math.round(badgeSize * 0.48))}
                color="#FFF"
              />
            </View>
          </>
        ) : null}
      </View>

      {showOutfitBadge && hasThemedAccessory ? (
        <View style={[s.outfitPill, { backgroundColor: theme.tint, borderColor: theme.ring }]}>
          <Text style={[s.outfitText, { color: theme.ring }]}>{isEnglish?englishText(theme.label):uiText(false,theme.label)}</Text>
        </View>
      ) : null}
    </View>
  );
}

const s = StyleSheet.create({
  root: { alignItems: "center", justifyContent: "center" },
  stage: { alignItems: "center", justifyContent: "center", position: "relative" },
  headAccessory: {
    position: "absolute",
    backgroundColor: "#FFF",
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOpacity: 0.14,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
  sideIconBadge: {
    position: "absolute",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: "#FFF",
    elevation: 3,
  },
  outfitPill: {
    marginTop: 4,
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  outfitText: { fontSize: 10, fontWeight: "900", textAlign: "center" },
  bubble: {
    backgroundColor: "#FFF8E8",
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: "#F1E2B5",
    maxWidth: 180,
  },
  bubbleLabel: { color: "#8A5A17", fontSize: 12, fontWeight: "800", textAlign: "center" },
  bubbleSub: { color: "#986B27", fontSize: 11, lineHeight: 16, textAlign: "center", marginTop: 3 },
});
