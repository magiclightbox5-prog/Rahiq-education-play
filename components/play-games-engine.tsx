import {feedbackPhrase} from '@/shared/game-feedback';
import { uiText } from '@/shared/ui-translations';
import { englishText, englishQuestion } from '@/shared/english-games';
import { createContext, useContext, useCallback, useEffect, useRef, useState, type ReactNode, type MutableRefObject } from 'react';
import { ActivityIndicator, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons as Icon } from "@/components/app-icon";
import * as Haptics from 'expo-haptics';
import Svg, { Polyline } from 'react-native-svg';
import {
  COLOR_ROUNDS, SHAPE_ROUNDS, PALETTE, SHAPES, DOT_ROUNDS, advanceDot,
  GENERATORS, SEQ_EMOJIS, MISSING_POOL, COUNT_OBJECTS, NUMBERS_AR,
  EXERCISES_PER_GAME, exercisesForLevel, EXERCISE_TIME_SEC, MAX_HEARTS, MAX_STARS_PER_GAME,
  EXAM_QUESTIONS_COUNT, EXAM_PASS_SCORE,
  GAMES_META, OUTFIT_STYLES, getExerciseTimeSec, getTutaOutfitForGame, loseHeart, MEDAL_COLORS, MEDAL_LABELS, medalTierForRound,
  gameStarsForSpeed, exerciseStarsForSpeed, nextStarCountAfterRound,
  generateLevelExam, levelConfig,
  randomPraise, randomSpeedPraise, randomEncourage, pick, shuffle, randomInt,
  type GameId, type Level, type MedalTier, type QuizQuestion, type TutaOutfit, type RewardInventory,
} from '@/shared/play-games';
import { useGameHearts, useHeartBank } from '@/lib/heart-context';
import { variedBatch, freshRound, uniqueRounds, TUTA_PROPS } from '@/shared/varied-exercises';
import { InteractiveTuta, type TutaMood } from '@/components/interactive-tuta';
import { playStars, sfx, type SfxName } from '@/lib/game-sounds';
import { EmbeddedTutaChallenge } from '@/components/kids-challenges';
import { modesFor, EMBEDDED_ONLY_SET, MODE_LABELS, type EmbeddedMode } from '@/shared/unified-tuta';
import { DinoGameEmbed } from '@/components/dino-game-embed';
import { useLanguage, ENGLISH_GAME_TITLES } from '@/lib/language';
import { getGameVisualTheme } from '@/shared/rahiq-visual-identity';
import { GameWorldBackdrop } from '@/components/game-world-backdrop';

const ink = '#183C38';
const green = '#176B56';

function touch(success = false) {
  if (Platform.OS !== 'web') void (success ? Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success) : Haptics.selectionAsync()).catch(() => {});
}

const FeedbackContext=createContext<{errors:MutableRefObject<number>;correct:MutableRefObject<number>;event:{mood:TutaMood;id:number}|null;answer:(ok:boolean)=>void}|null>(null);
function FeedbackScope({children}:{children:ReactNode}){const errors=useRef(0),correct=useRef(0),seq=useRef(0);const [event,setEvent]=useState<{mood:TutaMood;id:number}|null>(null);const timer=useRef<ReturnType<typeof setTimeout>|null>(null);const answer=useCallback((ok:boolean)=>{if(ok)correct.current++;else errors.current++;sfx(ok?(correct.current%3===0?'star':correct.current%3===1?'correct':'bonus'):'wrong');if(timer.current)clearTimeout(timer.current);setEvent({mood:ok?'happy':errors.current>=5&&correct.current===0?'determined':'sad',id:++seq.current});timer.current=setTimeout(()=>setEvent(null),1200);},[]);useEffect(()=>()=>{if(timer.current)clearTimeout(timer.current);},[]);return <FeedbackContext.Provider value={{errors,correct,event,answer}}>{children}</FeedbackContext.Provider>;}
function useFeedback(){const f=useContext(FeedbackContext);if(!f)throw new Error('FeedbackScope missing');return f;}

export interface RunnerProps {
  gameId: GameId;
  level: Level;
  stars: number;
  onFinish: (score: number, total: number, result?: { earnedStars?: number; medalTier?: MedalTier; durationSec?:number }) => void;
  onBack: () => void;
  onReplay: () => void;
  onNextGame?: () => void;
  nextGameLabel?: string;
  inventory?: RewardInventory;
  onUseReward?: (kind: keyof RewardInventory) => boolean;
}

export function HeartsRow({ hearts, total = MAX_HEARTS }: { hearts: number; total?: number }) {
  const { isEnglish } = useLanguage();
  return (
    <View style={s.heartsWrap} accessible accessibilityLabel={isEnglish ? `${hearts} of ${total} hearts remaining` : `القلوب المتبقية ${hearts} من ${total}`}>
      {Array.from({ length: total }, (_, i) => (
        <Icon
          key={i}
          name={i < hearts ? 'heart' : 'heart-outline'}
          size={20}
          color={i < hearts ? '#E11D48' : '#CBD5E1'}
        />
      ))}
      <Text style={s.heartsText}>{hearts}</Text>
    </View>
  );
}

export function TimerPill({ timeLeft, budget = EXERCISE_TIME_SEC }: { timeLeft: number; budget?: number }) {
  const { isEnglish } = useLanguage();
  const ratio = Math.max(0, Math.min(1, timeLeft / Math.max(1, budget)));
  const bg = timeLeft <= Math.max(1.5, budget * 0.25) ? '#DC2626' : timeLeft <= budget * 0.55 ? '#D97706' : '#16A34A';
  return (
    <View style={[s.timerPill, { backgroundColor: bg }]}>
      <Icon name="timer-outline" size={16} color="#FFF" />
      <Text style={s.timerPillText}>{Math.ceil(timeLeft)}{isEnglish ? "s" : "ث"}</Text>
      <View style={s.timerMiniTrack}>
        <View style={[s.timerMiniFill, { width: `${ratio * 100}%` }]} />
      </View>
    </View>
  );
}

export function OutOfHeartsPanel({
  outfit = 'default', timeBudget = EXERCISE_TIME_SEC, onReplay, onBack,
}: {
  outfit?: TutaOutfit; timeBudget?: number; onReplay: () => void; onBack: () => void;
}) {
  const bank = useHeartBank();
  const feedback=useFeedback();
  const { isEnglish } = useLanguage();
  return (
    <View style={s.panel}>
      <InteractiveTuta animate
        mood={feedback.errors.current>=5&&feedback.correct.current===0?'determined':'encourage'}
        outfit={outfit}
        message={isEnglish ? "Out of hearts! Practice to earn one back, or wait a little." : "انتهت القلوب! يمكنك استعادة قلب بالتدريب أو الانتظار قليلاً."}
        size={90}
        autoSpeak
      />
      <HeartsRow hearts={0} />
      <Text style={s.bigTitle}>{isEnglish ? "Out of hearts" : "انتهت القلوب"}</Text>
      <Text style={s.centerText}>{"" + uiText(isEnglish, "Next heart in") + " "}{bank.seconds}{uiText(isEnglish, "s. Complete 10 practice exercises to restore a heart without losing one for mistakes.")}</Text>
      <Pressable accessibilityRole="button" onPress={() => { touch(); bank.practice(); }} style={[s.action, { backgroundColor: '#E11D48' }]}>
        <Text style={s.actionText}>{isEnglish ? "Practice to earn a heart" : "تدرّب لاستعادة قلب"}</Text>
      </Pressable>
      <Pressable accessibilityRole="button" onPress={() => { touch(); onBack(); }} style={[s.action, { backgroundColor: '#E8F1EB' }]}>
        <Text style={[s.actionText, { color: green }]}>{isEnglish ? "Back to the path" : "العودة إلى المسار"}</Text>
      </Pressable>
    </View>
  );
}

function StarsRow({ count, total = MAX_STARS_PER_GAME }: { count: number; total?: number }) {
  return (
    <View style={{ flexDirection: 'row-reverse', gap: 4 }}>
      {Array.from({ length: total }, (_, i) => (
        <Icon key={i} name="star" size={total > 3 ? 30 : 34} color={i < count ? '#F2BC30' : '#D8DCD4'} />
      ))}
    </View>
  );
}
function MedalStarsRow({ count, qualities }: { count: number; qualities: MedalTier[] }) {
  return (
    <View style={{ flexDirection: 'row-reverse', gap: 4 }}>
      {Array.from({ length: MAX_STARS_PER_GAME }, (_, i) => {
        const tier = qualities[i];
        const color = i < count && tier ? MEDAL_COLORS[tier] : '#D8DCD4';
        return <Icon key={i} name="star" size={31} color={color} />;
      })}
    </View>
  );
}

function Shell({
  title, outfit, round, total, hearts, timeLeft, timeBudget, targetStar, mood, message, onBack, children,
}: {
  title: string; outfit: TutaOutfit; round: number; total: number; hearts: number; timeLeft: number; timeBudget: number;
  targetStar?: number; mood: TutaMood; message: string; onBack: () => void; children: ReactNode;
}) {
  const bank = useHeartBank();
  const feedback=useFeedback();
  const { isEnglish } = useLanguage();
  const isExam=title.includes('👑');
  const game = Object.values(GAMES_META).find(g=>g.title===title || g.id===outfit);
  const prop = game ? TUTA_PROPS[game.id][round % TUTA_PROPS[game.id].length] : undefined;
  const visual = getGameVisualTheme(game?.id ?? String(outfit));
  const pct = Math.min(100, Math.round((round / Math.max(1, total)) * 100));
  return (
    <View style={[s.shell, { backgroundColor: visual.background, borderColor: visual.border }]}>
      <GameWorldBackdrop scene={visual.scene}/>
      {/* Duolingo-style top bar: close + thick progress bar + hearts */}
      <View style={s.duoTop}>
        <Pressable accessibilityRole="button" accessibilityLabel={isEnglish ? "Back to the path" : "العودة إلى المسار"} onPress={() => { touch(); onBack(); }} style={s.closeBtn}>
          <Icon name="close" size={24} color="#64748B" />
        </Pressable>
        <View style={s.duoTrack}>
          <View style={[s.duoFill, { width: `${Math.max(4, pct)}%` }]} />
        </View>
        {!isExam&&<Pressable accessibilityLabel={isEnglish ? "Restore hearts" : "استعادة القلوب"} onPress={bank.practice}><HeartsRow hearts={hearts} /></Pressable>}
      </View>
      {bank.protection?<Text style={s.centerText}>{isEnglish ? "♥ Heart protection is active" : "♥ حماية القلوب مفعّلة"}</Text>:null}
      {hearts < MAX_HEARTS ? <Text style={s.centerText}>{isEnglish ? `Next heart in ${bank.seconds}s • Tap hearts to practice` : `قلب جديد خلال ${bank.seconds}ث • اضغط القلوب للتدريب`}</Text> : null}

      <View style={s.subHeader}>
        <View style={{ flexDirection: 'row-reverse', alignItems: 'center', gap: 6, flexShrink: 1 }}>
          <Text style={s.brandText}>{title.includes("👑") ? title : isEnglish ? ENGLISH_GAME_TITLES[game?.id ?? ""] ?? englishText(title) : title} ({Math.min(round + 1, total)}/{total})</Text>
          {typeof targetStar === 'number' ? (
            <View style={s.starBadgeMini}>
              <Icon name="star" size={14} color="#B45309" />
              <Text style={s.starBadgeMiniText}>{targetStar}/{MAX_STARS_PER_GAME}</Text>
            </View>
          ) : null}
        </View>
        <TimerPill timeLeft={timeLeft} budget={timeBudget} />
      </View>

      <InteractiveTuta animate mood={feedback.event?.mood??mood} outfit={outfit} message={feedback.event?.mood==='determined'?(isEnglish?'Take a breath and let’s try together.':'خذ نفساً وحاول معي مجدداً!'):feedback.event?.mood==='sad'?feedbackPhrase(false,feedback.event.id,isEnglish):feedback.event?.mood==='happy'?feedbackPhrase(true,feedback.event.id,isEnglish):message} activityProp={prop} actionKey={feedback.event?.id??round*1000} size={94} autoSpeak />
      <View style={[s.panel, { backgroundColor: `${visual.surface}E6`, borderColor: visual.border }]}>{children}</View>
    </View>
  );
}

function ResultPanel({
  outfit, heartsLeft, totalStars, startStars, speedTier, avgSec, praise, onReplay, onBack, onNextGame, nextGameLabel, timeBudget=EXERCISE_TIME_SEC, exerciseCount=EXERCISES_PER_GAME,
}: {
  outfit: TutaOutfit; heartsLeft: number; totalStars: number; startStars: number; speedTier: 0 | 1 | 2 | 3; avgSec: number;
  timeBudget?:number; exerciseCount?:number; praise: string; onReplay: () => void; onBack: () => void; onNextGame?: () => void; nextGameLabel?: string;
}) {
  const feedback=useFeedback();
  const { isEnglish } = useLanguage();
  const tier=medalTierForRound(avgSec,feedback.errors.current,timeBudget);
  const earnedNewStar = totalStars > startStars;
  useEffect(() => { if (totalStars > startStars) sfx('medal'); else sfx('win'); }, [totalStars, startStars]);
  const speedLabel = isEnglish ? (speedTier === 3 ? 'Lightning fast! ⚡' : speedTier === 2 ? 'Great speed! 👍' : 'Well done! Try going faster.') : speedTier === 3 ? 'سرعة عالية جدًا ⚡' : speedTier === 2 ? 'سرعة جيدة جدًا 👍' : 'أحسنتَ بالإكمال! جرّب بسرعة أكبر';
  const headline = totalStars >= MAX_STARS_PER_GAME
    ? (isEnglish ? 'All stars earned! (5/5) 🏆' : 'أكملتَ كل النجوم! (5/5) 🏆')
    : earnedNewStar
      ? (isEnglish ? `You earned star ${totalStars} of ${MAX_STARS_PER_GAME}! ⭐` : `حصلتَ على النجمة ${totalStars} من ${MAX_STARS_PER_GAME}! ⭐`)
      : (isEnglish ? 'Great job!' : 'أحسنت يا بطل!');
  const cleanPraise = isEnglish ? englishText(praise) : praise;
  const speakMsg = totalStars >= MAX_STARS_PER_GAME
    ? uiText(isEnglish,`${cleanPraise} You completed five stars in this game!`,`${cleanPraise} أكملت النجوم الخمس في هذه اللعبة!`)
    : earnedNewStar
      ? uiText(isEnglish,`${cleanPraise} You earned star ${totalStars} of five!`,`${cleanPraise} حصلت على النجمة ${totalStars} من خمس نجوم!`)
      : cleanPraise;

  return (
    <View style={s.panel}>
      <InteractiveTuta animate mood="celebrate" outfit={outfit} message={speakMsg} size={90} autoSpeak />
      <StarsRow count={totalStars} total={MAX_STARS_PER_GAME} /><View style={{flexDirection:'row-reverse',alignItems:'center',gap:8}}><Icon name="star" size={42} color={MEDAL_COLORS[tier]}/><Text style={s.bigTitle}>{isEnglish ? englishText(MEDAL_LABELS[tier])+" star" : `نجمة ${MEDAL_LABELS[tier]}`}</Text></View><Text style={s.centerText}>{isEnglish ? "Take your time—you can always take a break." : "تعلّم على راحتك، ويمكنك أخذ استراحة."}</Text>
      <Text style={s.bigTitle}>{headline}</Text>
      <Text style={s.centerText}>{speedLabel}</Text>
      <View style={s.statsRow}>
        <View style={s.statChip}>
          <Icon name="star" size={18} color="#D97706" />
          <Text style={s.statVal}>{totalStars} / {MAX_STARS_PER_GAME} {isEnglish ? "stars" : "نجوم"}</Text>
        </View>
        <View style={s.statChip}>
          <Icon name="timer-outline" size={18} color="#2563EB" />
          <Text style={s.statVal}>{avgSec.toFixed(1)} {isEnglish ? "s / exercise" : "ث/تمرين"}</Text>
        </View>
        <View style={s.statChip}>
          <Icon name="heart" size={18} color="#E11D48" />
          <Text style={s.statVal}>{heartsLeft} / {MAX_HEARTS} {isEnglish ? "hearts" : "قلوب"}</Text>
        </View>
      </View>
      {totalStars < MAX_STARS_PER_GAME ? (
        <Pressable accessibilityRole="button" onPress={() => { touch(true); onReplay(); }} style={[s.action, { backgroundColor: '#F59E0B' }]}>
          <Text style={s.actionText}>{"" + uiText(isEnglish, "Play for star") + " "}{totalStars + 1} ({exerciseCount} {isEnglish?"exercises":"تمارين"}) ⭐</Text>
        </Pressable>
      ) : (
        <Pressable accessibilityRole="button" onPress={() => { touch(); onReplay(); }} style={s.action}>
          <Text style={s.actionText}>{uiText(isEnglish, "Play again to practice")}</Text>
        </Pressable>
      )}
      {onNextGame ? (
        <Pressable accessibilityRole="button" onPress={() => { touch(true); onNextGame(); }} style={[s.action, { backgroundColor: '#7C3AED' }]}>
          <Text style={s.actionText}>{nextGameLabel ?? (isEnglish?'Next game':'اللعبة التالية')}</Text>
        </Pressable>
      ) : null}
      <Pressable accessibilityRole="button" onPress={() => { touch(); onBack(); }} style={[s.action, { backgroundColor: '#E8F1EB' }]}>
        <Text style={[s.actionText, { color: green }]}>{isEnglish ? "Back to the path" : "العودة إلى المسار"}</Text>
      </Pressable>
    </View>
  );
}

/** Shared per-level exercise timer hook (10s for L1-L3, 8s for L4, 6s for L5). */
function useExerciseTimer(active: boolean, resetKey: number, onTimeout: () => void, budgetSec: number = EXERCISE_TIME_SEC) {
  const [timeLeft, setTimeLeft] = useState(budgetSec);
  const startMsRef = useRef(0);
  const timeoutRef = useRef(onTimeout);

  useEffect(() => { timeoutRef.current = onTimeout; }, [onTimeout]);

  useEffect(() => {
    startMsRef.current = Date.now();
  }, [resetKey, budgetSec]);

  useEffect(() => {
    if (!active) return;
    const t = setTimeout(() => {
      if (timeLeft <= 1) {
        setTimeLeft(budgetSec);
        startMsRef.current = Date.now();
        timeoutRef.current();
      } else {
        const next = timeLeft - 1;
        if (next <= 2) sfx('tick');
        setTimeLeft(next);
      }
    }, 1000);
    return () => clearTimeout(t);
  }, [active, timeLeft, resetKey, budgetSec]);

  const resetTimer = useCallback(() => {
    startMsRef.current = Date.now();
    setTimeLeft(budgetSec);
  }, [budgetSec]);

  const addTime = useCallback((seconds: number) => {
    setTimeLeft(v => Math.max(0, Math.min(budgetSec + seconds, v + seconds)));
  }, [budgetSec]);

  const readElapsedSec = useCallback(() => {
    if (!startMsRef.current) return budgetSec / 2;
    return Math.min(budgetSec, Math.max(0.2, (Date.now() - startMsRef.current) / 1000));
  }, [budgetSec]);

  return { timeLeft, resetTimer, readElapsedSec, addTime };
}

/** Shadow silhouette renderer: solid black silhouette on web and high-contrast dark mask on native. */
function ShadowEmoji({ emoji, size = 44 }: { emoji: string; size?: number }) {
  if (Platform.OS === 'web') {
    return (
      <Text
        style={{
          fontSize: size,
          color: '#0F172A',
          filter: 'brightness(0)',
        }}
      >
        {emoji}
      </Text>
    );
  }
  return (
    <View style={s.nativeShadowBox}>
      <Text style={{ fontSize: size, color: '#0F172A', opacity: 0.9, textShadowColor: '#0F172A', textShadowRadius: 1 }}>{emoji}</Text>
    </View>
  );
}

// ---------- Quiz-driven 10-exercise game (letters, numbers, counting, animals, odd-one, shadow-match, math, sequence, pattern-complete, colors, shapes) ----------
function QuizTenGame({ gameId, level, stars, onFinish, onBack, onReplay, onNextGame, nextGameLabel, inventory, onUseReward }: RunnerProps) {
  const { isEnglish } = useLanguage();
  const feedback=useFeedback();
  const meta = GAMES_META[gameId];
  const visual = getGameVisualTheme(gameId);
  const outfit = getTutaOutfitForGame(gameId);
  const timeBudget = getExerciseTimeSec(level);
  const total = exercisesForLevel(level);
  const [startStars] = useState(stars);
  const [questions] = useState<QuizQuestion[]>(() => variedBatch(gameId, level, total).map(q => isEnglish ? englishQuestion(q,level) : q));
  const [round, setRound] = useState(0);
  const [hearts, setHearts] = useGameHearts();
  const [picked, setPicked] = useState<string | null>(null);
  const [wrongIds, setWrongIds] = useState<Set<string>>(new Set());
  const [hiddenIds, setHiddenIds] = useState<Set<string>>(new Set());
  const [times, setTimes] = useState<number[]>([]);
  const [done, setDone] = useState(false);
  const [praise, setPraise] = useState('');
  const [errHint, setErrHint] = useState('');
  const [wrongCount, setWrongCount] = useState(0);
  const q = questions[round];
  useEffect(() => {
    sfx('question');
    if (q?.animalSoundKey) sfx(q.animalSoundKey as SfxName);
  }, [gameId, q?.animalSoundKey, round]);
  const advRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (advRef.current) clearTimeout(advRef.current); }, []);

  const handleTimeout = useCallback(() => {
    feedback.answer(false);
    setHearts(h => loseHeart(h));
    setWrongCount(c => c + 1);
    setErrHint('انتهى الوقت! أسرع قليلًا ⚡');
  }, []);

  const { timeLeft, resetTimer, readElapsedSec, addTime } = useExerciseTimer(!done && !picked && hearts > 0, round, handleTimeout, timeBudget);

  if (hearts <= 0) return <OutOfHeartsPanel outfit={outfit} timeBudget={timeBudget} onReplay={onReplay} onBack={onBack} />;
  if (done) {
    const avgSec = times.length ? times.reduce((a, b) => a + b, 0) / times.length : timeBudget;
    const speedTier = gameStarsForSpeed(avgSec, hearts, timeBudget);
    const totalStars = nextStarCountAfterRound(startStars, hearts);
    const medalTier = medalTierForRound(avgSec, feedback.errors.current, timeBudget);
    return (
      <ResultPanel
        exerciseCount={total}
        timeBudget={timeBudget}
        outfit={outfit}
        heartsLeft={hearts}
        totalStars={totalStars}
        startStars={startStars}
        speedTier={speedTier}
        avgSec={avgSec}
        praise={`${(isEnglish?englishText(praise):praise) || uiText(isEnglish, "Great job!")} • ${isEnglish?englishText(MEDAL_LABELS[medalTier])+" star":"نجمة "+MEDAL_LABELS[medalTier]}`}
        onReplay={onReplay}
        onBack={onBack}
        onNextGame={onNextGame}
        nextGameLabel={nextGameLabel}
      />
    );
  }

  const targetStar = Math.min(MAX_STARS_PER_GAME, startStars + 1);
  const visibleOptions = q.options.filter(opt => !hiddenIds.has(opt.id));

  const useHint = () => {
    if (!onUseReward || (inventory?.hints ?? 0) <= 0) return;
    const wrong = q.options.filter(opt => !opt.correct && !hiddenIds.has(opt.id) && !wrongIds.has(opt.id));
    if (!wrong.length) return;
    if (onUseReward('hints')) {
      sfx('hint');
      setHiddenIds(prev => new Set(prev).add(wrong[0].id));
      setErrHint('أزحنا لك خياراً غير صحيح ✨');
    }
  };
  const useExtraTime = () => {
    if (!onUseReward || (inventory?.extraTime ?? 0) <= 0) return;
    if (onUseReward('extraTime')) {
      sfx('bonus');
      addTime(5);
      setErrHint('أضفنا 5 ثوانٍ إضافية ⏱️');
    }
  };

  const handlePick = (opt: QuizQuestion['options'][number]) => {
    if (picked || wrongIds.has(opt.id) || hiddenIds.has(opt.id)) return;
    if (opt.correct) {
      const elapsed = readElapsedSec();
      const nextTimes = [...times, elapsed];
      setTimes(nextTimes);
      touch(true);
      feedback.answer(true);
      const sp = exerciseStarsForSpeed(elapsed, timeBudget);
      const p = sp === 3 ? randomSpeedPraise() : randomPraise();
      setPraise(gameId === 'animal-sound' ? `${isEnglish?englishText(p):p} ${isEnglish ? 'That is the sound of' : 'هذا صوت'} ${opt.label}` : p);
      setErrHint('');
      setPicked(opt.id);
      if (advRef.current) clearTimeout(advRef.current);
      advRef.current = setTimeout(() => {
        if (round + 1 >= total) {
          const totalStars = nextStarCountAfterRound(startStars, hearts);
          const medalTier = medalTierForRound(nextTimes.reduce((a,b)=>a+b,0) / Math.max(1, nextTimes.length), feedback.errors.current, timeBudget);
          setDone(true);
          onFinish(total, total, { earnedStars: totalStars, medalTier });
        } else {
          setRound(round + 1);
          setPicked(null);
          setWrongIds(new Set());
          setHiddenIds(new Set());
          resetTimer();
        }
      }, 1100);
    } else {
      touch();
      feedback.answer(false);
      setWrongIds(prev => new Set(prev).add(opt.id));
      setWrongCount(c => c + 1);
      const nextH = loseHeart(hearts);
      setHearts(h=>loseHeart(h));
      setErrHint(randomEncourage());
    }
  };

  const mood: TutaMood = picked ? 'happy' : wrongIds.size || errHint ? 'encourage' : 'think';
  const msg = picked ? praise : errHint || q.prompt;

  return (
    <Shell title={meta.title} outfit={outfit} round={round} total={total} hearts={hearts} timeLeft={timeLeft} timeBudget={timeBudget} targetStar={targetStar} mood={mood} message={msg} onBack={onBack}>
      <Text style={s.centerText}>{isEnglish ? englishText(q.prompt) : q.prompt}</Text>{q.animalSoundKey&&<Pressable accessibilityRole="button" onPress={()=>sfx(q.animalSoundKey as SfxName)} style={s.action}><Text style={s.actionText}>{isEnglish?"🔊 Play animal sound again":"🔊 استمع مرة أخرى"}</Text></Pressable>}
      {(inventory?.hints ?? 0) > 0 || (inventory?.extraTime ?? 0) > 0 ? (
        <View style={s.helperBar}>
          <Pressable style={[s.helperBtn, (inventory?.hints ?? 0) <= 0 ? s.helperBtnDisabled : null]} disabled={(inventory?.hints ?? 0) <= 0} onPress={useHint}><Icon name="lightbulb-on" size={18} color="#7C3AED" /><Text style={s.helperText}>{isEnglish ? "Hint" : "تلميح"} {inventory?.hints ?? 0}</Text></Pressable>
          <Pressable style={[s.helperBtn, (inventory?.extraTime ?? 0) <= 0 ? s.helperBtnDisabled : null]} disabled={(inventory?.extraTime ?? 0) <= 0} onPress={useExtraTime}><Icon name="timer-plus" size={18} color="#2563EB" /><Text style={s.helperText}>{isEnglish?"+5s":"+5 ث"} {inventory?.extraTime ?? 0}</Text></Pressable>
        </View>
      ) : null}
      <View style={[s.visualStage, { backgroundColor: visual.stage, borderColor: visual.border }]} >
        {q.displayEmoji ? <Text style={s.displayEmoji}>{q.displayEmoji}</Text> : null}
        {q.displayText ? <Text style={s.displayText}>{q.displayText}</Text> : null}
      </View>
      <View style={s.optionsGrid}>
        {visibleOptions.map(opt => {
          const state = picked && opt.correct ? 'ok' : wrongIds.has(opt.id) ? 'wrong' : picked ? 'dim' : 'idle';
          return (
            <Pressable
              key={opt.id}
              accessibilityRole="button"
              accessibilityLabel={opt.label}
              disabled={!!picked || wrongIds.has(opt.id)}
              onPress={() => handlePick(opt)}
              style={[
                s.quizOption,
                { borderColor: visual.border, backgroundColor: visual.surface },
                state === 'ok' ? { backgroundColor: '#2E9E63', borderColor: green } : state === 'wrong' ? { backgroundColor: '#F3B1A8', borderColor: '#C0392B' } : state === 'dim' ? { opacity: 0.5 } : {},
              ]}
            >
              {q.answerMode !== 'text' && opt.colorHex ? <View style={[s.swatch, { backgroundColor: opt.colorHex }]} /> : null}
              {q.answerMode !== 'text' && opt.icon ? <Icon name={opt.icon as never} size={54} color="#2868C7" /> : null}
              {q.answerMode !== 'text' && opt.shadow && opt.emoji ? <ShadowEmoji emoji={opt.emoji} size={54} /> : null}
              {q.answerMode !== 'text' && opt.emoji && !opt.colorHex && !opt.icon && !opt.shadow ? <Text style={s.optEmoji}>{opt.emoji}</Text> : null}
              {(q.answerMode === 'text' || !opt.shadow) ? <Text style={[s.quizOptText, state === 'ok' ? { color: '#FFF' } : {}]}>{isEnglish ? englishText(opt.label) : opt.label}</Text> : null}
            </Pressable>
          );
        })}
      </View>
    </Shell>
  );
}

// ---------- Connect-the-dots (10 exercises per star, 5 hearts, per-level timer) ----------
function DotsTenGame({ level, stars, onFinish, onBack, onReplay, onNextGame, nextGameLabel }: RunnerProps) {
  const {isEnglish}=useLanguage();
  const feedback=useFeedback();
  const outfit = getTutaOutfitForGame('dots');
  const timeBudget = getExerciseTimeSec(level);
  const total = exercisesForLevel(level);
  const [startStars] = useState(stars);
  const [round, setRound] = useState(0);
  const [hearts, setHearts] = useGameHearts();
  const [dotCount, setDotCount] = useState(0);
  const [solved, setSolved] = useState(false);
  const [times, setTimes] = useState<number[]>([]);
  const [done, setDone] = useState(false);
  const [msg, setMsg] = useState('اضغط النقطة رقم 1');
  const advRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (advRef.current) clearTimeout(advRef.current); }, []);

  const handleTimeout = useCallback(() => {
    feedback.answer(false);
    setHearts(h => loseHeart(h));
    setMsg('انتهى الوقت! أسرع بوصل النقاط ⚡');
  }, []);

  const { timeLeft, resetTimer, readElapsedSec } = useExerciseTimer(!done && !solved && hearts > 0, round, handleTimeout, timeBudget);

  if (hearts <= 0) return <OutOfHeartsPanel outfit={outfit} timeBudget={timeBudget} onReplay={onReplay} onBack={onBack} />;
  if (done) {
    const avgSec = times.length ? times.reduce((a, b) => a + b, 0) / times.length : timeBudget;
    const totalStars = nextStarCountAfterRound(startStars, hearts);
    return (
      <ResultPanel
        exerciseCount={total}
        timeBudget={timeBudget}
        outfit={outfit}
        heartsLeft={hearts}
        totalStars={totalStars}
        startStars={startStars}
        speedTier={gameStarsForSpeed(avgSec, hearts, timeBudget)}
        avgSec={avgSec}
        praise="رسمتَ كل الأشكال بسرعة!"
        onReplay={onReplay}
        onBack={onBack}
        onNextGame={onNextGame}
        nextGameLabel={nextGameLabel}
      />
    );
  }

  const shapeIdx = (round + (level - 1) + startStars * 3) % DOT_ROUNDS.length;
  const dot = DOT_ROUNDS[shapeIdx];

  const tapDot = (i: number) => {
    if (solved || i < dotCount) return;
    const next = advanceDot(dotCount, i, dot.points.length);
    if (next === dotCount) {
      feedback.answer(false);
      const nh = loseHeart(hearts);
      setHearts(h=>loseHeart(h));
      setMsg(`ابحث عن النقطة ${dotCount + 1} — حاول مجدداً`);
      return;
    }
    sfx('pop');
    setDotCount(next);
    if (next === dot.points.length) {
      const elapsed = readElapsedSec();
      const nt = [...times, elapsed];
      setTimes(nt);
      setSolved(true);
      feedback.answer(true);
      setMsg(`رائع! ظهر ${dot.name}`);
      advRef.current = setTimeout(() => {
        if (round + 1 >= total) {
          const totalStars = nextStarCountAfterRound(startStars, hearts);
          setDone(true);
          onFinish(total, total, { earnedStars: totalStars, medalTier: medalTierForRound(nt.reduce((a,b)=>a+b,0)/nt.length,feedback.errors.current,timeBudget) });
        } else {
          setRound(round + 1);
          setDotCount(0);
          setSolved(false);
          setMsg('اضغط النقطة رقم 1');
          resetTimer();
        }
      }, 1100);
    }
  };

  return (
    <Shell title="النقاط المضيئة" outfit={outfit} round={round} total={total} hearts={hearts} timeLeft={timeLeft} timeBudget={timeBudget} targetStar={Math.min(MAX_STARS_PER_GAME, startStars + 1)} mood={solved ? 'happy' : 'think'} message={msg} onBack={onBack}>
      <Text style={s.centerText}>{solved ? uiText(isEnglish,`Shape: ${englishText(dot.name)}`,`الشكل: ${dot.name}`) : uiText(isEnglish,`Tap dot ${dotCount + 1} of ${dot.points.length}`,`اضغط النقطة ${dotCount+1} من ${dot.points.length}`)}</Text>
      <View style={[s.board, { width: 256, height: 256 }]}>
        <Svg width="100%" height="100%" viewBox="0 0 100 100" style={StyleSheet.absoluteFill} pointerEvents="none">
          {dotCount >= 2 ? (
            <Polyline
              points={[...dot.points.slice(0, dotCount), ...(solved ? [dot.points[0]] : [])].map(p => p.join(',')).join(' ')}
              stroke="#248B72"
              strokeWidth="2.5"
              strokeLinejoin="round"
              fill={solved ? '#DFF4E5' : 'none'}
            />
          ) : null}
        </Svg>
        {dot.points.map((p, i) => (
          <Pressable
            key={i}
            accessibilityRole="button"
            accessibilityLabel={uiText(isEnglish,`Dot ${i+1}`,`النقطة ${i+1}`)}
            disabled={i < dotCount || solved}
            onPress={() => tapDot(i)}
            style={[s.dot, { left: `${p[0]}%`, top: `${p[1]}%`, backgroundColor: i < dotCount ? green : i === dotCount ? '#FFDA73' : '#FFF', borderColor: i < dotCount ? green : '#C0CEC4' }]}
          >
            <Text style={{ color: i < dotCount ? '#FFF' : ink, fontSize: 18, fontWeight: '900' }}>{i + 1}</Text>
          </Pressable>
        ))}
      </View>
    </Shell>
  );
}

// ---------- Memory quick matching (10 rapid 2-pair rounds per star, 5 hearts, per-level timer) ----------
function makeMemoryDeck(level: Level) {
  const chosen = pick(SEQ_EMOJIS, level+1);
  return shuffle(chosen.flatMap((e, i) => [{ key: `${e}-${i}a`, emoji: e }, { key: `${e}-${i}b`, emoji: e }]));
}
function MemoryTenGame({ level, stars, onFinish, onBack, onReplay, onNextGame, nextGameLabel }: RunnerProps) {
  const feedback=useFeedback();
  const outfit = getTutaOutfitForGame('memory');
  const timeBudget = getExerciseTimeSec(level);
  const total = exercisesForLevel(level);
  const [startStars] = useState(stars);
  const [round, setRound] = useState(0);
  const [decks]=useState(()=>uniqueRounds(()=>makeMemoryDeck(level),d=>d.map(c=>c.emoji).sort().join('|')));
  const [deck, setDeck] = useState(()=>decks[0]);
  const [flipped, setFlipped] = useState<string[]>([]);
  const [matched, setMatched] = useState<Set<string>>(new Set());
  const [hearts, setHearts] = useGameHearts();
  const [times, setTimes] = useState<number[]>([]);
  const [done, setDone] = useState(false);
  const [msg, setMsg] = useState('طابِق الزوجين بسرعة!');
  const lockRef = useRef(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (timerRef.current) clearTimeout(timerRef.current); }, []);

  const handleTimeout = useCallback(() => {
    feedback.answer(false);
    setHearts(h => loseHeart(h));
    setMsg('انتهى الوقت! أسرع في المطابقة ⚡');
  }, []);
  const { timeLeft, resetTimer, readElapsedSec } = useExerciseTimer(!done && hearts > 0, round, handleTimeout, timeBudget);

  if (hearts <= 0) return <OutOfHeartsPanel outfit={outfit} timeBudget={timeBudget} onReplay={onReplay} onBack={onBack} />;
  if (done) {
    const avgSec = times.length ? times.reduce((a, b) => a + b, 0) / times.length : timeBudget;
    const totalStars = nextStarCountAfterRound(startStars, hearts);
    return <ResultPanel exerciseCount={total} timeBudget={timeBudget} outfit={outfit} heartsLeft={hearts} totalStars={totalStars} startStars={startStars} speedTier={gameStarsForSpeed(avgSec, hearts, timeBudget)} avgSec={avgSec} praise="ذاكرة سريعة وخارقة!" onReplay={onReplay} onBack={onBack} onNextGame={onNextGame} nextGameLabel={nextGameLabel} />;
  }

  const handleFlip = (key: string, emoji: string) => {
    if (lockRef.current || flipped.includes(key) || matched.has(emoji)) return;
    sfx('flip');
    const next = [...flipped, key];
    setFlipped(next);
    if (next.length === 2) {
      lockRef.current = true;
      const a = deck.find(c => c.key === next[0])!;
      const b = deck.find(c => c.key === next[1])!;
      timerRef.current = setTimeout(() => {
        if (a.emoji === b.emoji) {
          feedback.answer(true);
          const nm = new Set(matched); nm.add(a.emoji); setMatched(nm);
          if (nm.size === deck.length / 2) {
            const nt = [...times, readElapsedSec()]; setTimes(nt);
            setMsg(randomSpeedPraise());
            if (round + 1 >= total) {
              const totalStars = nextStarCountAfterRound(startStars, hearts);
              setDone(true);
              onFinish(total, total, { earnedStars: totalStars, medalTier: medalTierForRound(nt.reduce((a,b)=>a+b,0)/nt.length,feedback.errors.current,timeBudget) });
            } else {
              setRound(round + 1);
              setDeck(decks[round+1]);
              setMatched(new Set());
              resetTimer();
            }
          }
        } else {
          feedback.answer(false);
          const nh = loseHeart(hearts); setHearts(h=>loseHeart(h));
          setMsg(`ليستا متطابقتين — حاول مجدداً`);
        }
        setFlipped([]); lockRef.current = false;
      }, 420);
    }
  };

  return (
    <Shell title="الذاكرة السريعة" outfit={outfit} round={round} total={total} hearts={hearts} timeLeft={timeLeft} timeBudget={timeBudget} targetStar={Math.min(MAX_STARS_PER_GAME, startStars + 1)} mood={hearts < MAX_HEARTS ? 'encourage' : 'think'} message={msg} onBack={onBack}>
      <View style={[s.memoryGrid, { maxWidth: 310 }]}>
        {deck.map(card => {
          const isUp = flipped.includes(card.key) || matched.has(card.emoji);
          return (
            <Pressable key={card.key} accessibilityRole="button" onPress={() => handleFlip(card.key, card.emoji)}
              style={[s.memoryCard, { width: 82, height: 82, backgroundColor: isUp ? '#FFF3D6' : '#5B6ABF', borderColor: isUp ? '#F1BC48' : '#3F4C96' }]}>
              <Text style={s.memoryFace}>{isUp ? card.emoji : '؟'}</Text>
            </Pressable>
          );
        })}
      </View>
    </Shell>
  );
}

// ---------- Memory sequence (10 exercises per star, 5 hearts, per-level input timer) ----------
function MemorySeqTenGame({ level, stars, onFinish, onBack, onReplay, onNextGame, nextGameLabel }: RunnerProps) {
  const feedback=useFeedback();
  const cfg = levelConfig(level);
  const outfit = getTutaOutfitForGame('memory-sequence');
  const timeBudget = getExerciseTimeSec(level);
  const total = exercisesForLevel(level);
  const [startStars] = useState(stars);
  const [round, setRound] = useState(0);
  const [hearts, setHearts] = useGameHearts();
  const [phase, setPhase] = useState<'show' | 'input' | 'done'>('show');
  const [sequences]=useState(()=>uniqueRounds(()=>pick(SEQ_EMOJIS,cfg.seqLen),d=>d.join('|')));
  const [seq, setSeq] = useState<string[]>(()=>sequences[0]);
  const [input, setInput] = useState<string[]>([]);
  const [hi, setHi] = useState<string | null>(null);
  const [times, setTimes] = useState<number[]>([]);
  const [flashWrong, setFlashWrong] = useState(false);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const clearAll = useCallback(() => { timers.current.forEach(clearTimeout); timers.current = []; }, []);

  useEffect(() => {
    if (phase !== 'show') return;
    clearAll();
    seq.forEach((e, i) => {
      timers.current.push(setTimeout(() => { setHi(e); sfx('tick'); }, 350 + i * 520));
      timers.current.push(setTimeout(() => setHi(h => (h === e ? null : h)), 350 + i * 520 + 340));
    });
    timers.current.push(setTimeout(() => setPhase('input'), 350 + seq.length * 520 + 140));
    return clearAll;
  }, [phase, seq, clearAll]);

  const handleTimeout = useCallback(() => {
    feedback.answer(false);
    setHearts(h => loseHeart(h));
    setInput([]);
  }, []);
  const { timeLeft, resetTimer, readElapsedSec } = useExerciseTimer(phase === 'input' && hearts > 0, round, handleTimeout, timeBudget);

  if (hearts <= 0) return <OutOfHeartsPanel outfit={outfit} timeBudget={timeBudget} onReplay={onReplay} onBack={onBack} />;
  if (phase === 'done') {
    const avgSec = times.length ? times.reduce((a, b) => a + b, 0) / times.length : timeBudget;
    const totalStars = nextStarCountAfterRound(startStars, hearts);
    return <ResultPanel exerciseCount={total} timeBudget={timeBudget} outfit={outfit} heartsLeft={hearts} totalStars={totalStars} startStars={startStars} speedTier={gameStarsForSpeed(avgSec, hearts, timeBudget)} avgSec={avgSec} praise="ذاكرة تسلسلية خارقة!" onReplay={onReplay} onBack={onBack} onNextGame={onNextGame} nextGameLabel={nextGameLabel} />;
  }

  const handleTap = (e: string) => {
    if (phase !== 'input') return;
    sfx('pop');
    const next = [...input, e];
    setInput(next);
    if (next[next.length - 1] !== seq[next.length - 1]) {
      feedback.answer(false); setFlashWrong(true); setHearts(h => loseHeart(h)); setInput([]);
      timers.current.push(setTimeout(() => setFlashWrong(false), 450));
      return;
    }
    if (next.length === seq.length) {
      feedback.answer(true);
      const nt = [...times, readElapsedSec()]; setTimes(nt);
      if (round + 1 >= total) {
        clearAll();
        const totalStars = nextStarCountAfterRound(startStars, hearts);
        setPhase('done');
        onFinish(total, total, { earnedStars: totalStars, medalTier: medalTierForRound(nt.reduce((a,b)=>a+b,0)/nt.length,feedback.errors.current,timeBudget) });
      } else {
        setRound(round + 1);
        setInput([]);
        setSeq(sequences[round+1]);
        setPhase('show');
        resetTimer();
      }
    }
  };

  return (
    <Shell title="تذكّر الترتيب" outfit={outfit} round={round} total={total} hearts={hearts} timeLeft={timeLeft} timeBudget={timeBudget} targetStar={Math.min(MAX_STARS_PER_GAME, startStars + 1)} mood={phase === 'show' ? 'happy' : flashWrong ? 'encourage' : 'think'} message={phase === 'show' ? 'شاهد الترتيب...' : 'أعد الترتيب بسرعة!'} onBack={onBack}>
      <View style={[s.seqTrack, flashWrong ? { borderColor: '#C0392B' } : {}]}>
        {seq.map((_, i) => (
          <View key={i} style={[s.seqSlot, i < input.length ? { backgroundColor: '#DFF4E5', borderColor: green } : {}]}>
            <Text style={s.seqSlotText}>{i < input.length ? input[i] : '؟'}</Text>
          </View>
        ))}
      </View>
      <View style={s.memoryGrid}>
        {[...seq,...SEQ_EMOJIS.filter(e=>!seq.includes(e)).slice(0,cfg.opts-seq.length)].sort((a,b)=>SEQ_EMOJIS.indexOf(a)-SEQ_EMOJIS.indexOf(b)).map(e => (
          <Pressable key={e} accessibilityRole="button" onPress={() => handleTap(e)} style={[s.memoryCard, hi === e ? { backgroundColor: '#FFDA73', borderColor: '#D99A23' } : {}]}>
            <Text style={s.memoryFace}>{e}</Text>
          </Pressable>
        ))}
      </View>
    </Shell>
  );
}

// ---------- What's missing (10 exercises per star, 5 hearts, per-level answer timer) ----------
function makeMissingRound(count: number,opts:number) {
  const shown = pick(MISSING_POOL, count);
  const missing = shown[randomInt(0, shown.length - 1)];
  return { shown, missing, options: shuffle([missing, ...pick(MISSING_POOL.filter(e => !shown.includes(e)), opts-1)]) };
}
function WhatsMissingTenGame({ level, stars, onFinish, onBack, onReplay, onNextGame, nextGameLabel }: RunnerProps) {
  const feedback=useFeedback();
  const cfg = levelConfig(level);
  const outfit = getTutaOutfitForGame('whats-missing');
  const timeBudget = getExerciseTimeSec(level);
  const total = exercisesForLevel(level);
  const [startStars] = useState(stars);
  const [round, setRound] = useState(0);
  const [hearts, setHearts] = useGameHearts();
  const [phase, setPhase] = useState<'show' | 'ask' | 'done'>('show');
  const [boards]=useState(()=>uniqueRounds(()=>makeMissingRound(cfg.missCount,cfg.opts),d=>d.missing));
  const [data, setData] = useState(()=>boards[0]);
  const [picked, setPicked] = useState<string | null>(null);
  const [times, setTimes] = useState<number[]>([]);
  const advRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (phase !== 'show') return;
    const t = setTimeout(() => setPhase('ask'), cfg.showMs);
    return () => clearTimeout(t);
  }, [phase, round, cfg.showMs]);
  useEffect(() => () => { if (advRef.current) clearTimeout(advRef.current); }, []);

  const handleTimeout = useCallback(() => {
    feedback.answer(false); setHearts(h => loseHeart(h));
  }, []);
  const { timeLeft, resetTimer, readElapsedSec } = useExerciseTimer(phase === 'ask' && !picked && hearts > 0, round, handleTimeout, timeBudget);

  if (hearts <= 0) return <OutOfHeartsPanel outfit={outfit} timeBudget={timeBudget} onReplay={onReplay} onBack={onBack} />;
  if (phase === 'done') {
    const avgSec = times.length ? times.reduce((a, b) => a + b, 0) / times.length : timeBudget;
    const totalStars = nextStarCountAfterRound(startStars, hearts);
    return <ResultPanel exerciseCount={total} timeBudget={timeBudget} outfit={outfit} heartsLeft={hearts} totalStars={totalStars} startStars={startStars} speedTier={gameStarsForSpeed(avgSec, hearts, timeBudget)} avgSec={avgSec} praise="ملاحظة دقيقة ورائعة!" onReplay={onReplay} onBack={onBack} onNextGame={onNextGame} nextGameLabel={nextGameLabel} />;
  }

  const handlePick = (e: string) => {
    if (picked) return;
    setPicked(e);
    if (e === data.missing) {
      feedback.answer(true);
      const nt = [...times, readElapsedSec()]; setTimes(nt);
      advRef.current = setTimeout(() => {
        if (round + 1 >= total) {
          const totalStars = nextStarCountAfterRound(startStars, hearts);
          setPhase('done'); onFinish(total, total, { earnedStars: totalStars, medalTier: medalTierForRound(nt.reduce((a,b)=>a+b,0)/nt.length,feedback.errors.current,timeBudget) });
        } else {
          setRound(round + 1); setData(boards[round+1]); setPicked(null); setPhase('show'); resetTimer();
        }
      }, 600);
    } else {
      feedback.answer(false); setHearts(h => loseHeart(h));
      advRef.current = setTimeout(() => setPicked(null), 500);
    }
  };

  return (
    <Shell title="ما الذي اختفى؟" outfit={outfit} round={round} total={total} hearts={hearts} timeLeft={timeLeft} timeBudget={timeBudget} targetStar={Math.min(MAX_STARS_PER_GAME, startStars + 1)} mood="think" message={phase === 'show' ? 'احفظ الأشياء سريعًا...' : 'ما الشيء الذي اختفى؟'} onBack={onBack}>
      {phase === 'show'
        ? <View style={s.missingShow}>{data.shown.map((e, i) => <Text key={i} style={s.bigEmoji}>{e}</Text>)}</View>
        : <View style={s.optionsRow}>{data.options.map(e => (
            <Pressable key={e} accessibilityRole="button" onPress={() => handlePick(e)} style={[s.optionCard, picked === e ? { borderColor: e === data.missing ? green : '#C0392B', backgroundColor: e === data.missing ? '#E1F6E8' : '#FDECEA' } : {}]}>
              <Text style={s.bigEmoji}>{e}</Text>
            </Pressable>
          ))}</View>}
    </Shell>
  );
}

// ---------- Speed match (10 exercises per star, 5 hearts, per-level timer) ----------
function makeSpeedRound(gridN: number) {
  const target = SEQ_EMOJIS[randomInt(0, SEQ_EMOJIS.length - 1)];
  return { target, cells: shuffle([target, ...pick(SEQ_EMOJIS.filter(e => e !== target), gridN - 1)]) };
}
function SpeedMatchTenGame({ level, stars, onFinish, onBack, onReplay, onNextGame, nextGameLabel }: RunnerProps) {
  const feedback=useFeedback();
  const cfg = levelConfig(level);
  const outfit = getTutaOutfitForGame('speed-match');
  const timeBudget = getExerciseTimeSec(level);
  const total = exercisesForLevel(level);
  const [startStars] = useState(stars);
  const [round, setRound] = useState(0);
  const [boards]=useState(()=>uniqueRounds(()=>makeSpeedRound(cfg.gridN),d=>d.target));
  const [data, setData] = useState(()=>boards[0]);
  const [hearts, setHearts] = useGameHearts();
  const [picked, setPicked] = useState<string | null>(null);
  const [times, setTimes] = useState<number[]>([]);
  const [done, setDone] = useState(false);
  const advRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (advRef.current) clearTimeout(advRef.current); }, []);

  const handleTimeout = useCallback(() => { feedback.answer(false); setHearts(h => loseHeart(h)); }, []);
  const { timeLeft, resetTimer, readElapsedSec } = useExerciseTimer(!done && !picked && hearts > 0, round, handleTimeout, timeBudget);

  if (hearts <= 0) return <OutOfHeartsPanel outfit={outfit} timeBudget={timeBudget} onReplay={onReplay} onBack={onBack} />;
  if (done) {
    const avgSec = times.length ? times.reduce((a, b) => a + b, 0) / times.length : timeBudget;
    const totalStars = nextStarCountAfterRound(startStars, hearts);
    return <ResultPanel exerciseCount={total} timeBudget={timeBudget} outfit={outfit} heartsLeft={hearts} totalStars={totalStars} startStars={startStars} speedTier={gameStarsForSpeed(avgSec, hearts, timeBudget)} avgSec={avgSec} praise="سرعة برق ما شاء الله!" onReplay={onReplay} onBack={onBack} onNextGame={onNextGame} nextGameLabel={nextGameLabel} />;
  }

  const handlePick = (e: string) => {
    if (picked) return;
    if (e === data.target) {
      setPicked(e); feedback.answer(true);
      const nt = [...times, readElapsedSec()]; setTimes(nt);
      advRef.current = setTimeout(() => {
        if (round + 1 >= total) {
          const totalStars = nextStarCountAfterRound(startStars, hearts);
          setDone(true); onFinish(total, total, { earnedStars: totalStars, medalTier: medalTierForRound(nt.reduce((a,b)=>a+b,0)/nt.length,feedback.errors.current,timeBudget) });
        } else {
          setRound(round + 1); setData(boards[round+1]); setPicked(null); resetTimer();
        }
      }, 450);
    } else {
      feedback.answer(false); setHearts(h => loseHeart(h));
      setData(d => ({ ...d, cells: d.cells.filter(x => x !== e) }));
    }
  };

  return (
    <Shell title="طابِق بسرعة" outfit={outfit} round={round} total={total} hearts={hearts} timeLeft={timeLeft} timeBudget={timeBudget} targetStar={Math.min(MAX_STARS_PER_GAME, startStars + 1)} mood={timeLeft <= 2 ? 'encourage' : 'think'} message={`اعثر على ${data.target} بسرعة!`} onBack={onBack}>
      <Text style={s.displayEmoji}>{data.target}</Text>
      <View style={s.memoryGrid}>
        {data.cells.map((e, i) => (
          <Pressable key={i} accessibilityRole="button" onPress={() => handlePick(e)} style={[s.memoryCard, picked === e && e === data.target ? { backgroundColor: '#2E9E63', borderColor: green } : {}]}>
            <Text style={s.memoryFace}>{e}</Text>
          </Pressable>
        ))}
      </View>
    </Shell>
  );
}

// ---------- Fast count (10 exercises per star, 5 hearts, per-level timer) ----------
function makeFastCountRound(maxN: number,opts:number) {
  const count = randomInt(1, maxN);
  const obj = COUNT_OBJECTS[randomInt(0, COUNT_OBJECTS.length - 1)];
  const ws = new Set<number>();
  pick(Array.from({length:Math.max(10,maxN+3)},(_,i)=>i+1).filter(n=>n!==count),opts-1).forEach(n=>ws.add(n));
  return { count, emoji: obj.emoji, options: shuffle([count, ...ws]) };
}
function FastCountTenGame({ level, stars, onFinish, onBack, onReplay, onNextGame, nextGameLabel }: RunnerProps) {
  const feedback=useFeedback();
  const cfg = levelConfig(level);
  const outfit = getTutaOutfitForGame('fast-count');
  const timeBudget = getExerciseTimeSec(level);
  const total = exercisesForLevel(level);
  const [startStars] = useState(stars);
  const [round, setRound] = useState(0);
  const [hearts, setHearts] = useGameHearts();
  const [phase, setPhase] = useState<'show' | 'ask' | 'done'>('show');
  const [boards]=useState(()=>uniqueRounds(()=>makeFastCountRound(cfg.countMax,cfg.opts),d=>String(d.count)));
  const [data, setData] = useState(()=>boards[0]);
  const [picked, setPicked] = useState<number | null>(null);
  const [times, setTimes] = useState<number[]>([]);
  const advRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (phase !== 'show') return;
    const t = setTimeout(() => setPhase('ask'), Math.min(2000, cfg.showMs));
    return () => clearTimeout(t);
  }, [phase, round, cfg.showMs]);
  useEffect(() => () => { if (advRef.current) clearTimeout(advRef.current); }, []);

  const handleTimeout = useCallback(() => { feedback.answer(false); setHearts(h => loseHeart(h)); }, []);
  const { timeLeft, resetTimer, readElapsedSec } = useExerciseTimer(phase === 'ask' && picked === null && hearts > 0, round, handleTimeout, timeBudget);

  if (hearts <= 0) return <OutOfHeartsPanel outfit={outfit} timeBudget={timeBudget} onReplay={onReplay} onBack={onBack} />;
  if (phase === 'done') {
    const avgSec = times.length ? times.reduce((a, b) => a + b, 0) / times.length : timeBudget;
    const totalStars = nextStarCountAfterRound(startStars, hearts);
    return <ResultPanel exerciseCount={total} timeBudget={timeBudget} outfit={outfit} heartsLeft={hearts} totalStars={totalStars} startStars={startStars} speedTier={gameStarsForSpeed(avgSec, hearts, timeBudget)} avgSec={avgSec} praise="عدّ سريع ودقيق!" onReplay={onReplay} onBack={onBack} onNextGame={onNextGame} nextGameLabel={nextGameLabel} />;
  }

  const handlePick = (n: number) => {
    if (picked !== null) return;
    setPicked(n);
    if (n === data.count) {
      feedback.answer(true);
      const nt = [...times, readElapsedSec()]; setTimes(nt);
      advRef.current = setTimeout(() => {
        if (round + 1 >= total) {
          const totalStars = nextStarCountAfterRound(startStars, hearts);
          setPhase('done'); onFinish(total, total, { earnedStars: totalStars, medalTier: medalTierForRound(nt.reduce((a,b)=>a+b,0)/nt.length,feedback.errors.current,timeBudget) });
        } else {
          setRound(round + 1); setData(boards[round+1]); setPicked(null); setPhase('show'); resetTimer();
        }
      }, 600);
    } else {
      feedback.answer(false); setHearts(h => loseHeart(h));
      advRef.current = setTimeout(() => setPicked(null), 500);
    }
  };

  return (
    <Shell title="عِدّ بسرعة" outfit={outfit} round={round} total={total} hearts={hearts} timeLeft={timeLeft} timeBudget={timeBudget} targetStar={Math.min(MAX_STARS_PER_GAME, startStars + 1)} mood="think" message={phase === 'show' ? 'انظر بسرعة وعدّ...' : 'كم شيئًا رأيت؟'} onBack={onBack}>
      {phase === 'show'
        ? <View style={s.missingShow}>{Array.from({ length: data.count }).map((_, i) => <Text key={i} style={s.bigEmoji}>{data.emoji}</Text>)}</View>
        : <View style={s.optionsRow}>{data.options.map(n => (
            <Pressable key={n} accessibilityRole="button" onPress={() => handlePick(n)} style={[s.optionCard, picked === n ? { borderColor: n === data.count ? green : '#C0392B', backgroundColor: n === data.count ? '#E1F6E8' : '#FDECEA' } : {}]}>
              <Text style={s.numBig}>{String(n) ?? n}</Text>
            </Pressable>
          ))}</View>}
    </Shell>
  );
}

/** Checkpoint Exam mixing 10 exercises from all games in the current level. */
function LevelExamInner({
  level, onPass, onBack, onReplay, onNextLevel,
}: {
  level: Level;
  onPass: (score: number, total: number) => void;
  onNextLevel?:()=>void;
  onBack: () => void;
  onReplay: () => void;
}) {
  const { isEnglish } = useLanguage();
  const feedback=useFeedback();
  const timeBudget = getExerciseTimeSec(level);
  const [questions] = useState<QuizQuestion[]>(() => generateLevelExam(level).map(q => isEnglish ? englishQuestion(q,level) : q));
  const [round, setRound] = useState(0);
  const hearts=MAX_HEARTS;
  const lock=useRef(false);
  const [score, setScore] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [msg, setMsg] = useState(isEnglish?'Answer 7 of 10 correctly to skip this level.':'أجب عن 7 من 10 إجابات صحيحة لتجاوز المستوى.');
  const advRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (advRef.current) clearTimeout(advRef.current); }, []);

  const advance = useCallback((nextScore: number) => {
    if (round + 1 >= EXAM_QUESTIONS_COUNT) {
      setDone(true);
      if (nextScore >= EXAM_PASS_SCORE) {
        sfx('win');
        onPass(nextScore, EXAM_QUESTIONS_COUNT);
      } else {
        feedback.answer(false);
      }
    } else {
      setRound(r => r + 1);
      setPicked(null);lock.current=false;
    }
  }, [round, onPass]);

  const handleTimeout = () => {
    if(lock.current||done)return;lock.current=true;setPicked('__timeout__');
    feedback.answer(false);setMsg(isEnglish?'Time is up! Keep going.':'انتهى الوقت! تابع الاختبار.');
    advRef.current=setTimeout(()=>advance(score),600);
  };
  const { timeLeft, resetTimer } = useExerciseTimer(!done && !picked, round, handleTimeout, timeBudget);
  useEffect(()=>{resetTimer();},[round,resetTimer]);
  useEffect(()=>{const q=questions[round];if(!done&&q?.animalSoundKey)sfx(q.animalSoundKey as SfxName);},[round,done,questions]);
  if (done) {
    const passed = score >= EXAM_PASS_SCORE;
    return (
      <View style={s.panel}>
        <InteractiveTuta animate
          mood={passed ? 'celebrate' : score===0?'determined':'encourage'}
          outfit="champion"
          message={passed ? uiText(isEnglish,`Congratulations! You passed level ${level} with ${score}/${EXAM_QUESTIONS_COUNT}! 👑`,`مبارك! اجتزت المستوى ${level} بنتيجة ${score}/${EXAM_QUESTIONS_COUNT}! 👑`) : uiText(isEnglish,`Your score is ${score}/${EXAM_QUESTIONS_COUNT}. You need at least ${EXAM_PASS_SCORE}. Try again!`,`نتيجتك ${score}/${EXAM_QUESTIONS_COUNT}. تحتاج إلى ${EXAM_PASS_SCORE} على الأقل. حاول مجددًا!`)}
          size={94}
          autoSpeak
        />
        <StarsRow count={passed ? (score >= 9 ? 3 : score >= 7 ? 2 : 1) : 0} total={3} />
        <Text style={s.bigTitle}>{passed ? uiText(isEnglish, "You passed! 🎉") : uiText(isEnglish, "Try again")}</Text>
        <Text style={s.centerText}>{uiText(isEnglish,`Score: ${score} of ${EXAM_QUESTIONS_COUNT}`,`النتيجة: ${score} من ${EXAM_QUESTIONS_COUNT}`)}</Text>
        <Pressable
          accessibilityRole="button"
          onPress={() => {
            touch(passed);
            if (passed) (onNextLevel??onBack)();
            else onReplay();
          }}
          style={[s.action, { backgroundColor: passed ? green : '#E11D48' }]}
        >
          <Text style={s.actionText}>{passed ? uiText(isEnglish, "Go to the next level!") : uiText(isEnglish, "Retry the test")}</Text>
        </Pressable>
        <Pressable accessibilityRole="button" onPress={() => { touch(); onBack(); }} style={[s.action, { backgroundColor: '#E8F1EB' }]}>
          <Text style={[s.actionText, { color: green }]}>{isEnglish ? "Back to the path" : "العودة إلى المسار"}</Text>
        </Pressable>
      </View>
    );
  }

  const q = questions[round];
  const outfit = getTutaOutfitForGame(q.sourceGameId ?? 'exam');
  const handlePick = (opt: QuizQuestion['options'][number]) => {
    if (lock.current||picked) return;lock.current=true;
    setPicked(opt.id);
    let ns = score;
    if (opt.correct) {
      ns = score + 1; setScore(ns); feedback.answer(true); setMsg(randomSpeedPraise());
    } else {
      feedback.answer(false); setMsg(isEnglish?'Not quite right — keep going!':'إجابة غير صحيحة — واصل!');
    }
    if (advRef.current) clearTimeout(advRef.current);
    advRef.current = setTimeout(() => { advance(ns); resetTimer(); }, 600);
  };

  return (
    <Shell title={uiText(isEnglish, "Level test 👑")} outfit={outfit} round={round} total={EXAM_QUESTIONS_COUNT} hearts={hearts} timeLeft={timeLeft} timeBudget={timeBudget} mood={picked ? (q.options.find(o=>o.id===picked)?.correct?'happy':'sad') : 'think'} message={msg || q.prompt} onBack={onBack}>
      {q.animalSoundKey&&<Pressable accessibilityRole="button" onPress={()=>sfx(q.animalSoundKey as SfxName)} style={s.action}><Text style={s.actionText}>{isEnglish?"🔊 Replay sound":"🔊 أعد تشغيل الصوت"}</Text></Pressable>}<Text style={s.examSource}>{"" + uiText(isEnglish, "Question") + " "}{round + 1}: {q.prompt}</Text>
      {q.displayEmoji ? <Text style={s.displayEmoji}>{q.displayEmoji}</Text> : null}
      {q.displayText ? <Text style={s.displayText}>{q.displayText}</Text> : null}
      <View style={s.optionsGrid}>
        {q.options.map(opt => {
          const isOk = picked && opt.correct;
          const isBad = picked === opt.id && !opt.correct;
          return (
            <Pressable key={opt.id} accessibilityRole="button" disabled={!!picked} onPress={() => handlePick(opt)}
              style={[s.quizOption, isOk ? { backgroundColor: '#2E9E63', borderColor: green } : isBad ? { backgroundColor: '#F3B1A8', borderColor: '#C0392B' } : {}]}>
              {q.answerMode !== 'text' && opt.colorHex ? <View style={[s.swatch, { backgroundColor: opt.colorHex }]} /> : null}
              {q.answerMode !== 'text' && opt.icon ? <Icon name={opt.icon as never} size={38} color="#2868C7" /> : null}
              {q.answerMode !== 'text' && opt.shadow && opt.emoji ? <ShadowEmoji emoji={opt.emoji} size={40} /> : null}
              {q.answerMode !== 'text' && opt.emoji && !opt.colorHex && !opt.icon && !opt.shadow ? <Text style={s.optEmoji}>{opt.emoji}</Text> : null}
              {(q.answerMode === 'text' || !opt.shadow) ? <Text style={[s.quizOptText, isOk ? { color: '#FFF' } : {}]}>{isEnglish ? englishText(opt.label) : opt.label}</Text> : null}
            </Pressable>
          );
        })}
      </View>
    </Shell>
  );
}

function DinoChoice(props:RunnerProps){
  const { isEnglish } = useLanguage();
  const [mode,setMode]=useState<"choose"|"puzzle"|"science">("choose");
  if(mode==="puzzle")return <DinoGameEmbed {...props}/>;
  if(mode==="science")return <QuizTenGame {...props}/>;
  return <View style={s.panel}><InteractiveTuta outfit={getTutaOutfitForGame("dino-puzzle")} activityProp="🦴" message={isEnglish ? "Let’s discover dinosaurs! Choose the puzzle or science questions." : "لنكتشف الديناصورات! اختر التركيب أو تمارين عن عالمها."} size={95}/><Pressable style={s.action} onPress={()=>setMode("puzzle")}><Text style={s.actionText}>{uiText(isEnglish, "🦕 Dinosaur Puzzle")}</Text></Pressable><Pressable style={s.action} onPress={()=>setMode("science")}><Text style={s.actionText}>{isEnglish?`🔍 Discover Dinosaurs (${exercisesForLevel(props.level)} exercises)`:`🔍 اكتشف الديناصورات (${exercisesForLevel(props.level)} تمريناً)`}</Text></Pressable><Pressable onPress={props.onBack}><Text style={s.centerText}>{isEnglish ? "Back to the path" : "العودة إلى المسار"}</Text></Pressable></View>;
}
function GameRunnerInner(props: RunnerProps) {
  const { gameId } = props;
  if (gameId === 'dots') return <DotsTenGame {...props} />;
  if (gameId === 'dino-puzzle') return <DinoChoice {...props} />;
  if (gameId === 'memory') return <MemoryTenGame {...props} />;
  if (gameId === 'memory-sequence') return <MemorySeqTenGame {...props} />;
  if (gameId === 'whats-missing') return <WhatsMissingTenGame {...props} />;
  if (gameId === 'speed-match') return <SpeedMatchTenGame {...props} />;
  if (gameId === 'fast-count') return <FastCountTenGame {...props} />;
  return <QuizTenGame {...props} />;
}

function UnifiedGameRunner(props:RunnerProps){
 const {isEnglish:en}=useLanguage();
 const modes=modesFor(props.gameId);
 const embeddedOnly=EMBEDDED_ONLY_SET.has(props.gameId);
 const [mode,setMode]=useState<EmbeddedMode|'original'|'choose'>(()=>embeddedOnly?modes[0]:modes.length?'choose':'original');
 const original=()=> <FeedbackScope><GameRunnerInner {...props} onBack={()=>modes.length?setMode('choose'):props.onBack()}/></FeedbackScope>;
 if(mode==='original')return original();
 if(mode!=='choose')return <EmbeddedTutaChallenge mode={mode} gameId={props.gameId} level={props.level} stars={props.stars} onFinish={props.onFinish} onBack={()=>embeddedOnly?props.onBack():setMode('choose')} onNextGame={props.onNextGame} nextGameLabel={props.nextGameLabel}/>;
 const title=en?ENGLISH_GAME_TITLES[props.gameId]:GAMES_META[props.gameId].title;
 return <View style={s.panel}>
  <InteractiveTuta animate outfit={getTutaOutfitForGame(props.gameId)} activityProp={OUTFIT_STYLES[props.gameId].accessory} message={en?'Choose how to play. All modes share the same stars!':'اختر طريقة اللعب، فجميع التمارين تجمع النجوم نفسها!'} size={88} autoSpeak/>
  <Text style={s.bigTitle}>{title}</Text>
  <Text style={s.centerText}>{en?`Level ${props.level} · ${exercisesForLevel(props.level)} exercises per star`:`المستوى ${props.level} · ${exercisesForLevel(props.level)} تمريناً لكل نجمة`}</Text>
  <StarsRow count={props.stars}/>
  <Pressable accessibilityRole="button" style={s.action} onPress={()=>setMode('original')}><Text style={s.actionText}>{en?'Original Tuta exercises':'تمارين توتة الأصلية'}</Text></Pressable>
  {modes.map(m=><Pressable key={m} accessibilityRole="button" style={[s.action,{backgroundColor:'#176B56'}]} onPress={()=>setMode(m)}><Text style={s.actionText}>{MODE_LABELS[m][en?1:0]}</Text></Pressable>)}
  <Pressable onPress={props.onBack}><Text style={s.centerText}>{en?'Back to the path':'العودة إلى المسار'}</Text></Pressable>
 </View>;
}
export function GameRunner(props:RunnerProps){return <FeedbackScope><UnifiedGameRunner {...props}/></FeedbackScope>;}
export function LevelExamRunner(props:Parameters<typeof LevelExamInner>[0]){return <FeedbackScope><LevelExamInner {...props}/></FeedbackScope>;}
export { COLOR_ROUNDS, SHAPE_ROUNDS, PALETTE, SHAPES };

const s = StyleSheet.create({
  shell: { borderRadius: 28, borderWidth: 1, padding: 12, gap: 11, position: 'relative', overflow: 'hidden' },
  duoTop: { flexDirection: 'row-reverse', alignItems: 'center', gap: 10 },
  closeBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#F1F5F9', alignItems: 'center', justifyContent: 'center' },
  duoTrack: { flex: 1, height: 14, backgroundColor: '#E5E7EB', borderRadius: 7, overflow: 'hidden', flexDirection: 'row-reverse' },
  duoFill: { height: '100%', backgroundColor: '#22C55E', borderRadius: 7 },
  subHeader: { flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  brandText: { fontSize: 16, fontWeight: '900', color: ink, textAlign: 'right' },
  starBadgeMini: { flexDirection: 'row-reverse', alignItems: 'center', gap: 2, backgroundColor: '#FEF3C7', borderRadius: 999, paddingHorizontal: 7, paddingVertical: 2 },
  starBadgeMiniText: { fontSize: 12, fontWeight: '900', color: '#92400E' },
  heartsWrap: { flexDirection: 'row-reverse', alignItems: 'center', gap: 2 },
  heartsText: { fontSize: 13, fontWeight: '900', color: '#BE123C', marginLeft: 4 },
  timerPill: { flexDirection: 'row-reverse', alignItems: 'center', gap: 5, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5 },
  timerPillText: { color: '#FFF', fontWeight: '900', fontSize: 13 },
  timerMiniTrack: { width: 34, height: 5, backgroundColor: 'rgba(255,255,255,0.35)', borderRadius: 3, overflow: 'hidden' },
  timerMiniFill: { height: '100%', backgroundColor: '#FFF', borderRadius: 3 },
  panel: { backgroundColor: '#FFF', borderRadius: 26, borderWidth: 1, borderColor: '#E7E6DB', padding: 16, alignItems: 'center', gap: 14 },
  bigTitle: { fontSize: 24, fontWeight: '900', color: ink, textAlign: 'center' },
  centerText: { textAlign: 'center', fontSize: 15, lineHeight: 23, color: '#36584F', fontWeight: '700' },
  examSource: { fontSize: 16, fontWeight: '900', color: '#5B21B6', textAlign: 'center' },
  statsRow: { flexDirection: 'row-reverse', gap: 8, flexWrap: 'wrap', justifyContent: 'center' },
  statChip: { flexDirection: 'row-reverse', alignItems: 'center', gap: 5, backgroundColor: '#F8FAFC', borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6 },
  statVal: { fontSize: 13, fontWeight: '800', color: ink },
  helperBar: { flexDirection: 'row-reverse', flexWrap: 'wrap', justifyContent: 'center', gap: 8, width: '100%' },
  helperBtn: { flexDirection: 'row-reverse', alignItems: 'center', gap: 6, backgroundColor: '#F8FAFC', borderRadius: 999, borderWidth: 1, borderColor: '#E2E8F0', paddingHorizontal: 12, paddingVertical: 8 },
  helperBtnDisabled: { opacity: 0.5 },
  helperText: { fontSize: 13, fontWeight: '900', color: ink },
  visualStage: { minHeight: 126, width: '100%', borderRadius: 24, backgroundColor: '#F8FBF6', borderWidth: 1, borderColor: '#E7E6DB', alignItems: 'center', justifyContent: 'center', padding: 14, gap: 6 },
  displayEmoji: { fontSize: 78, textAlign: 'center' },
  displayText: { fontSize: 30, fontWeight: '900', color: ink, textAlign: 'center' },
  optionsRow: { flexDirection: 'row-reverse', flexWrap:'wrap',gap: 8, width: '100%',justifyContent:'center' },
  optionsGrid: { flexDirection: 'row-reverse', flexWrap: 'wrap', gap: 8, width: '100%', justifyContent: 'center' },
  optionCard: { minWidth:'28%',flexGrow:1, alignItems: 'center', justifyContent: 'center', minHeight: 96, borderWidth: 2, borderRadius: 18, gap: 6, padding: 8, borderColor: '#DFE5DF', backgroundColor: '#FFF' },
  quizOption: { minWidth: '47%', flexGrow: 1, alignItems: 'center', justifyContent: 'center', minHeight: 76, borderWidth: 2, borderRadius: 18, gap: 8, padding: 14, borderColor: '#DFE5DF', backgroundColor: '#FFF' },
  quizOptText: { fontSize: 22, color: ink, fontWeight: '900', textAlign: 'center' },
  optEmoji: { fontSize: 58 },
  swatch: { width: 62, height: 62, borderRadius: 18, borderWidth: 1, borderColor: '#183C3820' },
  nativeShadowBox: { backgroundColor: '#CBD5E1', borderRadius: 12, paddingHorizontal: 8, paddingVertical: 4 },
  board: { borderRadius: 22, backgroundColor: '#F3FAF4', alignSelf: 'center' },
  dot: { position: 'absolute', width: 44, height: 44, marginLeft: -22, marginTop: -22, borderRadius: 22, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  action: { minHeight: 52, width: '100%', borderRadius: 18, alignItems: 'center', justifyContent: 'center', padding: 12, backgroundColor: green },
  actionText: { fontSize: 16, fontWeight: '900', textAlign: 'center', color: '#FFF' },
  memoryGrid: { flexDirection: 'row-reverse', flexWrap: 'wrap', gap: 9, justifyContent: 'center', width: '100%' },
  memoryCard: { width: 70, height: 70, borderRadius: 16, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  memoryFace: { fontSize: 34 },
  seqTrack: { flexDirection: 'row-reverse', gap: 7, borderWidth: 2, borderColor: '#E7E6DB', borderRadius: 18, padding: 9 },
  seqSlot: { width: 48, height: 48, borderRadius: 13, borderWidth: 2, borderStyle: 'dashed', borderColor: '#C0CEC4', alignItems: 'center', justifyContent: 'center' },
  seqSlotText: { fontSize: 24 },
  missingShow: { flexDirection: 'row-reverse', flexWrap: 'wrap', gap: 10, justifyContent: 'center', minHeight: 110, alignItems: 'center' },
  bigEmoji: { fontSize: 50 },
  numBig: { fontSize: 44, fontWeight: '900', color: ink },
});
export { ActivityIndicator as _ActivityIndicator };
