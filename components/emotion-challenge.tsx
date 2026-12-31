import {useEffect,useMemo,useRef,useState} from 'react';
import {Pressable,StyleSheet,Text,View,useWindowDimensions} from 'react-native';
import * as Haptics from 'expo-haptics';
import {useLanguage} from '@/lib/language';
import {useHeartBank} from '@/lib/heart-context';
import {getExerciseTimeSec,medalTierForRound,MEDAL_COLORS,type Level,type MedalTier} from '@/shared/play-games';
import {sfx} from '@/lib/game-sounds';
import {feedbackPhrase} from '@/shared/game-feedback';
import {FamilyHeroGuide} from './family-heroes';
import {familyHeroFor,type FamilySelection} from '@/shared/family-heroes';

const situations=[
 {id:'storm',icon:'⛈️',ar:'البرق والرعد قويان والغرفة مظلمة.',en:'Lightning and thunder are loud, and the room is dark.',answer:'scared'},
 {id:'eid',icon:'🎁',ar:'تلقى الطفل هدية العيد من جده.',en:'The child receives an Eid gift from their grandfather.',answer:'happy'},
 {id:'lantern',icon:'🏮',ar:'يحمل الطفل فانوساً جميلاً في السوق.',en:'The child carries a beautiful lantern at the market.',answer:'happy'},
 {id:'dog',icon:'🐕',ar:'كلب كبير يركض خلف الطفل.',en:'A big dog is running after the child.',answer:'scared'},
 {id:'wedding',icon:'💒',ar:'يرقص الطفل ويصفق في حفل زفاف.',en:'The child dances and claps at a wedding.',answer:'happy'},
 {id:'swim',icon:'🏅',ar:'فاز الطفل بالميدالية الذهبية في السباحة.',en:'The child wins a gold swimming medal.',answer:'happy'},
 {id:'candle',icon:'🕯️',ar:'لمس الطفل شمعة ساخنة وألمه إصبعه.',en:'The child touches a hot candle and hurts a finger.',answer:'cry'},
 {id:'thief',icon:'🏃',ar:'رأى الطفل شخصاً يسرق من المتجر.',en:'The child sees someone stealing from a shop.',answer:'scared'},
 {id:'toy',icon:'🧸',ar:'انكسرت لعبة الطفل المفضلة.',en:'The child’s favourite toy is broken.',answer:'angry'},
 {id:'icecream',icon:'🍦',ar:'سقطت المثلجات على الأرض قبل أن يأكلها.',en:'The ice cream falls to the ground before being eaten.',answer:'sad'},
 {id:'lost',icon:'🛍️',ar:'ابتعد الطفل عن أمه في السوق ولم يجدها.',en:'The child gets separated from their mother at the market.',answer:'confused'},
 {id:'spider',icon:'🕷️',ar:'رأى الطفل عنكبوتاً كبيراً على الحائط.',en:'The child sees a large spider on the wall.',answer:'scared'},
] as const;
const emotions=[
 {id:'happy',ar:'فرحان',en:'Happy',face:'😄',tone:'#E8F8E8'},
 {id:'scared',ar:'خائف',en:'Scared',face:'😨',tone:'#EAF2FF'},
 {id:'sad',ar:'حزين',en:'Sad',face:'😢',tone:'#E8F4FB'},
 {id:'cry',ar:'يبكي',en:'Crying',face:'😭',tone:'#EAF4FF'},
 {id:'angry',ar:'غاضب',en:'Angry',face:'😠',tone:'#FFF0E8'},
 {id:'confused',ar:'محتار',en:'Confused',face:'🤔',tone:'#F4EEFF'},
 {id:'surprised',ar:'متفاجئ',en:'Surprised',face:'😲',tone:'#FFF7DD'},
] as const;
type Situation=typeof situations[number];
type Emotion=typeof emotions[number];
function shuffled<T>(values:readonly T[]){const a=[...values];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
export function EmotionChallenge({level,selection,onDone,onBack,onNextGame}:{level:Level;selection:FamilySelection;onDone:(score:number,seconds:number,tier:MedalTier,target:number)=>void;onBack:()=>void;onNextGame?:()=>void}){
 const {isEnglish:en}=useLanguage();const bank=useHeartBank();const t=(ar:string,eng:string)=>en?eng:ar;
 const budget=getExerciseTimeSec(level),target=10,optionCount=level+2;
 const questions=useMemo(()=>shuffled(situations).slice(0,target),[level]);
 const [index,setIndex]=useState(0),[wrong,setWrong]=useState(0),[seconds,setSeconds]=useState(budget),[mood,setMood]=useState<'think'|'happy'|'sad'>('think');
 const [result,setResult]=useState<{score:number;wrong:number;elapsed:number;tier:MedalTier}|null>(null);
 const [attempt,setAttempt]=useState(0);const started=useRef(Date.now()),locked=useRef(false),finished=useRef(false);
 const current=questions[index];const hero=familyHeroFor('jobs',index,selection);
 const options=useMemo(()=>{const correct=emotions.find(e=>e.id===current.answer)!;return shuffled([correct,...shuffled(emotions.filter(e=>e.id!==current.answer)).slice(0,optionCount-1)]);},[current.id,optionCount,attempt]);
 const finish=(score:number,mistakes:number)=>{if(finished.current)return;finished.current=true;const elapsed=Math.max(1,Math.round((Date.now()-started.current)/1000));const tier=medalTierForRound(elapsed/target,mistakes,budget);setResult({score,wrong:mistakes,elapsed,tier});onDone(score,elapsed,tier,target);};
 const wrongAnswer=()=>{if(locked.current||finished.current)return;locked.current=true;const n=wrong+1;setWrong(n);setMood('sad');sfx('wrong');if(bank.hearts>0)bank.setHearts(v=>Math.max(0,v-1));if(bank.hearts<=1&&!bank.protection)finish(index,n);else{setTimeout(()=>{locked.current=false;setSeconds(budget);},500);}};
 const answer=(emotion:Emotion)=>{if(locked.current||finished.current)return;if(emotion.id!==current.answer){wrongAnswer();return;}locked.current=true;setMood('happy');if(index===target-1){sfx('win');finish(target,wrong);}else{sfx(index%3===2?'star':'correct');void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(()=>{});setTimeout(()=>{setIndex(v=>v+1);setMood('think');locked.current=false;setSeconds(budget);},450);}};
 useEffect(()=>{if(result)return;const deadline=Date.now()+budget*1000;const timer=setInterval(()=>{const left=Math.max(0,Math.ceil((deadline-Date.now())/1000));setSeconds(left);if(left===0)wrongAnswer();},180);return()=>clearInterval(timer);},[index,wrong,attempt,result]);
 const restart=()=>{setIndex(0);setWrong(0);setSeconds(budget);setMood('think');setResult(null);started.current=Date.now();locked.current=false;finished.current=false;setAttempt(v=>v+1);};
 const message=result?(result.score===target?t('أحسنت! فهمت المشاعر جيداً!','Wonderful! You understood the feelings!'):t('لا بأس، نتعلم معاً. حاول مرة أخرى!','That is okay. We learn together. Try again!')):mood==='happy'?feedbackPhrase(true,index+1,en):mood==='sad'?feedbackPhrase(false,wrong,en):t('انظر إلى الموقف وفكّر: كيف يشعر الطفل؟','Look at the scene and think: how does the child feel?');
 const {width}=useWindowDimensions();
 return <View style={s.wrap}>
  <Pressable accessibilityRole="button" onPress={onBack} style={s.back}><Text style={s.backText}>{t('العودة إلى ألعاب الرحيق الاجتماعي','Back to Social Rahiq')}</Text></Pressable>
  <Text style={s.title}>{t('اكتشف مشاعري','Discover My Feelings')} · {t('المستوى','Level')} {level}</Text>
  <FamilyHeroGuide id={hero} mood={result?(result.score===target?'celebrate':'encourage'):mood} message={message} action={index+wrong+attempt} team={selection==='team'} celebrating={!!result&&result.score===target}/>
  <View style={s.stats}><Text style={s.stat}>⭐ {result?.score??index}/{target}</Text><Text style={s.stat}>♥ {bank.hearts}/5</Text>{!result&&<Text style={[s.stat,seconds<=3&&{color:'#B91C1C'}]}>⏱ {seconds}{en?'s':'ث'}</Text>}<Text style={s.stat}>{t('الخيارات','Options')}: {optionCount}</Text></View>
  <View style={s.track}><View style={[s.fill,{width:`${(result?.score??index)/target*100}%`}]} /></View>
  {result?<View style={s.result}><Text style={{fontSize:54}}>{result.score===target?'🏆':'💪'}</Text><Text style={s.title}>{result.score===target?t('أكملت اللعبة!','Game completed!'):t('انتهت المحاولة','Round finished')}</Text><Text style={[s.title,{color:MEDAL_COLORS[result.tier]}]}>{result.score}/{target} · {result.elapsed}{en?'s':'ث'}</Text>{result.score===target&&onNextGame&&<Pressable style={s.primary} onPress={onNextGame}><Text style={s.primaryText}>{t('اللعبة التالية','Next game')}</Text></Pressable>}<Pressable style={s.secondary} disabled={!bank.hearts} onPress={restart}><Text style={s.secondaryText}>{t('العب مجدداً','Play again')}</Text></Pressable>{!bank.hearts&&<Text style={s.note}>{t('تدرّب لاستعادة قلب','Practice to restore a heart')}</Text>}</View>:<View style={s.question}>
   <View style={[s.scene,{width:Math.min(width-48,520)}]}><Text style={s.sceneIcon}>{current.icon}</Text><Text style={s.sceneText}>{en?current.en:current.ar}</Text></View>
   <Text style={s.prompt}>{t('كيف يشعر الطفل في هذا الموقف؟','How does the child feel in this situation?')}</Text>
   <View style={s.options}>{options.map(o=><Pressable key={o.id} accessibilityRole="button" accessibilityLabel={en?o.en:o.ar} onPress={()=>answer(o)} style={[s.option,{backgroundColor:o.tone,width:optionCount>=6?'30%':'46%'}]}><Text style={s.face}>{o.face}</Text><Text style={s.optionText}>{en?o.en:o.ar}</Text></Pressable>)}</View>
  </View>}
 </View>;
}
const s=StyleSheet.create({
 wrap:{gap:12,padding:12,backgroundColor:'#FFFCF4',borderRadius:20,borderWidth:1,borderColor:'#E4E5D1'},
 back:{alignSelf:'flex-start',backgroundColor:'#E5F0E8',padding:10,borderRadius:14},backText:{color:'#176B56',fontWeight:'900'},
 title:{fontSize:21,fontWeight:'900',color:'#183C38',textAlign:'center'},
 stats:{flexDirection:'row',justifyContent:'space-between',flexWrap:'wrap',gap:6,backgroundColor:'#E9F5E9',padding:10,borderRadius:12},stat:{fontWeight:'900',color:'#183C38'},
 track:{height:8,borderRadius:9,backgroundColor:'#D8E7DC',overflow:'hidden'},fill:{height:8,backgroundColor:'#E2AE2B'},
 question:{gap:12,alignItems:'center'},scene:{minHeight:185,borderRadius:22,backgroundColor:'#FFF1D5',borderWidth:2,borderColor:'#E9C779',alignItems:'center',justifyContent:'center',padding:18,gap:10},sceneIcon:{fontSize:70},sceneText:{fontSize:17,fontWeight:'800',color:'#263B35',textAlign:'center',lineHeight:26},
 prompt:{fontSize:17,fontWeight:'900',color:'#176B56',textAlign:'center'},options:{width:'100%',flexDirection:'row',flexWrap:'wrap',gap:8,justifyContent:'center'},option:{minHeight:105,borderRadius:18,borderWidth:1,borderColor:'#D8DED5',alignItems:'center',justifyContent:'center',padding:8,gap:4},face:{fontSize:34},optionText:{fontSize:14,fontWeight:'900',color:'#183C38',textAlign:'center'},
 result:{gap:12,alignItems:'center',backgroundColor:'#EAF7EB',padding:16,borderRadius:18},primary:{backgroundColor:'#176B56',padding:14,borderRadius:14,width:'100%'},primaryText:{color:'white',fontWeight:'900',textAlign:'center',fontSize:16},secondary:{backgroundColor:'white',padding:13,borderRadius:14,width:'100%',borderWidth:1,borderColor:'#176B56'},secondaryText:{color:'#176B56',fontWeight:'900',textAlign:'center'},note:{color:'#536861',textAlign:'center'}
});
