import {useCallback,useEffect,useMemo,useRef,useState} from 'react';
import {View,Text,Pressable,StyleSheet} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { MaterialCommunityIcons as Icon } from '@/components/app-icon';
import {useHeartBank} from '@/lib/heart-context';
import {feedbackPhrase} from '@/shared/game-feedback';
import {getSoundSettings} from '@/lib/game-sounds';
import {useLanguage} from '@/lib/language';
import {getExerciseTimeSec,exercisesForLevel,getTutaOutfitForGame,GAMES_META,medalTierForRound,MEDAL_COLORS,MEDAL_RANK,type GameId,type Level,type MedalTier} from '@/shared/play-games';
import {kidsGameHTML} from '@/assets/kids-games/game';
import {professionArtJSON} from '@/assets/kids-games/profession-art-data';
import {InteractiveTuta,type TutaMood} from './interactive-tuta';
import {MODE_LABELS,type EmbeddedMode} from '@/shared/unified-tuta';
import {ENGLISH_GAME_TITLES} from '@/lib/language';
import {KidsStage} from './kids-stage';
import {ChooseFamilyHero, FamilyHeroGuide, FamilyPortrait} from './family-heroes';
import {SocialCatalog,SocialChallenge} from './social-challenges';
import {EmotionChallenge} from './emotion-challenge';
import {ProfessionCatalog} from './profession-catalog';
import {SOCIAL_GAMES} from '@/shared/social-games';
import {FAMILY_HEROES,familyHeroFor,type FamilyHeroId,type FamilySelection} from '@/shared/family-heroes';
import {RAHIQ_GAME_SECTIONS,sectionGameOrder,type RahiqGameSection} from '@/shared/rahiq-game-sections';
import {getSectionVisualTheme,getGameVisualTheme} from '@/shared/rahiq-visual-identity';
const games=[
 ['memory','لعبة الذاكرة','Memory','🃏'],['count','لعبة العدّ','Counting','🔢'],['letters','لعبة الحروف','Letters','🔤'],['shapes','لعبة الأشكال','Shapes','🔷'],['colors','لعبة الألوان','Colors','🎨'],['patterns','لعبة الأنماط','Patterns','🔁'],['focus','لعبة التركيز','Focus train','🚂'],['bigsmall','أكبر وأصغر','Bigger and smaller','🐘'],['opposites','لعبة الأضداد','Opposites','↔️'],['addition','لعبة الجمع','Addition','➕'],['shadow','لعبة الظل','Shadows','👤'],['puzzle','الصور المقطّعة','Picture puzzles','🧩'],['differences','لعبة الفروق','Spot the difference','🔍'],['order','الترتيب الصحيح','Correct order','🧼'],['sounds','لعبة الأصوات','Sound sequence','👂'],['jobs','رحيق المهن','Rahiq Professions','🧑‍🏫'],['dino','ركّب الديناصورات','Assemble dinosaurs','🦕'],['animals','ركّب الحيوانات','Assemble animals','🐾'],['colorbynum','لوّن بالأرقام','Color by number','🖍️'],
] as const;
type Game=typeof games[number];
type RecordData={medals:MedalTier[];best:number;seconds:number};
type Records=Record<string,RecordData>;
const KEY='rahiq.kids.challenges.v1';
const keyFor=(game:Game,level:Level)=>game[0]+':'+level;
const complex=new Set(['memory','puzzle','focus','dino','animals','colorbynum','jobs','sounds','order','differences']);
export function KidsChallenges({section,level,active,onActive,onExam}:{section:RahiqGameSection;level:Level;active:string|null;onActive:(id:string|null)=>void;onExam?:()=>void}){
 const {isEnglish:en}=useLanguage();const bank=useHeartBank();
 const [records,setRecords]=useState<Records>({});const [ready,setReady]=useState(false);
 const [familySelection,setFamilySelection]=useState<FamilySelection>('team');
 useEffect(()=>{let alive=true;AsyncStorage.getItem(KEY).then(raw=>{if(alive&&raw){try{const parsed=JSON.parse(raw);if(parsed&&typeof parsed==='object')setRecords(parsed);}catch{}}}).catch(()=>{}).finally(()=>{if(alive)setReady(true);});return()=>{alive=false;};},[]);
 const t=(ar:string,eng:string)=>en?eng:ar;
 const config=RAHIQ_GAME_SECTIONS[section];
 const visual=getSectionVisualTheme(section);
 const items=config.ids.map(id=>games.find(g=>g[0]===id)!);
 const professionId=active?.startsWith('profession:')?active.slice('profession:'.length):undefined;
 const game=items.find(g=>g[0]===(professionId?'jobs':active));
 const save=useCallback((id:string,score:number,seconds:number,tier:MedalTier,target=10)=>setRecords(old=>{
   const k=id+':'+level,prev=old[k]||{medals:[],best:0,seconds:0};const medals=[...prev.medals];
   if(score===target){if(medals.length<5)medals.push(tier);else{const idx=medals.reduce((min,m,i)=>MEDAL_RANK[m]<MEDAL_RANK[medals[min]]?i:min,0);if(MEDAL_RANK[tier]>MEDAL_RANK[medals[idx]])medals[idx]=tier;}}
   const secondsBest=score>prev.best||score===prev.best&&(!prev.seconds||seconds<prev.seconds)?seconds:prev.seconds;
   const next={...old,[k]:{medals,best:Math.max(prev.best,score),seconds:secondsBest}};void AsyncStorage.setItem(KEY,JSON.stringify(next)).catch(()=>{});return next;
 }),[level]);
 const order=[...sectionGameOrder(section,SOCIAL_GAMES.map(g=>g.id)),'emotion:feelings'];
 const idx=order.indexOf(professionId?'jobs':active??"");const nextGame=idx>=0&&idx+1<order.length?()=>onActive(order[idx+1]):onExam;
 const social=config.social?SOCIAL_GAMES.find(g=>active==='social:'+g.id):undefined;
 if(config.social&&active==='emotion:feelings')return <EmotionChallenge key={'emotion:'+level+':'+en} level={level} selection={familySelection} onDone={(score,sec,tier,target)=>save('emotion:feelings',score,sec,tier,target)} onBack={()=>onActive(null)} onNextGame={nextGame}/>;
 if(social)return <SocialChallenge key={social.id+':'+level+':'+en} game={social} level={level} selection={familySelection} record={records['social:'+social.id+':'+level]} onDone={(score,sec,tier,target)=>save('social:'+social.id,score,sec,tier,target)} onBack={()=>onActive(null)} onNextGame={nextGame}/>;
 if(game)return <Challenge key={game[0]+':'+(professionId??'all')+':'+level+':'+en} game={game} level={level} familySelection={section==='family'?familySelection:undefined} professionId={professionId} done={(score,sec,tier)=>save(professionId?`jobs:${professionId}`:game[0],score,sec,tier)} back={()=>onActive(null)} next={nextGame}/>;
 const bonus=Object.entries(records).filter(([key])=>items.some(g=>key.startsWith(g[0]+':'))).reduce((sum,[,r])=>sum+(Array.isArray(r.medals)?r.medals.length:0),0);
 return <View style={[s.wrap,{backgroundColor:visual.surface,borderColor:visual.border}]}>
  <Text style={[s.label,{color:visual.text}]}>{t(config.ar,config.en)} · {t('المستوى','Level')} {level} · ⭐ {bonus}</Text>
  <Text style={[s.note,{color:visual.text}]}>{t('كل 10 إجابات صحيحة = نجمة، حتى 5 نجوم لكل لعبة في كل مستوى. قلوب مشتركة وسجل أفضل نتيجة. لا تتغير شروط الاختبار الأصلي.','10 correct actions = one star, up to 5 per game per level. Shared hearts and personal bests. Original exam requirements stay unchanged.')}</Text>
  {section==='family'&&<ChooseFamilyHero selection={familySelection} onSelect={setFamilySelection}/>}
  {section==='family'?<ProfessionCatalog level={level} records={records} ready={ready} onPick={onActive}/>:<View style={s.grid}>{items.map(g=>{const rec=records[keyFor(g,level)];return <Pressable accessibilityRole="button" disabled={!ready||bank.hearts===0} key={g[0]} onPress={()=>onActive(g[0])} style={[s.card,{backgroundColor:visual.stage,borderColor:visual.border},bank.hearts===0&&{opacity:.55}]}><Text style={s.emoji}>{g[3]}</Text><Text style={[s.name,{color:visual.text}]}>{en?g[2]:g[1]}</Text><View style={s.stars}>{Array.from({length:5},(_,i)=><Icon key={i} name="star" size={17} color={rec?.medals[i]?MEDAL_COLORS[rec.medals[i]]:'#D5D8CF'}/>)}</View><Text style={s.note}>{t('أفضل نتيجة','Best')} {rec?.best||0}/10{rec?.seconds?' · '+rec.seconds+(en?'s':' ث'):''}</Text></Pressable>})}</View>}
  {config.social&&<SocialCatalog level={level} records={records} selection={familySelection} ready={ready} onPick={onActive}/>}
 </View>;
}
export function EmbeddedTutaChallenge({mode,gameId,level,stars,onFinish,onBack,onNextGame,nextGameLabel}:{mode:EmbeddedMode;gameId:GameId;level:Level;stars:number;onFinish:(score:number,total:number,result:{earnedStars:number;medalTier:MedalTier;durationSec?:number})=>void;onBack:()=>void;onNextGame?:()=>void;nextGameLabel?:string}){
 const game=games.find(g=>g[0]===mode)!;
 const [earned,setEarned]=useState(stars);
 const target=exercisesForLevel(level);
 return <Challenge game={game} level={level} target={target} canonical={gameId} stars={earned}
   done={(score,seconds,tier)=>{const next=Math.min(5,earned+(score===target?1:0));setEarned(next);onFinish(score,target,{earnedStars:next,medalTier:tier,durationSec:seconds});}}
   back={onBack} next={onNextGame} nextLabel={nextGameLabel}/>;
}
function Challenge({game,level,done,back,target=10,canonical,stars,next,nextLabel,familySelection,professionId}:{game:Game;level:Level;done:(score:number,seconds:number,tier:MedalTier)=>void;back:()=>void;target?:number;canonical?:GameId;stars?:number;next?:()=>void;nextLabel?:string;familySelection?:FamilySelection;professionId?:string}){
 const {isEnglish:en}=useLanguage();const bank=useHeartBank();const gameVisual=getGameVisualTheme(game[0]);const [attempt,setAttempt]=useState(0);const [result,setResult]=useState<{score:number;wrong:number;elapsed:number;tier:MedalTier}|null>(null);
 const [jobHero,setJobHero]=useState<FamilyHeroId|null>(null);
 const [mood,setMood]=useState<TutaMood>('think');const [action,setAction]=useState(0);const [count,setCount]=useState(0);
 const moodTimer=useRef<ReturnType<typeof setTimeout>|null>(null);useEffect(()=>()=>{if(moodTimer.current)clearTimeout(moodTimer.current);},[]);
 const signal=useCallback((m:TutaMood)=>{setMood(m);setAction(x=>x+1);if(moodTimer.current)clearTimeout(moodTimer.current);moodTimer.current=setTimeout(()=>setMood('think'),1100);},[]);
 const initial=useMemo(()=>({id:game[0],level,target,professionId:professionId??null,unified:!!canonical,language:en?'en':'ar',hearts:bank.hearts,protected:!!bank.protection,sfxEnabled:getSoundSettings().sfxEnabled,voiceEnabled:getSoundSettings().voiceEnabled,runId:Date.now().toString(36)+'-'+Math.random().toString(36).slice(2),budget:getExerciseTimeSec(level)}),[attempt,game,level,en,target,professionId]);
 const lastWrong=useRef(0),lastCorrect=useRef(0),finished=useRef(false);const doneRef=useRef(done);doneRef.current=done;
 const html=useMemo(()=>{
  const identityCss=`<style id="rahiq-game-identity">
  :root{--rahiq-bg:${gameVisual.background};--rahiq-surface:${gameVisual.surface};--rahiq-stage:${gameVisual.stage};--rahiq-accent:${gameVisual.accent};--rahiq-accent-soft:${gameVisual.accentSoft};--rahiq-border:${gameVisual.border};--rahiq-text:${gameVisual.text};}
  html,body{min-height:100%;background:var(--rahiq-bg)!important;color:var(--rahiq-text)!important;}
  body{background:radial-gradient(circle at 12% 10%,var(--rahiq-accent-soft),transparent 34%),linear-gradient(145deg,var(--rahiq-bg),var(--rahiq-surface))!important;}
  .topbar{background:var(--rahiq-surface)!important;border-bottom:4px solid var(--rahiq-border)!important;color:var(--rahiq-text)!important;}
  .topbar h1,.section-title{color:var(--rahiq-text)!important;}
  main{background:transparent!important;}
  .game-card,.prof-card,.letter-word,.shape-box,.color-box,.pattern-row,.count-items,.sizes-row,.addition-row,.job-stage,.diff-panel,.order-step,.puzzle-preview{background:var(--rahiq-stage)!important;border:1px solid var(--rahiq-border)!important;color:var(--rahiq-text)!important;}
  .game-card{border-bottom:7px solid var(--rahiq-accent)!important;}
  .game-card .icon{background:var(--rahiq-accent-soft)!important;}
  .prof-card{border-bottom:6px solid var(--rahiq-accent)!important;}
  .back-btn,.speak-btn{background:var(--rahiq-accent)!important;color:#fff!important;box-shadow:0 4px 0 var(--rahiq-border)!important;}
  .stars{border-color:var(--rahiq-accent)!important;color:var(--rahiq-text)!important;}
  .opt{border:2px solid var(--rahiq-border)!important;background:var(--rahiq-surface)!important;color:var(--rahiq-text)!important;}
  .opt.good{background:#d8f5dc!important;}.opt.bad{background:#ffc9c9!important;}
  .family-section{border-top-color:var(--rahiq-border)!important;}
  </style>`;
  return kidsGameHTML.replace('</head>',identityCss+'</head>').replace('__RAHIQ_CONFIG__',JSON.stringify(initial)).replace('__RAHIQ_JOB_ART__',()=>game[0]==='jobs'?professionArtJSON:'{"roles":[],"images":{}}');
 },[initial,gameVisual]);
 const onMessage=useCallback((raw:unknown)=>{if(typeof raw!=='string'||raw.length>1000||finished.current)return;try{
  const m=JSON.parse(raw);if(m.runId!==initial.runId||m.game!==initial.id||!Number.isInteger(m.wrong)||!Number.isInteger(m.score)||m.score<0||m.score>target||m.wrong<0||m.wrong>1000)return;
  if(m.type==='character'&&initial.id==='jobs'&&m.score===lastCorrect.current&&m.wrong===lastWrong.current&&FAMILY_HEROES.some(h=>h.id===m.hero)){setJobHero(m.hero as FamilyHeroId);return;}
  if(m.type==='correct'&&m.wrong===lastWrong.current&&m.score===lastCorrect.current+1){lastCorrect.current=m.score;setCount(m.score);signal('happy');}
  if(m.type==='wrong'&&m.score===lastCorrect.current&&m.wrong===lastWrong.current+1){lastWrong.current=m.wrong;bank.setHearts(n=>Math.max(0,n-1));signal(m.wrong>=3?'determined':'sad');}
  if(m.type==='finish'&&m.wrong===lastWrong.current&&m.score===lastCorrect.current&&Number.isFinite(m.elapsed)&&m.elapsed>=0){finished.current=true;const tier=medalTierForRound(m.elapsed/target,m.wrong,initial.budget);setResult({score:m.score,wrong:m.wrong,elapsed:m.elapsed,tier});doneRef.current(m.score,m.elapsed,tier);}
 }catch{}},[initial,bank.setHearts,target,signal]);
 const t=(ar:string,eng:string)=>en?eng:ar;const title=canonical?(en?ENGLISH_GAME_TITLES[canonical]:GAMES_META[canonical].title):(en?game[2]:game[1]);
 const modeLabel=canonical?MODE_LABELS[game[0] as EmbeddedMode]?.[en?1:0]:null;
 const message=result?(result.score===target?t('أحسنت يا بطل! أكملت التحدي!','Well done! You completed the challenge!'):t('يمكننا المحاولة مرة أخرى.','We can try again.')):mood==='happy'?feedbackPhrase(true,action,en):mood==='sad'||mood==='determined'?feedbackPhrase(false,action,en):t('هيا نكمل التحدي معاً!','Let’s complete the challenge together!');
 return <View style={[s.wrap,{backgroundColor:gameVisual.background,borderColor:gameVisual.border}]}><Pressable accessibilityRole="button" style={[s.back,{backgroundColor:gameVisual.accent}]} onPress={back}><Text style={s.backtext}>{t('رجوع إلى الألعاب','Back to games')}</Text></Pressable><Text style={[s.label,{color:gameVisual.text}]}>{game[3]} {title} · {t('المستوى','Level')} {level}</Text>{modeLabel&&<Text style={s.note}>{modeLabel} · {count}/{target} {t('تمرين','exercises')}</Text>}
 {familySelection!==undefined?<FamilyHeroGuide id={familySelection==='team'&&game[0]==='jobs'&&jobHero?jobHero:familyHeroFor(game[0],Math.min(target-1,Math.max(0,mood==='happy'?count-1:count)),familySelection)} mood={result?(result.score===target?'celebrate':'encourage'):mood} message={message} action={action} team={familySelection==='team'} celebrating={!!result&&result.score===target}/>:<InteractiveTuta animate outfit={canonical?getTutaOutfitForGame(canonical):'explorer'} mood={result?(result.score===target?'celebrate':'encourage'):mood} message={message} size={canonical?62:76} activityProp={game[3]} actionKey={action} autoSpeak={!!canonical&&game[0]!=="sounds"}/>}
 {typeof stars==='number'&&<View style={s.stars}>{Array.from({length:5},(_,i)=><Icon key={i} name="star" size={23} color={i<stars?'#F2BC30':'#D5D8CF'}/>)}</View>}
 {result?<View style={s.result}><Text style={{fontSize:56}}>{result.score===target?'🏆':'💪'}</Text><Text style={s.label}>{result.score===target?t('أحسنت! أكملت التحدي','Great work! Challenge complete'):t('حاول مرة أخرى','Try again')}</Text><Text style={s.note}>{result.score}/{target} · {t('الأخطاء','Mistakes')}: {result.wrong} · {result.elapsed}{t(' ث','s')}</Text>{result.score===target&&<Text style={[s.label,{color:MEDAL_COLORS[result.tier]}]}>{result.tier==='gold'?t('ذهبية','Gold'):result.tier==='silver'?t('فضية','Silver'):t('برونزية','Bronze')}</Text>}<Pressable disabled={!bank.hearts} style={[s.back,!bank.hearts&&{opacity:.5}]} onPress={()=>{lastWrong.current=0;lastCorrect.current=0;finished.current=false;setResult(null);setCount(0);setJobHero(null);setMood('think');setAttempt(x=>x+1)}}><Text style={s.backtext}>{t('العب مجدداً','Play again')}</Text></Pressable>{next&&result.score===target&&<Pressable style={s.back} onPress={next}><Text style={s.backtext}>{nextLabel??t('اللعبة التالية','Next game')}</Text></Pressable>}{!bank.hearts&&<Pressable onPress={bank.practice}><Text style={s.label}>{t('تدرّب لاستعادة قلب','Practice to restore a heart')}</Text></Pressable>}</View>:<KidsStage key={initial.runId} html={html} title={title} onMessage={onMessage}/>}
 </View>;
}
const s=StyleSheet.create({wrap:{padding:12,backgroundColor:'#FFFCF4',borderRadius:20,gap:12,borderWidth:1,borderColor:'#E4E5D1'},tabs:{flexDirection:'row',gap:8},tab:{flex:1,padding:12,borderRadius:14,backgroundColor:'#E5F0E8',justifyContent:'center'},selected:{backgroundColor:'#176B56'},tabtext:{fontSize:14,fontWeight:'900',color:'#176B56',textAlign:'center'},label:{fontWeight:'900',fontSize:18,color:'#183C38',textAlign:'auto'},note:{fontSize:12,color:'#536861',lineHeight:19,textAlign:'auto'},grid:{flexDirection:'row',flexWrap:'wrap',gap:8},card:{width:'48%',flexGrow:1,minHeight:110,alignItems:'center',justifyContent:'center',gap:5,padding:9,backgroundColor:'#fff',borderRadius:14,borderWidth:1,borderColor:'#DCE7D8'},emoji:{fontSize:29},name:{fontSize:14,fontWeight:'800',color:'#183C38',textAlign:'center'},stars:{flexDirection:'row',gap:3},back:{borderRadius:12,backgroundColor:'#176B56',padding:12,alignItems:'center'},backtext:{color:'#fff',fontWeight:'900'},result:{alignItems:'center',gap:12,padding:18,backgroundColor:'#E9F5E9',borderRadius:18}});
