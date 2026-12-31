import { uiText } from '@/shared/ui-translations';
import { useEffect, useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { MaterialCommunityIcons as Icon } from "@/components/app-icon";
import * as Haptics from 'expo-haptics';
import { ScreenContainer } from '@/components/screen-container';
import { InteractiveTuta } from '@/components/interactive-tuta';
import {
  getSoundSettings, loadSoundSettings, saveSoundSettings, sfx, startMusic, subscribeSoundSettings,
  type SoundSettings,
} from '@/lib/game-sounds';
import { speakTuta, stopTutaSpeech } from '@/lib/tuta-voice';
import { useLanguage, LanguageButton } from '@/lib/language';

const ink = '#183C38';
const green = '#176B56';

function touch(success = false) {
  if (Platform.OS !== 'web') {
    void (success
      ? Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
      : Haptics.selectionAsync()).catch(() => {});
  }
}

export default function SoundSettingsScreen() {
  const { isEnglish } = useLanguage();
  const [settings, setSettings] = useState<SoundSettings>(() => getSoundSettings());
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const unsubscribe = subscribeSoundSettings(setSettings);
    let alive = true;
    loadSoundSettings().then((s) => { if (alive) { setSettings(s); setReady(true); } }).catch(() => { if (alive) setReady(true); });
    return () => { alive = false; unsubscribe(); };
  }, []);

  const toggleSfx = async (value: boolean) => {
    touch(value);
    const next = await saveSoundSettings({ sfxEnabled: value });
    setSettings(next);
    if (value) sfx('pop');
  };

  const toggleMusic = async (value: boolean) => {
    touch(value);
    const next = await saveSoundSettings({ musicEnabled: value });
    setSettings(next);
    if (value) void startMusic();
  };

  const toggleVoice = async (value: boolean) => {
    touch(value);
    const next = await saveSoundSettings({ voiceEnabled: value });
    setSettings(next);
    if (!value) stopTutaSpeech();
    if (value) speakTuta(uiText(isEnglish, "Hi, champ! I’m Tuta, and I’ll cheer you on in every game!"), { force: true, language: isEnglish?"en":"ar" });
  };

  const testRow = (
    label: string,
    hint: string,
    icon: string,
    value: boolean,
    onChange: (v: boolean) => void,
  ) => (
    <View style={s.card}>
      <View style={[s.iconBadge, { backgroundColor: value ? '#E1F6E8' : '#F1EDE2' }]}>
        <Icon name={icon as never} size={28} color={value ? green : '#9AA8A0'} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={s.cardTitle}>{isEnglish ? ({"Correct answer!":uiText(isEnglish, "Correct answer"),"Try again":uiText(isEnglish, "Try again"),"Flip card":"Flip a card","Victory!":"Victory","Start exercise":uiText(isEnglish, "Start exercise"),"Hint":uiText(isEnglish, "Hint"),"Extra time":uiText(isEnglish, "Extra time"),"Restore a heart":uiText(isEnglish, "Restore a heart"),"New star":uiText(isEnglish, "New star"),"The star":uiText(isEnglish, "Star"),"Tuta Tap":"Tuta tap","Tuta’s voice":uiText(isEnglish, "Tuta voice")}[label] ?? label) : label}</Text>
        <Text style={s.cardHint}>{hint}</Text>
      </View>
      <Switch
        accessibilityLabel={label}
        value={value}
        onValueChange={(v) => { void onChange(v); }}
        trackColor={{ false: '#D8DCD4', true: '#7FC8A9' }}
        thumbColor={value ? '#FFF' : '#FFF'}
      />
    </View>
  );

  return (
    <ScreenContainer containerClassName="bg-[#FFF9ED]" safeAreaClassName="bg-[#FFF9ED]">
      <ScrollView contentContainerStyle={s.page} showsVerticalScrollIndicator={false}>
        <View style={s.hero}>
          <InteractiveTuta mood="happy" message={uiText(isEnglish, "Here we control the game sounds! Try the buttons 🎵")} size={80} />
        </View>

        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}><Text style={s.heading}>{uiText(isEnglish, "Sound Settings 🔊")}</Text><LanguageButton /></View>
        <Text style={s.intro}>
          {ready ? (uiText(isEnglish, "Choose sounds for your child. Settings are saved on this device and apply immediately to Tuta and all games.")) : (uiText(isEnglish, "Tuta is getting settings ready..."))}
        </Text>

        {testRow(uiText(isEnglish, "Sound effects"), uiText(isEnglish, "Taps, correct answers, stars, and wins"), 'volume-high', settings.sfxEnabled, toggleSfx)}
        {testRow(uiText(isEnglish, "Gentle background music"), uiText(isEnglish, "A gentle music track during play"), 'music-note', settings.musicEnabled, toggleMusic)}
        {testRow(uiText(isEnglish, "Tuta voice"), uiText(isEnglish, "Tuta reads questions and encouragement aloud"), 'account-voice', settings.voiceEnabled, toggleVoice)}

        <Text style={s.heading}>{uiText(isEnglish, "Try the sounds 🎧")}</Text>
        <View style={s.testGrid}>
          {([
            ['correct', uiText(isEnglish, "Correct answer!"), 'check-circle'],
            ['wrong', uiText(isEnglish, "Try again"), 'lightbulb-on-outline'],
            ['flip', uiText(isEnglish, "Flip card"), 'cards-outline'],
            ['win', uiText(isEnglish, "Victory!"), 'trophy'],
            ['question', uiText(isEnglish, "Start exercise"), 'play-circle'],
            ['hint', uiText(isEnglish, "Hint"), 'lightbulb-on'],
            ['bonus', uiText(isEnglish, "Extra time"), 'timer-plus'],
            ['heart', uiText(isEnglish, "Restore a heart"), 'heart'],
            ['medal', uiText(isEnglish, "New star"), 'medal'],
          ] as const).map(([name, label, icon]) => (
            <Pressable
              key={name}
              accessibilityRole="button"
              accessibilityLabel={uiText(isEnglish,`Play ${label} sound`,`تشغيل صوت ${label}`)}
              disabled={!settings.sfxEnabled}
              onPress={() => { touch(true); sfx(name); }}
              style={({ pressed }) => [s.testBtn, { opacity: settings.sfxEnabled ? 1 : 0.45, transform: [{ scale: pressed ? 0.97 : 1 }] }]}
            >
              <Icon name={icon as never} size={26} color={green} />
              <Text style={s.testBtnText}>{isEnglish ? ({"Correct answer!":uiText(isEnglish, "Correct answer"),"Try again":uiText(isEnglish, "Try again"),"Flip card":"Flip a card","Victory!":"Victory","Start exercise":uiText(isEnglish, "Start exercise"),"Hint":uiText(isEnglish, "Hint"),"Extra time":uiText(isEnglish, "Extra time"),"Restore a heart":uiText(isEnglish, "Restore a heart"),"New star":uiText(isEnglish, "New star"),"The star":uiText(isEnglish, "Star"),"Tuta Tap":"Tuta tap","Tuta’s voice":uiText(isEnglish, "Tuta voice")}[label] ?? label) : label}</Text>
            </Pressable>
          ))}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={uiText(isEnglish, "Play the star sound")}
            disabled={!settings.sfxEnabled}
            onPress={() => { touch(true); sfx('star'); }}
            style={({ pressed }) => [s.testBtn, { opacity: settings.sfxEnabled ? 1 : 0.45, transform: [{ scale: pressed ? 0.97 : 1 }] }]}
          >
            <Icon name="star" size={26} color="#D99A23" />
            <Text style={s.testBtnText}>{uiText(isEnglish, "Star")}</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={uiText(isEnglish, "Play Tuta’s click sound")}
            disabled={!settings.sfxEnabled}
            onPress={() => { touch(); sfx('pop'); }}
            style={({ pressed }) => [s.testBtn, { opacity: settings.sfxEnabled ? 1 : 0.45, transform: [{ scale: pressed ? 0.97 : 1 }] }]}
          >
            <Icon name="hand-pointing-up" size={26} color={green} />
            <Text style={s.testBtnText}>{uiText(isEnglish, "Tuta Tap")}</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={uiText(isEnglish, "Hear Tuta’s voice")}
            disabled={!settings.voiceEnabled}
            onPress={() => { touch(true); speakTuta(uiText(isEnglish, "Hi, friend! I’m Tutah. Let’s play and learn together!"), { force: true, language: isEnglish?"en":"ar" }); }}
            style={({ pressed }) => [s.testBtn, { transform: [{ scale: pressed ? 0.97 : 1 }] }]}
          >
            <Icon name="account-voice" size={26} color="#8B5CF6" />
            <Text style={s.testBtnText}>{uiText(isEnglish, "Tuta’s Sound")}</Text>
          </Pressable>
        </View>

        {!settings.sfxEnabled ? (
          <Text style={s.hint}>{uiText(isEnglish, "Sound effects are off right now—turn them on above to hear the experiment buttons.")}</Text>
        ) : null}
        <Text style={s.footer}>{uiText(isEnglish, "Sound settings are saved only on this device (noorbox.sound-settings.v1) and aren’t sent to any server.")}</Text>
      </ScrollView>
    </ScreenContainer>
  );
}

const s = StyleSheet.create({
  page: { width: '100%', maxWidth: 620, alignSelf: 'center', padding: 18, paddingBottom: 32, gap: 14 },
  hero: { backgroundColor: '#EAF4EC', borderRadius: 28, borderWidth: 1, borderColor: '#D8EBDD', padding: 14 },
  heading: { fontSize: 22, color: ink, fontWeight: '900', textAlign: "auto", marginTop: 8 },
  intro: { color: '#52695E', fontSize: 15, lineHeight: 24, textAlign: "auto", fontWeight: '700' },
  card: { backgroundColor: '#FFF', borderRadius: 25, borderWidth: 1, borderColor: '#E7E6DB', padding: 16, flexDirection: "row", alignItems: 'center', gap: 12, minHeight: 84 },
  iconBadge: { width: 56, height: 56, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  cardTitle: { color: ink, fontSize: 19, fontWeight: '900', textAlign: "auto" },
  cardHint: { color: '#52695E', fontSize: 14, fontWeight: '700', textAlign: "auto", marginTop: 3, lineHeight: 21 },
  testGrid: { flexDirection: "row", flexWrap: 'wrap', gap: 10, justifyContent: 'center' },
  testBtn: { minWidth: '47%', flexGrow: 1, backgroundColor: '#FFF', borderWidth: 1, borderColor: '#E7E6DB', borderRadius: 20, paddingVertical: 14, paddingHorizontal: 12, alignItems: 'center', justifyContent: 'center', gap: 6 },
  testBtnText: { color: ink, fontSize: 16, fontWeight: '900', textAlign: 'center' },
  hint: { color: '#9B5414', backgroundColor: '#FFF3D6', borderRadius: 16, padding: 12, fontSize: 14, fontWeight: '800', textAlign: 'center', lineHeight: 22 },
  footer: { color: '#52695E', textAlign: 'center', fontSize: 12, lineHeight: 20 },
});
