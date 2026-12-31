import {useFocusEffect,useLocalSearchParams,useRouter} from 'expo-router';
import {modesFor,EMBEDDED_ONLY_SET} from '@/shared/unified-tuta';
import { uiText } from '@/shared/ui-translations';
import { englishText } from '@/shared/english-games';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View as RNView } from 'react-native';
import { MaterialCommunityIcons as Icon } from "@/components/app-icon";
import * as Haptics from 'expo-haptics';
import { ScreenContainer } from '@/components/screen-container';
import { useHeartBank } from '@/lib/heart-context';
import {FriendGroups} from '@/components/friend-groups';
import {AchievementGallery} from '@/components/achievement-gallery';
import {HEART_REWARDS,activeProtection} from '@/shared/achievement-rewards';
import { HeartPractice } from '@/components/heart-practice';
import { InteractiveTuta } from '@/components/interactive-tuta';
import { GameRunner, LevelExamRunner } from '@/components/play-games-engine';
import { loadPlayProgress, savePlayProgress } from '@/lib/play-progress';
import { saveProgressThenUpload } from '@/lib/progress-sync';
import { getActiveChildId, saveGameSession } from '@/lib/supabase-progress';
import { ENGLISH_GAME_TITLES, ENGLISH_LEVELS, LanguageButton, useLanguage } from '@/lib/language';
import { loadSoundSettings, startMusic, startMusicFor, stopMusic } from '@/lib/game-sounds';
import {
  ALL_GAME_IDS, EXERCISES_PER_GAME, exercisesForLevel, GAMES_META,
  LEVELS, LEVEL_COLORS, LEVEL_ICONS, LEVEL_MAX_STARS, LEVEL_NAMES, LEVEL_PASS_STARS,
  MAX_HEARTS, MAX_STARS_PER_GAME, TOTAL_STARS_POSSIBLE, OUTFIT_STYLES, MEDAL_COLORS, latestTitleForGold, starQualitiesFor,
  getExerciseTimeSec, isDifficultyUnlocked, levelCompletion, activeTutaStars, recordExamPassed, recordPlayResult, recordGroupCompletion, starsFor,
  type GameId, type Level, type MedalTier, type PlayProgress, type RewardInventory,
} from '@/shared/play-games';

const ink = '#183C38';
const green = '#176B56';

function touch(success = false) {
  if (Platform.OS !== 'web') void (success ? Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success) : Haptics.selectionAsync()).catch(() => {});
}

// Duolingo-style S-curve horizontal offsets (alternating center, right, left)
const ZIGZAG = [0, 52, 72, 52, 0, -52, -72, -52];

type PlayView =
  | { name: 'path'; level: Level }
  | { name: 'play'; level: Level; gameId: GameId; runId: number }
  | { name: 'exam'; level: Level; runId: number };

export default function PlayScreen() {
  const [practiceRequest,setPracticeRequest]=useState(0);
  const {registerPractice}=useHeartBank();
  const router=useRouter();
  const params=useLocalSearchParams<{section?:string}>();
  useFocusEffect(useCallback(()=>{
    if(params.section==='family'){router.replace('/family-games');return;}
    return registerPractice(()=>setPracticeRequest(n=>n+1));
  },[params.section,router,registerPractice]));
  return <PlayContent practiceRequest={practiceRequest}/>;
}
function PlayContent({practiceRequest}:{practiceRequest:number}) {
  const { isEnglish } = useLanguage();
  const bank=useHeartBank();
  const [practiceOpen,setPracticeOpen]=useState(false);
  const [galleryOpen,setGalleryOpen]=useState(false);
  const [friendsOpen,setFriendsOpen]=useState(false);
  useEffect(()=>{if(practiceRequest>0)setPracticeOpen(true);},[practiceRequest]);
  const [view, setView] = useState<PlayView>({ name: 'path', level: 1 });
  const [progress, setProgress] = useState<PlayProgress | null>(null);
  const startedAt = useRef(0);
  useEffect(()=>{bank.setProtection(progress?.achievements?.protection);},[progress?.achievements?.protection,bank.setProtection]);
  const rewardRef = useRef<RewardInventory>({hints:0,extraTime:0});
  useEffect(()=>{ if(progress) rewardRef.current=progress.rewards; },[progress]);

  useFocusEffect(useCallback(() => {
    let alive = true;
    startedAt.current = Date.now();
    loadPlayProgress().then(p => { if (alive) setProgress(p); }).catch(() => { if (alive) setProgress(null); });
    void loadSoundSettings().then(() => startMusic()).catch(() => {});
    return () => { alive = false; };
  }, []));

  useEffect(() => {
    if (view.name === 'play') void startMusicFor(view.gameId, view.level);
    else if (view.name === 'exam') void startMusicFor('speed-match', view.level);
    return () => { if (view.name === 'play' || view.name === 'exam') stopMusic(); };
  }, [view]);

  const handleFinish = useCallback((gameId: GameId, level: Level) => (score: number, total: number, result?: { earnedStars?: number; medalTier?: MedalTier; durationSec?:number }) => {
    const elapsed = startedAt.current ? (Date.now() - startedAt.current) / 1000 : 5;
    const durationSec = Math.max(1, Math.round(result?.durationSec ?? elapsed));
    setProgress(prev => {
      const base = prev ?? { stars: {}, starQualities: {}, completed: [], examPassed: {}, totalStars: 0, goldStars: 0, titles: [], rewards: { hints: 0, extraTime: 0 }, friendInvites: 0, sessions: [] };
      const current = starsFor(base, gameId, level);
      const targetStars = typeof result?.earnedStars === 'number'
        ? Math.max(current, Math.min(MAX_STARS_PER_GAME, result.earnedStars))
        : score > 0
          ? Math.min(MAX_STARS_PER_GAME, current + 1)
          : current;
      const next = recordPlayResult(base, gameId, level, score, total, durationSec, targetStars, result?.medalTier);
      void saveProgressThenUpload(next, { gameId, level, score, stars: targetStars }, {
        saveLocal: savePlayProgress,
        getChildId: getActiveChildId,
        upload: saveGameSession,
      }).then(status => {
        if (status === 'local-only') console.info('Game result saved locally; cloud sync is unavailable or not enabled.');
        if (status === 'local-failed') console.warn('Could not save game result locally.');
      });
      return next;
    });
  }, []);

  const handleExamPass = useCallback((level: Level) => () => {
    setProgress(prev => {
      const base = prev ?? { stars: {}, starQualities: {}, completed: [], examPassed: {}, totalStars: 0, goldStars: 0, titles: [], rewards: { hints: 0, extraTime: 0 }, friendInvites: 0, sessions: [] };
      const next = recordExamPassed(base, level);
      void savePlayProgress(next);
      return next;
    });
  }, []);

  const useReward = useCallback((kind: keyof RewardInventory) => {
    if(activeProtection(progress?.achievements)?.kind==='purple')return true;
    if (rewardRef.current[kind] <= 0) return false;
    rewardRef.current = {...rewardRef.current,[kind]:rewardRef.current[kind]-1};
    setProgress(prev => {
      if (!prev || (prev.rewards?.[kind] ?? 0) <= 0) return prev;
      const next = { ...prev, rewards: { ...prev.rewards, [kind]: Math.max(0, (prev.rewards?.[kind] ?? 0) - 1) } };
      void savePlayProgress(next);
      return next;
    });
    return true;
  }, [progress?.achievements]);

  const finishGroup = useCallback((friends:number)=>{setProgress(prev=>{if(!prev)return prev;const next=recordGroupCompletion(prev,friends);void savePlayProgress(next);return next;});},[]);

  if (!progress || !bank.ready) {
    return (
      <ScreenContainer containerClassName="bg-[#FFF9ED]" safeAreaClassName="bg-[#FFF9ED]">
        <RNView style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 }}>
          <InteractiveTuta mood="think" message={uiText(isEnglish, "Tuta is setting up the game path...")} size={90} />
        </RNView>
      </ScreenContainer>
    );
  }

  if(friendsOpen)return <ScreenContainer containerClassName="bg-[#FFF9ED]" safeAreaClassName="bg-[#FFF9ED]"><ScrollView contentContainerStyle={s.page}><FriendGroups key={String(isEnglish)} level={view.level} progress={progress} onComplete={finishGroup} onBack={()=>setFriendsOpen(false)}/></ScrollView></ScreenContainer>;
  if(galleryOpen)return <ScreenContainer containerClassName="bg-[#FFF9ED]" safeAreaClassName="bg-[#FFF9ED]"><ScrollView contentContainerStyle={s.page}><AchievementGallery progress={progress} now={bank.now} onBack={()=>setGalleryOpen(false)}/></ScrollView></ScreenContainer>;
  if(practiceOpen) return <ScreenContainer containerClassName="bg-[#FFF9ED]" safeAreaClassName="bg-[#FFF9ED]"><ScrollView contentContainerStyle={s.page}><HeartPractice key={String(isEnglish)} level={view.level} onBack={()=>{setPracticeOpen(false);setView({name:'path',level:view.level});}}/></ScrollView></ScreenContainer>;

  // ---------- LEVEL EXAM ----------
  if (view.name === 'exam') {
    return (
      <ScreenContainer containerClassName="bg-[#FFF9ED]" safeAreaClassName="bg-[#FFF9ED]">
        <ScrollView contentContainerStyle={s.page} showsVerticalScrollIndicator={false}>
          <LevelExamRunner
            key={`exam-${view.level}-${view.runId}-${isEnglish}`}
            level={view.level}
            onPass={handleExamPass(view.level)}
            onNextLevel={() => setView({name:"path",level:Math.min(5,view.level+1) as Level})}
            onBack={() => setView({ name: 'path', level: view.level })}
            onReplay={() => setView(v => (v.name === 'exam' ? { ...v, runId: v.runId + 1 } : v))}
          />
        </ScrollView>
      </ScreenContainer>
    );
  }

  // ---------- PLAY ONE GAME (10 exercises per star, 5 stars max, per-level timer, 5 hearts) ----------
  if (view.name === 'play') {
    const idx = ALL_GAME_IDS.indexOf(view.gameId);
    const nextGameId = idx >= 0 && idx + 1 < ALL_GAME_IDS.length ? ALL_GAME_IDS[idx + 1] : null;
    const comp = levelCompletion(progress, view.level);
    const timeSec = getExerciseTimeSec(view.level);

    const onNextGame = nextGameId
      ? () => {
          startedAt.current = Date.now();
          setView({ name: 'play', level: view.level, gameId: nextGameId, runId: Date.now() });
        }
      : comp.examUnlocked && !comp.examPassed
        ? () => setView({ name: 'exam', level: view.level, runId: Date.now() })
        : undefined;

    const nextGameLabel = nextGameId
      ? isEnglish ? `Next game: ${ENGLISH_GAME_TITLES[nextGameId]}` : `اللعبة التالية: ${GAMES_META[nextGameId].title}`
      : comp.examUnlocked && !comp.examPassed
        ? uiText(isEnglish, "👑 Start the placement test!")
        : undefined;

    return (
      <ScreenContainer containerClassName="bg-[#FFF9ED]" safeAreaClassName="bg-[#FFF9ED]">
        <ScrollView contentContainerStyle={s.page} showsVerticalScrollIndicator={false}>
          <GameRunner
            key={`${view.gameId}-${view.level}-${view.runId}-${isEnglish}`}
            gameId={view.gameId}
            level={view.level}
            stars={starsFor(progress, view.gameId, view.level)}
            onBack={() => setView({ name: 'path', level: view.level })}
            onFinish={handleFinish(view.gameId, view.level)}
            onReplay={() => {
              startedAt.current = Date.now();
              setView(v => (v.name === 'play' ? { ...v, runId: v.runId + 1 } : v));
            }}
            onNextGame={onNextGame}
            nextGameLabel={nextGameLabel}
            inventory={bank.protection?.kind==='purple'?{hints:Math.max(1,progress.rewards.hints),extraTime:Math.max(1,progress.rewards.extraTime)}:progress.rewards}
            onUseReward={useReward}
          />
          <Text style={s.footer}>{" " + uiText(isEnglish, "Level") + " "}{view.level}: {isEnglish ? ENGLISH_LEVELS[view.level] : LEVEL_NAMES[view.level]} • {isEnglish ? `${exercisesForLevel(view.level)} exercises per star (${MAX_STARS_PER_GAME} stars) • ${timeSec} seconds per exercise • ${MAX_HEARTS} hearts` : `${exercisesForLevel(view.level)} تمارين لكل نجمة (${MAX_STARS_PER_GAME} نجوم) · ${timeSec} ثوانٍ لكل تمرين · ${MAX_HEARTS} قلوب`}
          </Text>
        </ScrollView>
      </ScreenContainer>
    );
  }

  // ---------- DUOLINGO-STYLE WINDING PATH ----------
  const level = view.level;
  const comp = levelCompletion(progress, level);
  const levelColor = LEVEL_COLORS[level];
  const levelTimeSec = getExerciseTimeSec(level);
  const examStarsColor = comp.examPassed ? '#16A34A' : comp.examUnlocked ? '#F59E0B' : '#94A3B8';

  return (
    <ScreenContainer containerClassName="bg-[#FFF9ED]" safeAreaClassName="bg-[#FFF9ED]">
      <ScrollView contentContainerStyle={s.page} showsVerticalScrollIndicator={false}>
        {/* Top stats bar */}
        <RNView style={s.top}>
          <RNView style={{flexDirection: 'row', alignItems: 'center', gap: 8}}><Text style={s.brand}>✦ {isEnglish?'Play with Tuta':'هيا نلعب مع توتة'}</Text><LanguageButton /></RNView>
          <RNView style={s.topStats}>
            <Pressable style={s.heartStat} onPress={bank.practice}>
              <Icon name="heart" size={18} color="#E11D48" />
              <Text style={s.heartStatText}>{bank.hearts}/{MAX_HEARTS}</Text>
            </Pressable>
            <RNView style={s.starPill}>
              <Icon name="star" size={19} color="#AA6810" />
              <Text style={s.starText}>{activeTutaStars(progress)} / {TOTAL_STARS_POSSIBLE}</Text>
            </RNView>
          </RNView>
        </RNView>

        <Pressable onPress={()=>setGalleryOpen(true)} style={[s.inviteBtn,{backgroundColor:'#7C3AED'}]}><Icon name="shield-star" size={24} color="#FFF"/><Text style={s.inviteText}>{"" + uiText(isEnglish, "Special shields and hearts ·") + " "}{Math.floor(progress.goldStars/10)}{" " + uiText(isEnglish, "shields") + ""}</Text></Pressable>
        {bank.protection?<Text style={{textAlign:'center',fontWeight:'900',color:HEART_REWARDS[bank.protection.kind].color}}>♥ {isEnglish?englishText(HEART_REWARDS[bank.protection.kind].name):HEART_REWARDS[bank.protection.kind].name} · {Math.ceil((bank.protection.until-bank.now)/60000)}{" " + uiText(isEnglish, "min remaining") + ""}</Text>:null}
        <RNView style={s.boosterRow}>
          <RNView style={s.titlePill}><Icon name="medal" size={18} color="#B45309" /><Text style={s.titlePillText}>{isEnglish?englishText(latestTitleForGold(progress.goldStars)):latestTitleForGold(progress.goldStars)}</Text></RNView>
          <RNView style={s.goldPill}><Icon name="star-four-points" size={16} color={MEDAL_COLORS.gold} /><Text style={s.goldText}>{progress.goldStars}{" " + uiText(isEnglish, "gold stars") + ""}</Text></RNView>
          <RNView style={s.rewardPill}><Icon name="lightbulb-on" size={16} color="#7C3AED" /><Text style={s.rewardText}>{progress.rewards.hints}{" " + uiText(isEnglish, "hints") + ""}</Text></RNView>
          <RNView style={s.rewardPill}><Icon name="timer-plus" size={16} color="#2563EB" /><Text style={s.rewardText}>{progress.rewards.extraTime}{" " + uiText(isEnglish, "extra time") + ""}</Text></RNView>
        </RNView>
        <Pressable style={s.inviteBtn} onPress={()=>setFriendsOpen(true)}><Icon name="account-multiple-plus" size={18} color="#FFF" /><Text style={s.inviteText}>{uiText(isEnglish, "Invite friends · Challenges and shields")}</Text></Pressable>

        {bank.hearts<MAX_HEARTS ? <Pressable style={s.heartStat} onPress={bank.practice}><Text style={s.heartStatText}>{isEnglish?`♥ Heart in ${bank.seconds}s • Practice to restore a heart`:`♥ قلب جديد خلال ${bank.seconds} ث · تدرّب لاستعادة قلب`}</Text></Pressable>:null}
        {/* Horizontal 5-Level Selector (المبتدئ -> الماهر -> المتوسط -> البارع -> الأكثر صعوبة) */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.lvlStrip}>
          {LEVELS.map(l => {
            const unlocked = isDifficultyUnlocked(progress, l);
            const lc = levelCompletion(progress, l);
            const selected = l === level;
            const sec = getExerciseTimeSec(l);
            return (
              <Pressable
                key={l}
                accessibilityRole="button"
                accessibilityState={{ selected, disabled: !unlocked }}
                disabled={!unlocked}
                onPress={() => { touch(); setView({ name: 'path', level: l }); }}
                style={[
                  s.lvlTab,
                  selected ? { backgroundColor: LEVEL_COLORS[l], borderColor: LEVEL_COLORS[l] } : {},
                  !unlocked ? { opacity: 0.55 } : {},
                ]}
              >
                <Icon
                  name={lc.examPassed ? 'check-circle' : unlocked ? (LEVEL_ICONS[l] as never) : 'lock'}
                  size={18}
                  color={selected ? '#FFF' : lc.examPassed ? green : LEVEL_COLORS[l]}
                />
                <Text style={[s.lvlTabText, selected ? { color: '#FFF' } : {}]}>
                  {l}. {isEnglish ? ENGLISH_LEVELS[l] : LEVEL_NAMES[l]} ({sec}{isEnglish ? "s" : "ث"})
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* Active Level Banner (60% star goal!) */}
        <RNView style={[s.hero, { backgroundColor: levelColor }]}>
          <InteractiveTuta
            mood={comp.examPassed ? 'celebrate' : comp.examUnlocked ? 'happy' : 'idle'}
            outfit={comp.examPassed ? 'champion' : 'default'}
            message={uiText(isEnglish, "Let’s collect the stars!")}
            size={74}
            showBubble={false}
          />
          <RNView style={{ flex: 1, minWidth: 0 }}>
            <Text style={s.heroTitle}>{uiText(isEnglish, "Level")} {level}: {isEnglish ? ENGLISH_LEVELS[level] : LEVEL_NAMES[level]}</Text>
            <Text style={s.heroSub}>{isEnglish?`${ALL_GAME_IDS.length} games × 5 stars (${exercisesForLevel(level)} exercises/star) • ${levelTimeSec}s per exercise • 5 hearts`:`${ALL_GAME_IDS.length} لعبة × 5 نجوم (${exercisesForLevel(level)} تمارين لكل نجمة) · ${levelTimeSec} ث لكل تمرين · 5 قلوب`}</Text>
            <RNView style={s.heroBarTrack}>
              <RNView style={[s.heroBarFill, { width: `${comp.percent}%` }]} />

            </RNView>
            <Text style={s.heroPct}>
              {isEnglish?`⭐ ${comp.stars} / ${LEVEL_MAX_STARS} stars (${comp.percent}%)`:`⭐ ${comp.stars} / ${LEVEL_MAX_STARS} نجمة (${comp.percent}٪)`}
            </Text>
          </RNView>
        </RNView>

        <Pressable onPress={()=>setView({name:'exam',level,runId:Date.now()})} style={[s.examNode,{backgroundColor:'#176B56',borderBottomColor:'#134C3D'}]}><Text style={s.examNodeTitle}>{isEnglish?'Skip the level — take the test':'تجاوز المستوى — اختبر مهاراتك'}</Text><Text style={s.examNodeSub}>{isEnglish?'10 questions · Pass with 70%':'10 أسئلة · النجاح بنسبة 70٪'}</Text></Pressable>
        {/* Winding Duolingo Node Path */}
        <RNView style={s.pathWrap}>
          {ALL_GAME_IDS.map((gameId, index) => {
            const meta = GAMES_META[gameId];
            const outfitTheme = OUTFIT_STYLES[gameId];
            const st = starsFor(progress, gameId, level);
            const offset = ZIGZAG[index % ZIGZAG.length];
            const isNext = index === 0 || (st === 0 && (index === 0 || starsFor(progress, ALL_GAME_IDS[index - 1], level) > 0));
            return (
              <RNView key={gameId} style={s.nodeRow}>
                {index > 0 ? <RNView style={s.connectorDot} /> : null}
                <RNView style={[s.nodeAlign, { transform: [{ translateX: offset }] }]}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={isEnglish?`${ENGLISH_GAME_TITLES[gameId]}, ${st} of ${MAX_STARS_PER_GAME} stars`:`${meta.title}، ${st} من ${MAX_STARS_PER_GAME} نجوم`}
                    onPress={() => {
                      touch();
                      startedAt.current = Date.now();
                      setView({ name: 'play', level, gameId, runId: Date.now() });
                    }}
                    style={({ pressed }) => [
                      s.nodeBtn,
                      {
                        backgroundColor: st >= MAX_STARS_PER_GAME ? '#22C55E' : st > 0 ? meta.accent : isNext ? levelColor : '#FFFFFF',
                        borderColor: st > 0 ? '#FFFFFF' : meta.accent,
                        borderBottomColor: st >= MAX_STARS_PER_GAME ? '#15803D' : isNext ? '#0F172A33' : meta.accent,
                        transform: [{ translateY: pressed ? 3 : 0 }],
                      },
                    ]}
                  >
                    <Icon
                      name={meta.icon as never}
                      size={32}
                      color={st > 0 || isNext ? '#FFF' : meta.accent}
                    />
                    <RNView style={[s.outfitMini, { backgroundColor: outfitTheme.tint, borderColor: outfitTheme.ring }]}>
                      <Text style={{ fontSize: 12 }}>{outfitTheme.accessory}</Text>
                    </RNView>
                  </Pressable>

                  <RNView style={s.nodeStars}>
                    {Array.from({ length: MAX_STARS_PER_GAME }, (_, i) => {
                      const quality = starQualitiesFor(progress, gameId, level)[i];
                      const color = quality ? MEDAL_COLORS[quality] : '#D1D5DB';
                      return <Icon key={i} name="star" size={15} color={i < st ? color : '#D1D5DB'} />;
                    })}
                  </RNView>

                  <RNView style={[s.nodeLabelPill, { backgroundColor: meta.bg }]}>
                    <Text style={[s.nodeNum, { color: meta.accent }]}>{index + 1}</Text>
                    <Text style={s.nodeTitle}>{isEnglish ? ENGLISH_GAME_TITLES[gameId] : meta.title}</Text>
                  </RNView>
                  {modesFor(gameId).length>0&&!EMBEDDED_ONLY_SET.has(gameId)&&<Text style={{fontSize:11,color:meta.accent,fontWeight:"700",textAlign:"center"}}>{modesFor(gameId).length+1} {isEnglish?"play modes":"طرق للعب"}</Text>}
                </RNView>
              </RNView>
            );
          })}

          {/* Checkpoint Exam Node (Castle / Crown) */}
          <RNView style={s.nodeRow}>
            <RNView style={s.connectorDot} />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={isEnglish?`Level ${level} test${comp.examUnlocked ? "" : ", locked"}`:`اختبار المستوى ${level}${comp.examUnlocked?"":"، مغلق"}`}
              disabled={!comp.examUnlocked}
              onPress={() => {
                touch(true);
                setView({ name: 'exam', level, runId: Date.now() });
              }}
              style={({ pressed }) => [
                s.examNode,
                {
                  backgroundColor: examStarsColor,
                  borderBottomColor: comp.examPassed ? '#15803D' : comp.examUnlocked ? '#B45309' : '#64748B',
                  opacity: comp.examUnlocked ? 1 : 0.72,
                  transform: [{ translateY: pressed ? 3 : 0 }],
                },
              ]}
            >
              <Icon name={comp.examPassed ? 'trophy' : comp.examUnlocked ? 'crown' : 'lock'} size={38} color="#FFF" />
              <Text style={s.examNodeTitle}>
                {comp.examPassed ? uiText(isEnglish,`Level ${level} test passed! ✅`,`نجحت في اختبار المستوى ${level}! ✅`) : uiText(isEnglish,`Level ${level} test`,`اختبار المستوى ${level}`)}
              </Text>
              <Text style={s.examNodeSub}>
                {comp.examPassed
                  ? level < 5 ? uiText(isEnglish,`Level ${level + 1} is now unlocked!`,`فُتح المستوى ${level+1}!`) : uiText(isEnglish, "You completed all the levels! 🏆")
                  : comp.examUnlocked
                    ? uiText(isEnglish, "10 questions · 70% to pass","10 أسئلة · النجاح بنسبة 70٪")
                    : uiText(isEnglish,`Collect ${LEVEL_PASS_STARS - comp.stars} additional stars (60% goal)`,`اجمع ${LEVEL_PASS_STARS-comp.stars} نجمة إضافية (هدف 60٪)`)}
              </Text>
            </Pressable>
          </RNView>
        </RNView>

        <Text style={s.footer}>{" " + uiText(isEnglish, "Each game gets harder, from beginner to expert. Pass the level test with 70% to unlock the next level!", "تزداد صعوبة الألعاب تدريجياً. اجتز الاختبار بنسبة 70٪ لفتح المستوى التالي!") + " "}</Text>
      </ScrollView>
    </ScreenContainer>
  );
}

const s = StyleSheet.create({
  page: { width: '100%', maxWidth: 640, alignSelf: 'center', padding: 16, paddingBottom: 40, gap: 13 },
  top: { flexWrap: 'wrap', flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  brand: { fontSize: 19, fontWeight: '900', color: ink },
  topStats: { flexDirection: 'row-reverse', alignItems: 'center', gap: 7 },
  heartStat: { flexDirection: 'row-reverse', alignItems: 'center', gap: 3, backgroundColor: '#FFF1F2', borderRadius: 999, paddingHorizontal: 10, paddingVertical: 6 },
  heartStatText: { color: '#BE123C', fontWeight: '900', fontSize: 13 },
  starPill: { flexDirection: 'row-reverse', gap: 4, alignItems: 'center', backgroundColor: '#FFE5A1', paddingHorizontal: 11, paddingVertical: 6, borderRadius: 999 },
  starText: { color: '#855213', fontWeight: '900', fontSize: 13 },
  lvlStrip: { flexDirection: 'row-reverse', gap: 8, paddingVertical: 2 },
  lvlTab: { flexDirection: 'row-reverse', alignItems: 'center', gap: 5, backgroundColor: '#FFF', borderWidth: 1.5, borderColor: '#E2E8F0', borderRadius: 999, paddingHorizontal: 13, paddingVertical: 8 },
  lvlTabText: { color: ink, fontWeight: '900', fontSize: 13 },
  hero: { borderRadius: 26, padding: 16, flexDirection: 'row', alignItems: 'center', gap: 12 },
  heroTitle: { color: '#FFF9E9', fontWeight: '900', fontSize: 22, textAlign: 'right' },
  heroSub: { color: '#FFFFFFE6', fontSize: 13, fontWeight: '700', textAlign: 'right', marginTop: 2 },
  heroBarTrack: { height: 12, backgroundColor: '#FFFFFF38', borderRadius: 6, overflow: 'hidden', marginTop: 10, position: 'relative', flexDirection: 'row-reverse' },
  heroBarFill: { height: '100%', backgroundColor: '#FFDA73', borderRadius: 6 },
  goalMarker: { position: 'absolute', top: 0, bottom: 0, width: 3, backgroundColor: '#FFF' },
  heroPct: { color: '#FFF9E9', fontSize: 12, fontWeight: '800', textAlign: 'right', marginTop: 6 },
  pathWrap: { alignItems: 'center', paddingVertical: 10, gap: 4 },
  nodeRow: { alignItems: 'center', width: '100%', gap: 4 },
  connectorDot: { width: 6, height: 16, borderRadius: 3, backgroundColor: '#D6E2D9' },
  nodeAlign: { alignItems: 'center', gap: 5 },
  nodeBtn: {
    width: 78,
    height: 78,
    borderRadius: 39,
    borderWidth: 3,
    borderBottomWidth: 7,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  outfitMini: {
    position: 'absolute',
    top: -6,
    right: -6,
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nodeStars: { flexDirection: 'row-reverse', gap: 2 },
  nodeLabelPill: { flexDirection: 'row-reverse', alignItems: 'center', gap: 5, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4, borderWidth: 1, borderColor: '#00000010' },
  nodeNum: { fontSize: 12, fontWeight: '900' },
  nodeTitle: { fontSize: 13, fontWeight: '800', color: ink },
  examNode: {
    width: '92%',
    maxWidth: 340,
    borderRadius: 26,
    borderBottomWidth: 7,
    paddingVertical: 18,
    paddingHorizontal: 18,
    alignItems: 'center',
    gap: 6,
    marginTop: 8,
  },
  examNodeTitle: { color: '#FFF', fontSize: 19, fontWeight: '900', textAlign: 'center' },
  examNodeSub: { color: '#FFFFFFEE', fontSize: 13, fontWeight: '700', textAlign: 'center' },

  boosterRow: { flexDirection: 'row-reverse', flexWrap: 'wrap', gap: 8 },
  titlePill: { flexDirection: 'row-reverse', alignItems: 'center', gap: 5, backgroundColor: '#FFF7ED', borderRadius: 999, paddingHorizontal: 12, paddingVertical: 8 },
  titlePillText: { color: '#9A3412', fontWeight: '900', fontSize: 13 },
  goldPill: { flexDirection: 'row-reverse', alignItems: 'center', gap: 5, backgroundColor: '#FFFBEB', borderRadius: 999, paddingHorizontal: 12, paddingVertical: 8 },
  goldText: { color: '#854D0E', fontWeight: '900', fontSize: 13 },
  rewardPill: { flexDirection: 'row-reverse', alignItems: 'center', gap: 5, backgroundColor: '#F5F3FF', borderRadius: 999, paddingHorizontal: 12, paddingVertical: 8 },
  rewardText: { color: '#5B21B6', fontWeight: '900', fontSize: 13 },
  inviteBtn: { flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: '#2563EB', borderRadius: 18, paddingHorizontal: 14, paddingVertical: 12 },
  inviteText: { color: '#FFF', fontWeight: '900', fontSize: 14 },
  footer: { color: '#52695E', textAlign: 'center', fontSize: 12, lineHeight: 20, marginTop: 8 },
});
