import {useEffect,useMemo,useRef,useState} from 'react';
import {AccessibilityInfo,Animated,Platform,Pressable,StyleSheet,Text,View,useWindowDimensions} from 'react-native';
import {Image} from 'expo-image';
import * as Haptics from 'expo-haptics';
import {useLanguage} from '@/lib/language';
import {useHeartBank} from '@/lib/heart-context';
import {getExerciseTimeSec,exercisesForLevel,medalTierForRound,MEDAL_COLORS,type Level,type MedalTier} from '@/shared/play-games';
import {sfx} from '@/lib/game-sounds';
import {feedbackPhrase} from '@/shared/game-feedback';
import {SOCIAL_GAMES,socialExercisePlan,socialOptions,type SocialGame,type SocialStep,type SocialOption} from '@/shared/social-games';
import {FamilyHeroGuide} from './family-heroes';
import {FAMILY_HEROES,type FamilySelection} from '@/shared/family-heroes';
import {socialStoryHero} from '@/shared/social-family-heroes';
import {SOCIAL_FAMILY_ART} from '@/shared/social-family-art';
const SOURCES:Record<string,number> = {
 '1000080486':require('../assets/social/1000080486.webp'),
 '1000080487':require('../assets/social/1000080487.webp'),
 '1000080488':require('../assets/social/1000080488.webp'),
 '1000080489':require('../assets/social/1000080489.webp'),
 '1000080491':require('../assets/social/1000080491.webp'),
 '1000080492':require('../assets/social/1000080492.webp'),
 '1000080493':require('../assets/social/1000080493.webp'),
 '1000080494':require('../assets/social/1000080494.webp'),
 '1000080498':require('../assets/social/1000080498.webp'),
 '1000080499':require('../assets/social/1000080499.webp'),
};
const ink='#183C38', green='#176B56';
const touch=(success=false)=>{if(Platform.OS!=='web')void(success?Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success):Haptics.selectionAsync()).catch(()=>{});};
function Scene({game,step,w,h,animate=false,reduced=false}:{game:SocialGame;step:SocialStep;w:number;h:number;animate?:boolean;reduced?:boolean}){
 const art=SOCIAL_FAMILY_ART[game.id];
 const [x,y,cw,ch]=art?.crops[step.id]??step.crop; const scale=Math.min(w/cw,h/ch);
 const motion=useRef(new Animated.Value(0)).current;
 useEffect(()=>{motion.setValue(0); if(!animate||reduced)return; const loop=Animated.loop(Animated.sequence([
  Animated.timing(motion,{toValue:1,duration:1200,useNativeDriver:Platform.OS!=='web'}),
  Animated.timing(motion,{toValue:0,duration:1200,useNativeDriver:Platform.OS!=='web'})
 ])); loop.start(); return()=>loop.stop();},[animate,reduced,motion,step.id]);
 return <View style={{width:w,height:h,borderRadius:14,backgroundColor:'#FFF',overflow:'hidden',alignItems:'center',justifyContent:'center',direction:'ltr'}}>
  <Animated.View style={{width:cw*scale,height:ch*scale,overflow:'hidden',transform:[{scale:motion.interpolate({inputRange:[0,1],outputRange:[1,1.045]})}]}}>
   <Image accessible={false} source={art?.source??SOURCES[game.source]} contentFit="fill" style={{position:'absolute',left:-x*scale,top:-y*scale,width:(art?.width??game.width)*scale,height:(art?.height??game.height)*scale}}/>
  </Animated.View>
  {animate&&!reduced&&<Animated.Text accessible={false} style={{position:'absolute',top:10,right:13,fontSize:32,color:'#F5AD28',textShadowColor:'#fff',textShadowRadius:5,opacity:motion.interpolate({inputRange:[0,1],outputRange:[0.35,1]}),transform:[{translateY:motion.interpolate({inputRange:[0,1],outputRange:[10,-6]})},{scale:motion.interpolate({inputRange:[0,1],outputRange:[0.75,1.15]})}]}}>{step.fx}</Animated.Text>}
 </View>;
}
type RecordData={medals:MedalTier[];best:number;seconds:number};
type SocialResult={score:number;wrong:number;elapsed:number;tier:MedalTier;completed:boolean};

function Action({label,onPress,primary=false,disabled=false}:{label:string;onPress:()=>void;primary?:boolean;disabled?:boolean}){
 return <Pressable accessibilityRole="button" disabled={disabled} onPress={onPress} style={[s.button,primary?s.primary:s.secondary,disabled&&{opacity:.45}]}><Text style={[s.buttonText,{color:primary?'white':green}]}>{label}</Text></Pressable>;
}
export function SocialCatalog({level,records,selection,ready,onPick}:{level:Level;records:Record<string,RecordData>;selection:FamilySelection;ready:boolean;onPick:(id:string)=>void}){
 const {isEnglish:en,language}=useLanguage();const bank=useHeartBank();const t=(ar:string,eng:string)=>en?eng:ar;
 const target=exercisesForLevel(level);
 const groups=[['daily','روتين يومي','Daily routines'],['care','العناية بنفسي','Self-care'],['social','مهارات الحياة والتعاون','Life skills & cooperation']];
 const stars=SOCIAL_GAMES.reduce((sum,g)=>sum+(records['social:'+g.id+':'+level]?.medals.length??0),0);
 return <View style={[s.catalog,{backgroundColor:game.color+'12',borderColor:game.color+'55',borderWidth:1,borderRadius:22,padding:12}]}>
  <View style={s.banner}><Text accessibilityRole="header" style={s.bannerTitle}>{t('الرحيق الاجتماعي','Social Rahiq')}</Text><Text style={s.bannerSub}>{t('10 قصص مصوّرة · رتّب المشاهد مع عائلتك','10 illustrated stories · Put the scenes in order with your family')}</Text><Text style={s.bannerMetric}>⭐ {stars}/50 · {t('المستوى','Level')} {level} · {target} {t('تمرينًا للنجمة','actions per star')}</Text></View>
  <Pressable accessibilityRole="button" disabled={!ready||bank.hearts===0} onPress={()=>onPick('emotion:feelings')} style={[s.card,{borderColor:'#8B72C7',width:'100%',flexDirection:'row',justifyContent:'flex-start',padding:12,opacity:bank.hearts===0?.55:1}]}><View style={{width:76,height:76,borderRadius:18,backgroundColor:'#F2ECFF',alignItems:'center',justifyContent:'center'}}><Text style={{fontSize:42}}>😊</Text></View><View style={{flex:1,gap:4}}><Text style={s.title}>{t('اكتشف مشاعري','Discover My Feelings')}</Text><Text style={s.small}>{t('12 موقفًا مصوّرًا · تعرّف إلى الفرح والخوف والحزن والغضب','12 situations · Identify happiness, fear, sadness and anger')}</Text><Text style={s.small}>{t('10 أسئلة في الجولة · '+(level+2)+' خيارات','10 questions per round · '+(level+2)+' choices')}</Text></View><Text style={{fontSize:22,color:'#8B72C7'}}>★</Text></Pressable>
  {groups.map(([group,ar,eng])=><View key={group} style={{gap:8}}><Text style={s.group}>{t(ar,eng)}</Text><View style={s.grid}>{SOCIAL_GAMES.filter(g=>g.group===group).map(g=>{const r=records['social:'+g.id+':'+level];const lead=FAMILY_HEROES.find(h=>h.id===socialStoryHero(g.id));return <Pressable accessibilityRole="button" accessibilityLabel={g.title[language]} disabled={!ready||bank.hearts===0} key={g.id} onPress={()=>onPick('social:'+g.id)} style={[s.card,{borderColor:g.color,opacity:bank.hearts===0?.55:1}]}><View style={s.cardImage}><Scene game={g} step={g.steps[0]} w={110} h={90}/></View><Text style={s.title}>{g.title[language]}</Text><Text style={s.small}>{g.steps.length} {t('مشاهد','scenes')} · {lead?.[language]}</Text><View style={s.starRow}>{Array.from({length:5},(_,i)=><Text key={i} style={{color:r?.medals[i]?MEDAL_COLORS[r.medals[i]]:'#D5D8CF',fontSize:16}}>★</Text>)}</View><Text style={s.small}>{t('أفضل نتيجة','Best')} {r?.best??0}/{target}{r?.seconds?' · '+r.seconds+(en?'s':' ث'):''}</Text></Pressable>})}</View></View>)}
 </View>;
}
export function SocialChallenge({game,level,selection,record,onDone,onBack,onNextGame}:{game:SocialGame;level:Level;selection:FamilySelection;record?:RecordData;onDone:(score:number,seconds:number,tier:MedalTier,target:number)=>void;onBack:()=>void;onNextGame?:()=>void}){
 const {isEnglish:en,language}=useLanguage();const bank=useHeartBank();const t=(ar:string,eng:string)=>en?eng:ar;
 const target=exercisesForLevel(level),budget=getExerciseTimeSec(level);
 const [score,setScore]=useState(0),[wrong,setWrong]=useState(0),[epoch,setEpoch]=useState(0),[seconds,setSeconds]=useState(budget);
 const [mood,setMood]=useState<'think'|'happy'|'sad'>('think');
 const [result,setResult]=useState<SocialResult|null>(null),[hint,setHint]=useState(false);
 const [scene,setScene]=useState(0),[playing,setPlaying]=useState(false),[reduce,setReduce]=useState(false);
 const [attempt,setAttempt]=useState(0);
 const start=useRef(Date.now()),locked=useRef(false),finished=useRef(false);
 const questions=useMemo(()=>socialExercisePlan(game,level),[game,level]);
 const question=questions[Math.min(score,9)],current=question.stepIndex;
 const hero=socialStoryHero(game.id);
 const options=useMemo(()=>socialOptions(game,current,level),[game,current,level,score,attempt]);
 const {width}=useWindowDimensions();const tile=Math.min(174,Math.max(105,Math.floor((Math.min(width,640)-86)/2)));
 const finish=(n:number,mistakes:number)=>{if(finished.current)return;finished.current=true;const elapsed=Math.max(1,Math.round((Date.now()-start.current)/1000));const tier=medalTierForRound(elapsed/target,mistakes,budget);const completed=n===target;setResult({score:n,wrong:mistakes,elapsed,tier,completed});onDone(n,elapsed,tier,target);if(completed){setScene(0);setPlaying(!reduce);}};
 const incorrect=()=>{if(locked.current||finished.current)return;locked.current=true;const mistakes=wrong+1;setWrong(mistakes);setMood('sad');sfx('wrong');setHint(false);bank.setHearts(n=>Math.max(0,n-1));if(bank.hearts<=1&&!bank.protection)finish(score,mistakes);else setEpoch(n=>n+1);};
 const answer=(option:SocialOption)=>{if(locked.current||finished.current)return;if(!option.correct){incorrect();return;}locked.current=true;touch(true);const n=score+1;setScore(n);setHint(false);setMood('happy');sfx(n===target?'win':n%3===0?'star':'correct');if(n===target)finish(n,wrong);else setEpoch(v=>v+1);};
 useEffect(()=>{let live=true;void AccessibilityInfo.isReduceMotionEnabled().then(v=>{if(live)setReduce(v);}).catch(()=>{});const listener=AccessibilityInfo.addEventListener('reduceMotionChanged',setReduce);return()=>{live=false;listener.remove();};},[]);
 useEffect(()=>{if(result)return;locked.current=false;setSeconds(budget);const deadline=Date.now()+budget*1000;const tick=setInterval(()=>{const n=Math.max(0,Math.ceil((deadline-Date.now())/1000));setSeconds(n);if(n===0)incorrect();},200);return()=>clearInterval(tick);},[epoch,attempt,result]);
 useEffect(()=>{if(result||bank.hearts>0)return;finish(score,wrong);},[bank.hearts,result]);
 useEffect(()=>{if(!playing||!result?.completed)return;const timer=setTimeout(()=>{if(scene<game.steps.length-1)setScene(v=>v+1);else setPlaying(false);},2200);return()=>clearTimeout(timer);},[playing,result,scene,game]);
 const restart=()=>{setScore(0);setWrong(0);setEpoch(0);setSeconds(budget);setMood('think');setHint(false);setResult(null);setScene(0);setPlaying(false);start.current=Date.now();finished.current=false;locked.current=false;setAttempt(v=>v+1);};
 const message=result?(result.completed?t('أحسنت! لنشاهد قصتنا معًا.','Wonderful! Let’s watch our story together.'):t('لا بأس، سنحاول مجددًا.','That’s okay. Let’s try again.')):mood==='happy'?feedbackPhrase(true,score,en):mood==='sad'?feedbackPhrase(false,wrong,en):t('لنرتّب مشاهد القصة معًا!','Let’s put the story scenes in order!');
 return <View style={s.catalog}>
  <Action label={t('رجوع إلى الألعاب','Back to games')} onPress={onBack}/>
  <Text style={s.group}>{t('الرحيق الاجتماعي','Social Rahiq')} · {t('المستوى','Level')} {level}</Text>
  <Text accessibilityRole="header" style={s.heading}>{game.title[language]}</Text>
  <FamilyHeroGuide id={hero} mood={result?(result.completed?'celebrate':'encourage'):mood} message={message} action={epoch+attempt+score} team={false} celebrating={!!result?.completed}/>
  <View style={s.starRow}>{Array.from({length:5},(_,i)=><Text key={i} style={{color:record?.medals[i]?MEDAL_COLORS[record.medals[i]]:'#D5D8CF',fontSize:22}}>★</Text>)}<Text style={s.small}>{t('أفضل نتيجة','Best')} {record?.best??0}/{target}</Text></View>
  <View style={s.stat}><Text style={s.statText}>⭐ {score}/{target}</Text><Text style={s.statText}>♥ {bank.hearts}/5</Text>{!result&&<Text style={[s.statText,seconds<=3&&{color:'#B91C1C'}]}>⏱ {seconds}{en?'s':'ث'}</Text>}<Text style={s.statText}>{t('الأخطاء','Mistakes')}: {wrong}</Text></View>
  <View style={[s.track,{backgroundColor:game.color+'25'}]}><View style={[s.fill,{width:`${score/target*100}%`,backgroundColor:game.color}]}/></View>
  {result?<View style={s.result}>
   <Text style={s.heading}>{result.completed?t('أكملت التحدي!','Challenge complete!'):t('حاول مرة أخرى','Try again')}</Text>
   <Text style={[s.title,{color:MEDAL_COLORS[result.tier]}]}>{result.score}/{target} · {result.elapsed}{en?'s':'ث'} {result.completed?' · '+({gold:t('نجمة ذهبية','Gold star'),silver:t('نجمة فضية','Silver star'),bronze:t('نجمة برونزية','Bronze star')}[result.tier]):''}</Text>
   {result.completed&&<><Scene game={game} step={game.steps[scene]} w={Math.min(tile*2,300)} h={210} animate reduced={reduce}/><Text style={s.title}>{scene+1}/{game.steps.length} · {game.steps[scene][language]}</Text><View style={s.row}><Action label={t('السابق','Previous')} disabled={scene===0} onPress={()=>{setPlaying(false);setScene(v=>v-1);}}/><Action label={playing?t('إيقاف','Pause'):t('تشغيل','Play')} onPress={()=>{if(scene===game.steps.length-1)setScene(0);setPlaying(!playing);}}/><Action label={t('التالي','Next')} disabled={scene===game.steps.length-1} onPress={()=>{setPlaying(false);setScene(v=>v+1);}}/></View><Text style={s.prompt}>{game.prompt[language]}</Text></>}
   {result.completed&&onNextGame&&<Action primary label={t('اللعبة التالية','Next game')} onPress={onNextGame}/>}<Action primary label={t('العب مجدداً','Play again')} disabled={!bank.hearts} onPress={restart}/>{!bank.hearts&&<Action label={t('تدرّب لاستعادة قلب','Practice to restore a heart')} onPress={bank.practice}/>}
  </View>:<>
   <Text style={s.title}>{question[language]}</Text>
   <Text style={s.small}>{t('السؤال','Question')} {score+1}/{target}</Text>
   {question.sequence&&<View style={s.sequence}>{game.steps.map((step,i)=><View key={i} style={[s.slot,i===current&&s.current]}>{i<current?<Scene game={game} step={step} w={50} h={48}/>:<Text style={s.slotNumber}>{i+1}{i===current?' · ?':''}</Text>}</View>)}</View>}
   <View style={s.grid}>{options.map(o=><Pressable key={o.key} accessibilityRole="button" accessibilityLabel={o.step[language]} onPress={()=>answer(o)} style={[s.choice,{width:tile+10,borderColor:hint&&o.correct?'#E6A718':game.color}]}><Scene game={o.game} step={o.step} w={tile} h={tile*.8} animate={hint&&o.correct} reduced={reduce}/>{(level<=3||hint)&&<Text style={s.label}>{o.step[language]}</Text>}</Pressable>)}</View>
   {hint&&<Text accessibilityLiveRegion="polite" style={s.prompt}>{t('تلميح','Hint')}: {game.steps[current][language]}</Text>}
   <Action label={t('تلميح','Hint')} onPress={()=>setHint(v=>!v)}/>
  </>}
  <Text style={s.credit}>{t('مشاهد عائلة رحيق مستوحاة من أوراق النشاط المرفقة','Rahiq family scenes adapted from the supplied activity sheets')} · {game.credit==='Provided worksheet'?t('ورقة نشاط مرفقة','Provided worksheet'):game.credit}</Text>
 </View>;
}
const s=StyleSheet.create({
 catalog:{gap:12},banner:{backgroundColor:'#176B56',padding:16,borderRadius:18,gap:6},bannerTitle:{fontSize:23,color:'white',fontWeight:'900'},bannerSub:{fontSize:14,color:'#E6F8EF',lineHeight:21},bannerMetric:{fontSize:13,fontWeight:'800',color:'#FFE7A3'},
 group:{fontWeight:'900',fontSize:17,color:ink},grid:{flexDirection:'row',flexWrap:'wrap',gap:8,justifyContent:'center'},card:{width:'48%',flexGrow:1,backgroundColor:'#fff',borderRadius:15,borderWidth:1,padding:8,gap:5,alignItems:'center'},cardImage:{position:'relative'},portrait:{position:'absolute',bottom:0,right:-10},title:{fontWeight:'800',fontSize:15,color:ink,textAlign:'center'},small:{fontSize:12,color:'#536861',textAlign:'center'},starRow:{flexDirection:'row',gap:2},heading:{fontWeight:'900',fontSize:23,color:ink,textAlign:'center'},stat:{flexDirection:'row',flexWrap:'wrap',gap:6,justifyContent:'space-between',backgroundColor:'#E9F5E9',padding:12,borderRadius:12},statText:{color:ink,fontSize:14,fontWeight:'900'},track:{height:7,backgroundColor:'#D5E6D8',borderRadius:7,overflow:'hidden'},fill:{height:7,backgroundColor:'#D6A21F'},sequence:{flexDirection:'row',gap:5,flexWrap:'wrap',justifyContent:'center'},slot:{width:57,height:56,borderWidth:1,borderStyle:'dashed',borderColor:'#B7D2C8',borderRadius:9,alignItems:'center',justifyContent:'center',backgroundColor:'#F1F7F0'},current:{borderColor:'#CE9D23',backgroundColor:'#FFF2CC'},slotNumber:{fontWeight:'900',color:green},choice:{padding:4,borderRadius:13,borderWidth:2,backgroundColor:'#FFF',alignItems:'center',gap:5},label:{fontSize:13,fontWeight:'700',color:ink,textAlign:'center'},button:{minHeight:44,paddingHorizontal:13,paddingVertical:10,alignItems:'center',justifyContent:'center',borderRadius:12},primary:{backgroundColor:green},secondary:{backgroundColor:'#fff',borderWidth:1,borderColor:'#C6DED2'},buttonText:{fontSize:14,fontWeight:'800'},result:{alignItems:'center',gap:10,padding:12,backgroundColor:'#E7F7E9',borderRadius:18},row:{flexDirection:'row',flexWrap:'wrap',gap:6,justifyContent:'center'},prompt:{padding:10,backgroundColor:'#FFF2CC',borderRadius:10,fontWeight:'700',color:'#694A15',textAlign:'center'},credit:{fontSize:11,color:'#65776F',textAlign:'center'},
});
