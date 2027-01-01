import {useCallback,useState} from 'react';
import {ActivityIndicator,Pressable,ScrollView,StyleSheet,Text,View} from 'react-native';
import {useFocusEffect,useRouter} from 'expo-router';
import {MaterialCommunityIcons as Icon} from '@/components/app-icon';
import {ScreenContainer} from '@/components/screen-container';
import {KidsChallenges} from '@/components/kids-challenges';
import {FamilyGroup} from '@/components/family-heroes';
import {HeartPractice} from '@/components/heart-practice';
import {useHeartBank} from '@/lib/heart-context';
import {ENGLISH_LEVELS,LanguageButton,useLanguage} from '@/lib/language';
import {LevelExamRunner} from '@/components/play-games-engine';
import {FriendGroups} from '@/components/friend-groups';
import {FriendInviteButton} from '@/components/friend-invite-button';
import {loadPlayProgress,savePlayProgress} from '@/lib/play-progress';
import {getExerciseTimeSec,recordExamPassed,recordGroupCompletion,isDifficultyUnlocked,LEVELS,LEVEL_COLORS,LEVEL_ICONS,LEVEL_NAMES,MAX_HEARTS,type GameId,type Level,type PlayProgress} from '@/shared/play-games';

import {RAHIQ_GAME_SECTIONS,type RahiqGameSection} from '@/shared/rahiq-game-sections';
import { getSectionVisualTheme } from '@/shared/rahiq-visual-identity';

export function RahiqGameSectionScreen({section}:{section:RahiqGameSection}){
 const config=RAHIQ_GAME_SECTIONS[section];
 const visual=getSectionVisualTheme(section);
 const router=useRouter();
 const {isEnglish:en}=useLanguage();
 const bank=useHeartBank();
 const {registerPractice,setProtection}=bank;
 const [level,setLevel]=useState<Level>(1);
 const [progress,setProgress]=useState<PlayProgress|null>(null);
 const [active,setActive]=useState<string|null>(null);
 const [exam,setExam]=useState(0);
 const [practice,setPractice]=useState(false);
 const [friendChallenge,setFriendChallenge]=useState(false);
 const t=(ar:string,eng:string)=>en?eng:ar;
 const challengeGames:Record<RahiqGameSection,readonly GameId[]>={family:['animals','colors','shapes','math'],assembly:['animals','shapes'],light:['colors','shapes']};
 useFocusEffect(useCallback(()=>{
   let live=true;
   const unregister=registerPractice(()=>setPractice(true));
   void loadPlayProgress().then(p=>{if(live){setProgress(p);setProtection(p.achievements?.protection);setLevel(l=>isDifficultyUnlocked(p,l)?l:1);}});
   return()=>{live=false;unregister();setActive(null);setPractice(false);setFriendChallenge(false);setExam(0);};
 },[registerPractice,setProtection]));
 const home=()=>router.dismissTo('/(tabs)');
 return <ScreenContainer containerClassName={section==='family'?"bg-[#FFF4E9]":section==='assembly'?"bg-[#F0F7E9]":"bg-[#FFF2F7]"} safeAreaClassName={section==='family'?"bg-[#FFF4E9]":section==='assembly'?"bg-[#F0F7E9]":"bg-[#FFF2F7]"}>
  <ScrollView style={{backgroundColor:visual.background}} contentContainerStyle={[s.page,{backgroundColor:visual.background}]} showsVerticalScrollIndicator={false}>
   <View style={[s.toolbar,{flexDirection:en?'row':'row-reverse'}]}>
    <Pressable accessibilityRole="button" onPress={home} style={s.home}><Icon name="home" size={20} color="#176B56"/><Text style={s.homeText}>{t('الصفحة الرئيسية','Home')}</Text></Pressable>
    <LanguageButton/>
   </View>
   <View style={[s.header,{backgroundColor:visual.stage,borderColor:visual.border,flexDirection:en?'row':'row-reverse'}]}>
    {!active&&(section==='family'?<FamilyGroup size={112}/>:<Icon name={section==='assembly'?'puzzle':'palette'} size={52} color={section==='assembly'?'#176B56':'#9B5414'}/>)}
    <Text style={[s.title,{color:visual.text}]}>{t(config.ar,config.en)}</Text>
    <Pressable accessibilityRole="button" accessibilityLabel={t('القلوب والتدريب','Hearts and practice')} onPress={bank.practice} style={s.heart}><Icon name="heart" size={18} color="#E11D48"/><Text style={s.heartText}>{bank.hearts}/{MAX_HEARTS}</Text></Pressable>
   </View>
   {!progress||!bank.ready?<ActivityIndicator color="#176B56" size="large"/>:practice?<HeartPractice key={String(en)} level={level} onBack={()=>{setPractice(false);setActive(null);}}/>:<>
    {bank.hearts<MAX_HEARTS&&<Pressable onPress={bank.practice} style={s.heart}><Text style={s.heartText}>{t('قلب جديد خلال '+bank.seconds+' ث · تدرّب لاستعادة قلب','Heart in '+bank.seconds+'s · Practice to restore a heart')}</Text></Pressable>}
    <Text style={[s.note,{color:visual.text}]}>{t('المستويات الخمسة بحسب تقدمك المحفوظ في التطبيق.','Five levels based on your saved progress in the app.')}</Text>
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={[s.levels,{flexDirection:en?'row':'row-reverse'}]}>
     {LEVELS.map(l=>{
      const unlocked=isDifficultyUnlocked(progress,l);const selected=level===l;
      return <Pressable key={l} accessibilityRole="button" accessibilityState={{selected,disabled:!unlocked||!!active||!!exam}} disabled={!unlocked||!!active||!!exam} onPress={()=>setLevel(l)} style={[s.level,selected&&{backgroundColor:LEVEL_COLORS[l],borderColor:LEVEL_COLORS[l]},!unlocked&&{opacity:.55}]}>
       <Icon name={unlocked?(LEVEL_ICONS[l] as never):'lock'} size={18} color={selected?'#FFF':LEVEL_COLORS[l]}/>
       <Text style={[s.levelText,selected&&{color:'#FFF'}]}>{l}. {en?ENGLISH_LEVELS[l]:LEVEL_NAMES[l]} ({getExerciseTimeSec(l)}{en?'s':'ث'})</Text>
      </Pressable>;
     })}
    </ScrollView>
    {friendChallenge&&progress?<FriendGroups level={level} progress={progress} sourceGames={challengeGames[section]} onBack={()=>setFriendChallenge(false)} onComplete={friends=>setProgress(old=>{if(!old)return old;const next=recordGroupCompletion(old,friends);void savePlayProgress(next);return next;})}/>:exam?<LevelExamRunner key={exam+':'+level+':'+en} level={level} onPass={()=>{setProgress(old=>{if(!old)return old;const next=recordExamPassed(old,level);void savePlayProgress(next);return next;});}} onReplay={()=>setExam(Date.now())} onBack={()=>setExam(0)} onNextLevel={()=>{setLevel(Math.min(5,level+1) as Level);setExam(0);}}/>:<>
    {!active&&<Pressable style={[s.home,{backgroundColor:'#176B56',justifyContent:'center'}]} onPress={()=>setExam(Date.now())}><Text style={[s.homeText,{color:'#fff'}]}>{t('تجاوز المستوى — اختبار النجاح 70٪','Skip level — pass the test with 70%')}</Text></Pressable>}
    {!active&&<View style={{gap:8}}><FriendInviteButton section={section} level={level} isEnglish={en}/><Pressable accessibilityRole="button" onPress={()=>setFriendChallenge(true)} style={[s.home,{backgroundColor:'#FFF8E8',justifyContent:'center'}]}><Text style={[s.homeText,{textAlign:'center'}]}>{t('ابدأ تحدي الأصدقاء في هذا المحور','Start this axis challenge with friends')} · 2–6</Text></Pressable></View>}
    <KidsChallenges section={section} level={level} active={active} onActive={setActive} onExam={()=>{setActive(null);setExam(Date.now());}}/></>}
   </>}
  </ScrollView>
 </ScreenContainer>;
}
const s=StyleSheet.create({
 page:{width:'100%',maxWidth:640,alignSelf:'center',padding:16,paddingBottom:40,gap:14},
 toolbar:{alignItems:'center',justifyContent:'space-between',gap:8},
 home:{backgroundColor:'#FFF4D7',borderWidth:1,borderColor:'#EAD59C',borderRadius:18,padding:10,flexDirection:'row',alignItems:'center',gap:6},
 homeText:{color:'#176B56',fontWeight:'900',fontSize:14},
 header:{backgroundColor:'#DDF3E1',borderWidth:1,borderColor:'#C9DDBD',padding:16,borderRadius:26,alignItems:'center',gap:10,flexWrap:'wrap'},
 title:{fontWeight:'900',fontSize:23,color:'#183C38',flex:1,minWidth:120},
 heart:{backgroundColor:'#FFF1F2',borderRadius:999,paddingHorizontal:10,paddingVertical:7,flexDirection:'row',alignItems:'center',gap:4},
 heartText:{fontWeight:'900',color:'#BE123C',fontSize:13},
 note:{color:'#536861',fontSize:13,textAlign:'auto'},
 levels:{gap:8,paddingVertical:2},
 level:{flexDirection:'row',alignItems:'center',gap:5,backgroundColor:'#FFF',borderWidth:1.5,borderColor:'#E2E8F0',borderRadius:999,paddingHorizontal:13,paddingVertical:8},
 levelText:{color:'#183C38',fontWeight:'900',fontSize:13},
});
