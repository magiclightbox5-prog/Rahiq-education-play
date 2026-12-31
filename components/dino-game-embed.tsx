import { uiText } from '@/shared/ui-translations';
import { useLanguage } from '@/lib/language';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons as Icon } from "@/components/app-icon";
import { Asset } from 'expo-asset';
import { useGameHearts, useHeartBank } from '@/lib/heart-context';
import { InteractiveTuta } from '@/components/interactive-tuta';
import { DinoWebView } from '@/components/dino-webview';
import {
  medalTierForRound, MEDAL_LABELS, DINO_TOTAL, MAX_HEARTS, MAX_STARS_PER_GAME, isDinoWin, isDinoWrong, loseHeart, nextStarCountAfterRound,
} from '@/shared/play-games';
import { playStars, sfx } from '@/lib/game-sounds';
import type { RunnerProps } from '@/components/play-games-engine';

const DINO_HTML = require('@/assets/dino-game/dino-game.html');

function DinoStarsRow({ count }: { count: number }) {
  return (
    <View style={{ flexDirection: 'row-reverse', gap: 2 }}>
      {Array.from({ length: MAX_STARS_PER_GAME }, (_, i) => (
        <Icon key={i} name="star" size={28} color={i < count ? '#F2BC30' : '#D8DCD4'} />
      ))}
    </View>
  );
}

function DinoHeartsRow({ hearts }: { hearts: number }) {
  const {isEnglish}=useLanguage();
  return (
    <View style={s.heartsWrap} accessible accessibilityLabel={uiText(isEnglish,`${hearts} of ${MAX_HEARTS} hearts remaining`,`القلوب المتبقية ${hearts} من ${MAX_HEARTS}`)}>
      {Array.from({ length: MAX_HEARTS }, (_, i) => (
        <Icon key={i} name={i < hearts ? 'heart' : 'heart-outline'} size={22} color={i < hearts ? '#E11D48' : '#CBD5E1'} />
      ))}
      <Text style={s.heartsText}>{hearts}/{MAX_HEARTS}</Text>
    </View>
  );
}

export function DinoGameEmbed({ stars, onFinish, onBack, onReplay, onNextGame, nextGameLabel }: RunnerProps) {
  const { isEnglish } = useLanguage();
  const errors=useRef(0),started=useRef(Date.now());const [sad,setSad]=useState(false);const sadTimer=useRef<ReturnType<typeof setTimeout>|null>(null);useEffect(()=>()=>{if(sadTimer.current)clearTimeout(sadTimer.current);},[]);
  const [startStars] = useState(stars);
  const [html, setHtml] = useState<string | null>(null);
  const [doneScore, setDoneScore] = useState<number | null>(null);
  const [manualScore, setManualScore] = useState(0);
  const [hearts, setHearts] = useGameHearts();
  const bank = useHeartBank();
  const finishedRef = useRef(false);
  const heartsRef = useRef(hearts);
  useEffect(()=>{heartsRef.current=hearts;},[hearts]);
  const lastWrongMsgRef = useRef('');
  const iframeRef = useRef<HTMLIFrameElement | null>(null);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const asset = Asset.fromModule(DINO_HTML);
        await asset.downloadAsync();
        const uri = asset.localUri ?? asset.uri;
        const res = await fetch(uri);
        if (Platform.OS === "web" && !res.ok) throw new Error("Game asset unavailable");
        const text = await res.text();
        const game = text.match(/<template id="gameTpl">([\s\S]*?)<\/template>/)?.[1];
        if (!game || !game.includes("let LANG='en'")) throw new Error("Invalid game asset");
        if (alive) setHtml(game.replace("let LANG='en'", `window.__RAHIQ_EMBEDDED=true;let LANG='${isEnglish ? "en" : "ar"}'`));
      } catch {
        if (alive) setHtml('');
      }
    })();
    return () => { alive = false; };
  }, [isEnglish]);

  const deductHeart = () => {
    if (finishedRef.current) return;
    errors.current++;setSad(true);if(sadTimer.current)clearTimeout(sadTimer.current);sadTimer.current=setTimeout(()=>setSad(false),1200);sfx('wrong');
    const nextH = loseHeart(heartsRef.current);
    heartsRef.current = bank.protection?heartsRef.current:nextH;
    setHearts(h=>loseHeart(h));
  };

  // Web: poll the embedded game's inner #preview iframe for progress, wrong steps, and wins.
  useEffect(() => {
    if (Platform.OS !== 'web' || !html) return;
    const timer = setInterval(() => {
      try {
        const outerDoc = iframeRef.current?.contentDocument;
        const innerFrame = outerDoc?.getElementById('preview') as HTMLIFrameElement | null;
        const doc = innerFrame?.contentDocument ?? outerDoc;
        const doneEl = doc?.getElementById('done');
        const msgEl = doc?.getElementById('msg');
        const n = doneEl ? parseInt(doneEl.textContent ?? '', 10) : NaN;
        if (!Number.isNaN(n)) setManualScore(Math.max(0, Math.min(DINO_TOTAL, n)));
        const msgText = msgEl?.textContent ?? '';
        if (isDinoWrong(msgText)) {
          if (msgText !== lastWrongMsgRef.current) {
            lastWrongMsgRef.current = msgText;
            deductHeart();
          }
        } else {
          lastWrongMsgRef.current = '';
        }
        const won = !!msgEl && isDinoWin(msgText, n);
        if (won && !finishedRef.current && heartsRef.current > 0) {
          finishedRef.current = true;
          sfx('win');
          setDoneScore(DINO_TOTAL);
          const nextStars = nextStarCountAfterRound(startStars, heartsRef.current);
          onFinish(DINO_TOTAL, DINO_TOTAL, { earnedStars: nextStars, medalTier: medalTierForRound((Date.now()-started.current)/1000/DINO_TOTAL,errors.current,20) });
        }
      } catch {}
    }, 500);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [html]);

  const totalStarsAfter = doneScore !== null && doneScore > 0 ? nextStarCountAfterRound(startStars, hearts) : startStars;

  useEffect(() => {
    if (doneScore !== null) playStars(totalStarsAfter);
  }, [doneScore, totalStarsAfter]);

  const finishManually = () => {
    if (finishedRef.current || heartsRef.current <= 0 || manualScore<DINO_TOTAL) return;
    finishedRef.current = true;
    sfx('win');
    setDoneScore(manualScore);
    const nextStars = manualScore > 0 ? nextStarCountAfterRound(startStars, heartsRef.current) : startStars;
    onFinish(DINO_TOTAL,DINO_TOTAL,{earnedStars:nextStars,medalTier:medalTierForRound((Date.now()-started.current)/1000/DINO_TOTAL,errors.current,20)});
  };

  if (hearts <= 0) {
    return (
      <View style={s.panel}>
        <InteractiveTuta animate
          mood="encourage"
          outfit="dino-puzzle"
          message={uiText(isEnglish, "Out of hearts! You can earn a heart by practicing or waiting.")}
          size={90}
          autoSpeak
        />
        <DinoHeartsRow hearts={0} />
        <Text style={s.bigTitle}>{uiText(isEnglish, "You’re out of hearts")}</Text>
        <Text style={s.centerText}>{"" + uiText(isEnglish, "Next heart in") + " "}{bank.seconds}{uiText(isEnglish, "s, or complete 10 practice exercises.")}</Text>
        <Pressable accessibilityRole="button" onPress={() => { sfx('pop'); bank.practice(); }} style={[s.action, { backgroundColor: '#E11D48' }]}>
          <Text style={s.actionText}>{uiText(isEnglish, "Practice to get a heart back.")}</Text>
        </Pressable>
        <Pressable accessibilityRole="button" onPress={() => { sfx('pop'); onBack(); }} style={[s.action, { backgroundColor: '#E8F1EB' }]}>
          <Text style={[s.actionText, { color: green }]}>{uiText(isEnglish, "Level Games")}</Text>
        </Pressable>
      </View>
    );
  }

  if (doneScore !== null) {
    return (
      <View style={s.panel}>
        <InteractiveTuta animate mood="celebrate" outfit="dino-puzzle"
          message={totalStarsAfter >= MAX_STARS_PER_GAME ? uiText(isEnglish, "You earned all five stars in Dinosaur Puzzle! 🏆") : uiText(isEnglish,`You assembled the dinosaurs! You earned star ${totalStarsAfter} of ${MAX_STARS_PER_GAME} ⭐`,`ركّبت الديناصورات! حصلت على النجمة ${totalStarsAfter} من ${MAX_STARS_PER_GAME} ⭐`)} size={90} autoSpeak />
        <DinoStarsRow count={totalStarsAfter} />
        <DinoHeartsRow hearts={hearts} />
        <Text style={s.bigTitle}>{totalStarsAfter >= MAX_STARS_PER_GAME ? uiText(isEnglish, "All stars earned (5/5)! 🏆") : uiText(isEnglish,`Star ${totalStarsAfter} of ${MAX_STARS_PER_GAME}! ⭐`,`النجمة ${totalStarsAfter} من ${MAX_STARS_PER_GAME}! ⭐`)}</Text>
        <Text style={s.centerText}>{"" + uiText(isEnglish, "You assembled") + " "}{doneScore} {isEnglish?"of":"من"} {DINO_TOTAL}{" " + uiText(isEnglish, "dinosaurs with") + " "}{hearts} {isEnglish?"of":"من"} {MAX_HEARTS}{" " + uiText(isEnglish, "hearts left") + ""}</Text>
        {totalStarsAfter < MAX_STARS_PER_GAME ? (
          <Pressable accessibilityRole="button" onPress={() => { sfx('pop'); onReplay(); }} style={[s.action, { backgroundColor: '#F59E0B' }]}>
            <Text style={s.actionText}>{"" + uiText(isEnglish, "Play for star") + " "}{totalStarsAfter + 1} ⭐</Text>
          </Pressable>
        ) : (
          <Pressable accessibilityRole="button" onPress={() => { sfx('pop'); onReplay(); }} style={s.action}>
            <Text style={s.actionText}>{uiText(isEnglish, "Play again")}</Text>
          </Pressable>
        )}
        {onNextGame ? (
          <Pressable accessibilityRole="button" onPress={() => { sfx('correct'); onNextGame(); }} style={[s.action, { backgroundColor: '#7C3AED' }]}>
            <Text style={s.actionText}>{nextGameLabel ?? uiText(isEnglish, "Next game")}</Text>
          </Pressable>
        ) : null}
        <Pressable accessibilityRole="button" onPress={() => { sfx('pop'); onBack(); }} style={[s.action, { backgroundColor: '#E8F1EB' }]}>
          <Text style={[s.actionText, { color: green }]}>{uiText(isEnglish, "Level Games")}</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={{ gap: 12 }}>
      <View style={s.topRow}>
        <Pressable accessibilityRole="button" accessibilityLabel={uiText(isEnglish, "Back to level games")} onPress={() => { sfx('pop'); onBack(); }} style={s.backBtn}>
          <Icon name={isEnglish ? "arrow-left" : "arrow-right"} size={23} color={green} /><Text style={s.backText}>{uiText(isEnglish, "Level Games")}</Text>
        </Pressable>
        <Text style={s.brandText}>{uiText(isEnglish, "Build the dinosaurs 🦕")}</Text>
        <Text style={s.countText}>{manualScore} / {DINO_TOTAL}</Text>
      </View>
      <View style={s.statusBar}>
        <Pressable onPress={bank.practice}><DinoHeartsRow hearts={hearts} /></Pressable>
        <Text style={s.statusHint}>⭐ {startStars}/{MAX_STARS_PER_GAME}{" " + uiText(isEnglish, "stars • each mistake costs a heart") + ""}</Text>
      </View>
      <InteractiveTuta animate
        mood={sad?(errors.current>=5&&manualScore===0?'determined':'sad'):manualScore>0?'happy':'think'}
        outfit="dino-puzzle"
          message={
          sad?uiText(isEnglish, "That’s okay, let’s try again!"):manualScore >= DINO_TOTAL
            ? uiText(isEnglish, "Great! All eight dinosaurs are complete! 🏆")
            : manualScore > 0
              ? uiText(isEnglish,`Great! You assembled ${manualScore} of ${DINO_TOTAL}. Keep going! 🦖`,`رائع! ركّبت ${manualScore} من ${DINO_TOTAL}. تابع! 🦖`)
              : uiText(isEnglish, "Let’s match the right body to each dinosaur! 🦖")
        }
        size={68}
        activityProp={manualScore%2 ? "🦴" : "🔍"}
        actionKey={manualScore*100+errors.current}
        autoSpeak
      />
      <View style={s.frameWrap}>
        {html === null ? (
          <View style={s.loading}>
            <ActivityIndicator size="large" color={green} />
            <Text style={s.centerText}>{uiText(isEnglish, "Tuta is getting the dinosaur game ready...")}</Text>
          </View>
        ) : html === '' ? (
          <View style={s.loading}>
            <Text style={s.centerText}>{uiText(isEnglish, "Couldn’t load the game. Try again.")}</Text>
          </View>
        ) : Platform.OS === 'web' ? (
          <iframe
            ref={iframeRef}
            title={uiText(isEnglish, "Dinosaur game")}
            srcDoc={html}
            style={{ width: '100%', height: 720, border: 0, borderRadius: 18, backgroundColor: '#fff9e6' }}
          />
        ) : (
          <DinoWebView
            html={html}
            onProgress={(score) => setManualScore(Math.max(0, Math.min(DINO_TOTAL, score)))}
            onWrong={deductHeart}
            onWin={(score) => {
              if (finishedRef.current || heartsRef.current <= 0) return;
              finishedRef.current = true;
              const finalScore = Math.max(0, Math.min(DINO_TOTAL, score));
              sfx('win');
              setDoneScore(finalScore);
              const nextStars = nextStarCountAfterRound(startStars, heartsRef.current);
              onFinish(DINO_TOTAL, DINO_TOTAL, { earnedStars: nextStars, medalTier: medalTierForRound((Date.now()-started.current)/1000/DINO_TOTAL,errors.current,20) });
            }}
          />
        )}
      </View>
      <Pressable accessibilityRole="button" disabled={manualScore<DINO_TOTAL} onPress={finishManually} style={[s.finishBtn,{opacity:manualScore<DINO_TOTAL?.5:1}]}>
        <Icon name="flag-checkered" size={20} color="#FFF" />
        <Text style={s.actionText}>{uiText(isEnglish, "I finished building it—count my stars ⭐")}</Text>
      </Pressable>
      <Text style={s.hint}>{uiText(isEnglish, "The game keeps track automatically: you lose a heart when you make a mistake, and you win once you complete all eight dinosaurs.")}</Text>
    </View>
  );
}

const ink = '#183C38';
const green = '#176B56';

const s = StyleSheet.create({
  panel: { backgroundColor: '#FFF', borderRadius: 28, borderWidth: 1, borderColor: '#E7E6DB', padding: 17, alignItems: 'center', gap: 16 },
  topRow: { flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  brandText: { fontSize: 18, fontWeight: '900', color: ink, textAlign: 'right' },
  countText: { backgroundColor: '#FFF', borderRadius: 14, paddingHorizontal: 10, paddingVertical: 6, color: '#8B5CF6', fontWeight: '900', fontSize: 14, overflow: 'hidden' },
  backBtn: { flexDirection: 'row-reverse', alignItems: 'center', gap: 5, minHeight: 46, paddingHorizontal: 12, borderRadius: 16, backgroundColor: '#E4F1E6' },
  backText: { color: green, fontSize: 14, fontWeight: '800' },
  statusBar: { flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'space-between', backgroundColor: '#FFF', borderRadius: 16, borderWidth: 1, borderColor: '#F3D7DD', paddingHorizontal: 12, paddingVertical: 8 },
  heartsWrap: { flexDirection: 'row-reverse', alignItems: 'center', gap: 3 },
  heartsText: { fontSize: 13, fontWeight: '900', color: '#BE123C', marginLeft: 6 },
  statusHint: { fontSize: 12, fontWeight: '700', color: '#64748B' },
  frameWrap: { backgroundColor: '#FFF9E6', borderRadius: 22, borderWidth: 1, borderColor: '#EAD7B8', overflow: 'hidden' },
  loading: { padding: 36, alignItems: 'center', gap: 12, minHeight: 220, justifyContent: 'center' },
  bigTitle: { fontSize: 25, fontWeight: '900', color: ink, textAlign: 'center' },
  centerText: { textAlign: 'center', fontSize: 16, lineHeight: 25, color: '#36584F', fontWeight: '700' },
  action: { minHeight: 54, width: '100%', borderRadius: 19, alignItems: 'center', justifyContent: 'center', padding: 12, backgroundColor: green },
  finishBtn: { minHeight: 54, width: '100%', borderRadius: 19, alignItems: 'center', justifyContent: 'center', padding: 12, backgroundColor: '#D94C50', flexDirection: 'row-reverse', gap: 8 },
  actionText: { fontSize: 17, fontWeight: '900', textAlign: 'center', color: '#FFF' },
  hint: { color: '#52695E', textAlign: 'center', fontSize: 13, lineHeight: 21, fontWeight: '700' },
});
