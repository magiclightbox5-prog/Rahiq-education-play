import { uiText } from '@/shared/ui-translations';
import { useLanguage } from '@/lib/language';
import { englishText } from '@/shared/english-games';
import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text, View, Platform } from 'react-native';
import { MaterialCommunityIcons as Icon } from "@/components/app-icon";
import * as Haptics from 'expo-haptics';
import { TutaMascot, type TutaPose } from '@/components/tuta-mascot';
import { duckMusic, sfx } from '@/lib/game-sounds';
import { speakTuta, stopTutaSpeech, TUTA_TIPS } from '@/lib/tuta-voice';
import { OUTFIT_STYLES, type TutaOutfit } from '@/shared/play-games';

export type TutaMood = 'idle' | 'think' | 'happy' | 'celebrate' | 'encourage' | 'sad' | 'determined';

const MOOD_FACE: Record<TutaMood, string> = {
  idle: '😊',
  think: '🤔',
  happy: '😄',
  celebrate: '🎉',
  encourage: '💪',
  sad: '💙',
  determined: '💪',
};

/**
 * Interactive Tuta inside every game:
 * - Two real poses (idle standing & happy open-arms) + category outfits/accessories
 * - Mood-driven motion: float, curious sway, joyful hop, victory dance, talking bob
 * - Arabic speech synthesis with music ducking + replay pill
 * - Lazy useState initializers for Animated.Value (React Compiler clean)
 */
export function InteractiveTuta({
  animate = false,
  mood = 'idle',
  outfit = 'default',
  message,
  size = 72,
  showBubble = true,
  autoSpeak = false,
  onTap,
  activityProp,
  actionKey=0,
}: {
  animate?: boolean;
  mood?: TutaMood;
  outfit?: TutaOutfit;
  message?: string;
  size?: number;
  showBubble?: boolean;
  autoSpeak?: boolean;
  onTap?: () => void;
  activityProp?: string;
  actionKey?: number;
}) {
  const { isEnglish } = useLanguage();
  const translatedMessage = message ? (isEnglish?englishText(message):uiText(false,message)) : message;
  const [toolMotion] = useState(()=>new Animated.Value(0));
  useEffect(()=>{if(!animate||!activityProp)return;toolMotion.setValue(0);const loop=Animated.loop(Animated.sequence([Animated.timing(toolMotion,{toValue:1,duration:600,useNativeDriver: Platform.OS !== "web"}),Animated.timing(toolMotion,{toValue:0,duration:600,useNativeDriver: Platform.OS !== "web"})]));loop.start();return()=>loop.stop();},[animate,activityProp,actionKey,toolMotion]);
  const [floatY] = useState(() => new Animated.Value(0));
  const [scale] = useState(() => new Animated.Value(1));
  const [rotate] = useState(() => new Animated.Value(0));
  const [pulseRing] = useState(() => new Animated.Value(0));
  const [tapTip, setTapTip] = useState<string | null>(null);
  const [speaking, setSpeaking] = useState(false);
  const [excited, setExcited] = useState(false);
  const lastSpokenRef = useRef<string>('');
  const excitedTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const tipTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const theme = OUTFIT_STYLES[outfit] ?? OUTFIT_STYLES.default;
  const bubbleText = tapTip ?? translatedMessage;
  const pose: TutaPose =
    mood==='sad'?'sad':mood==='determined'?'determined':mood==='happy'||mood==='celebrate'?'happy':mood==='encourage'?'guide':'idle';

  useEffect(() => {
    if (!animate) {floatY.setValue(0); return;}
    const floatAmt = mood==='sad'?-2:mood === 'celebrate' ? -11 : speaking ? -6 : -7;
    const floatMs = mood === 'celebrate' ? 520 : speaking ? 340 : 1100;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(floatY, { toValue: floatAmt, duration: floatMs, easing: Easing.inOut(Easing.ease), useNativeDriver: Platform.OS !== "web" }),
        Animated.timing(floatY, { toValue: 0, duration: floatMs, easing: Easing.inOut(Easing.ease), useNativeDriver: Platform.OS !== "web" }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [animate, floatY, mood, speaking]);

  useEffect(() => {
    if (!animate || (mood !== 'think' && mood !== 'encourage')) return;
    const angle = mood === 'think' ? 0.08 : 0.06;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(rotate, { toValue: angle, duration: 900, easing: Easing.inOut(Easing.ease), useNativeDriver: Platform.OS !== "web" }),
        Animated.timing(rotate, { toValue: -angle, duration: 900, easing: Easing.inOut(Easing.ease), useNativeDriver: Platform.OS !== "web" }),
      ]),
    );
    loop.start();
    return () => {
      loop.stop();
      rotate.setValue(0);
    };
  }, [animate, mood, rotate]);

  useEffect(() => {
    if (animate && (mood === 'celebrate' || mood === 'happy')) {
      if(mood==='celebrate')sfx('win');
      duckMusic(false);
      Animated.sequence([
        Animated.timing(scale, { toValue: mood === 'celebrate' ? 1.22 : 1.15, duration: 150, useNativeDriver: Platform.OS !== "web" }),
        Animated.timing(scale, { toValue: 0.94, duration: 130, useNativeDriver: Platform.OS !== "web" }),
        Animated.timing(scale, { toValue: 1.06, duration: 150, useNativeDriver: Platform.OS !== "web" }),
        Animated.timing(scale, { toValue: 1, duration: 140, useNativeDriver: Platform.OS !== "web" }),
      ]).start();
      Animated.sequence([
        Animated.timing(rotate, { toValue: 0.13, duration: 130, useNativeDriver: Platform.OS !== "web" }),
        Animated.timing(rotate, { toValue: -0.13, duration: 130, useNativeDriver: Platform.OS !== "web" }),
        Animated.timing(rotate, { toValue: 0, duration: 130, useNativeDriver: Platform.OS !== "web" }),
      ]).start();
    }
  }, [animate, mood, scale, rotate, actionKey]);

  useEffect(() => {
    if (!animate || !speaking) {
      pulseRing.setValue(0);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseRing, { toValue: 1, duration: 450, easing: Easing.inOut(Easing.ease), useNativeDriver: Platform.OS !== "web" }),
        Animated.timing(pulseRing, { toValue: 0.2, duration: 450, easing: Easing.inOut(Easing.ease), useNativeDriver: Platform.OS !== "web" }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [animate, speaking, pulseRing]);

  useEffect(() => {
    if (!animate || !autoSpeak || !translatedMessage) return;
    const speechKey=translatedMessage+'|'+actionKey;
    if (lastSpokenRef.current === speechKey) return;
    lastSpokenRef.current = speechKey;
    const t = setTimeout(() => {
      speakTuta(translatedMessage, {
        language: isEnglish ? "en" : "ar",
        onStart: () => setSpeaking(true),
        onEnd: () => setSpeaking(false),
      });
    }, 180);
    return () => clearTimeout(t);
  }, [animate, autoSpeak, translatedMessage, actionKey, isEnglish]);

  useEffect(() => {
    return () => {
      if (excitedTimerRef.current) clearTimeout(excitedTimerRef.current);
      if (tipTimerRef.current) clearTimeout(tipTimerRef.current);
      stopTutaSpeech();
    };
  }, []);

  const triggerBounce = () => {
    if (!animate) return;
    setExcited(true);
    if (excitedTimerRef.current) clearTimeout(excitedTimerRef.current);
    excitedTimerRef.current = setTimeout(() => setExcited(false), 1600);
    Animated.sequence([
      Animated.timing(scale, { toValue: 1.22, duration: 140, useNativeDriver: Platform.OS !== "web" }),
      Animated.timing(scale, { toValue: 0.96, duration: 120, useNativeDriver: Platform.OS !== "web" }),
      Animated.timing(scale, { toValue: 1, duration: 180, useNativeDriver: Platform.OS !== "web" }),
    ]).start();
    Animated.sequence([
      Animated.timing(rotate, { toValue: -0.15, duration: 120, useNativeDriver: Platform.OS !== "web" }),
      Animated.timing(rotate, { toValue: 0.15, duration: 120, useNativeDriver: Platform.OS !== "web" }),
      Animated.timing(rotate, { toValue: 0, duration: 120, useNativeDriver: Platform.OS !== "web" }),
    ]).start();
  };

  const handleTap = () => {
    if (!animate) { onTap?.(); return; }
    if (Platform.OS !== 'web') void Haptics.selectionAsync().catch(() => {});
    sfx('pop');
    triggerBounce();
    const nextTip = uiText(isEnglish,TUTA_TIPS[Math.floor(Math.random() * TUTA_TIPS.length)]);
    setTapTip(nextTip);
    if (tipTimerRef.current) clearTimeout(tipTimerRef.current);
    if (message) {
      tipTimerRef.current = setTimeout(() => setTapTip(null), 2600);
    }
    speakTuta(nextTip, {
      language: isEnglish ? "en" : "ar",
      onStart: () => setSpeaking(true),
      onEnd: () => setSpeaking(false),
    });
    onTap?.();
  };

  const handleReplayVoice = () => {
    if (!bubbleText) return;
    triggerBounce();
    speakTuta(bubbleText, {
      language: isEnglish ? "en" : "ar",
      onStart: () => setSpeaking(true),
      onEnd: () => setSpeaking(false),
    });
  };

  const rotateStr = rotate.interpolate({ inputRange: [-0.15, 0.15], outputRange: ['-9deg', '9deg'] });
  const ringScale = pulseRing.interpolate({ inputRange: [0, 1], outputRange: [1, 1.16] });

  return (
    <View style={showBubble ? styles.wrap : styles.wrapInline}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={isEnglish ? (animate ? "Tuta — tap to interact" : uiText(isEnglish, "Tuta")) : "توتة"}
        onPress={handleTap} disabled={!animate && !onTap}
        style={styles.pressable}
      >
        <View style={styles.avatarStage}>
          {animate && speaking ? (
            <Animated.View
              pointerEvents="none"
              style={[
                styles.speakRing,
                {
                  width: size + 20,
                  height: size + 20,
                  borderRadius: (size + 20) / 2,
                  borderColor: theme.ring,
                  opacity: pulseRing,
                  transform: [{ scale: ringScale }],
                },
              ]}
            />
          ) : null}
          <Animated.View style={{ transform: [{ translateY: floatY }, { scale }, { rotate: rotateStr }] }}>
            <TutaMascot animated={animate} size={size} pose={pose} outfit={outfit} showBubble={false} showOutfitBadge={showBubble && outfit !== 'default'} motion={animate ? speaking ? "talk" : mood==='celebrate'||mood==='happy' ? "celebrate" : actionKey%2 ? "wave" : "explain" : undefined}/>
            {animate && activityProp ? <Animated.View pointerEvents="none" style={{position:"absolute",left:actionKey%2?undefined:0,right:actionKey%2?0:undefined,top:size*.65,transform:[{translateY:toolMotion.interpolate({inputRange:[0,1],outputRange:[0,-size*.09]})},{rotate:toolMotion.interpolate({inputRange:[0,1],outputRange:["-12deg","12deg"]})}]}}><Text style={{fontSize:Math.max(18,size*.33)}}>{activityProp}</Text></Animated.View>:null}
          </Animated.View>
        </View>
        <View style={styles.badgeRow}>
          <Text style={styles.face}>{speaking ? '🗣️' : MOOD_FACE[mood]}</Text>
        </View>
      </Pressable>
      {showBubble && bubbleText ? (
        <View style={[styles.bubble, outfit !== 'default' ? { borderColor: theme.ring } : null]}>
          <Text style={styles.bubbleText}>{bubbleText}</Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={uiText(isEnglish, "Listen to Tuta")}
            onPress={handleReplayVoice}
            style={({ pressed }) => [styles.voicePill, { opacity: pressed ? 0.75 : 1 }]}
          >
            <Icon name={speaking ? 'volume-high' : 'account-voice'} size={15} color="#176B56" />
            <Text style={styles.voicePillText}>{speaking ? uiText(isEnglish, "Tuta is speaking...") : uiText(isEnglish, "Listen")}</Text>
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row-reverse', alignItems: 'center', gap: 10, width: '100%' },
  wrapInline: { flexDirection: 'row-reverse', alignItems: 'center', flexShrink: 0 },
  pressable: { alignItems: 'center', minWidth: 78, flexShrink: 0 },
  avatarStage: { alignItems: 'center', justifyContent: 'center' },
  speakRing: {
    position: 'absolute',
    backgroundColor: '#FFDA7344',
    borderWidth: 2,
  },
  badgeRow: { flexDirection: 'row', alignItems: 'center', marginTop: -6 },
  face: { fontSize: 18 },
  bubble: {
    flex: 1,
    minWidth: 0,
    backgroundColor: '#FFF8E8',
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: '#F1E2B5',
    paddingHorizontal: 14,
    paddingVertical: 10,
    gap: 6,
  },
  bubbleText: { color: '#8A5A17', fontSize: 15, fontWeight: '800', lineHeight: 23, textAlign: 'auto' },
  voicePill: {
    alignSelf: 'flex-start',
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#E4F1E6',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  voicePillText: { color: '#176B56', fontSize: 12, fontWeight: '800' },
});
