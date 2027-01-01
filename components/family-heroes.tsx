import {speakFamilyHero} from '@/lib/tuta-voice';
import {useEffect,useState} from 'react';
import {Animated,Image,Platform,Pressable,StyleSheet,Text,View} from 'react-native';
import {MaterialCommunityIcons as Icon} from '@/components/app-icon';
import {useLanguage} from '@/lib/language';
import {FAMILY_HEROES,type FamilyHeroId,type FamilySelection} from '@/shared/family-heroes';
import type {TutaMood} from './interactive-tuta';
export const FAMILY_IMAGE=require('@/assets/family/rahiq-family.png');

export function FamilyPortrait({id,size=62}:{id:FamilyHeroId;size?:number}){
 const hero=FAMILY_HEROES.find(h=>h.id===id)!;
 const ratio=size/hero.box;
 return <View style={{width:size,height:size,borderRadius:size/2,overflow:'hidden',backgroundColor:hero.tint,borderWidth:1,borderColor:'#D8C58B',direction:'ltr'}}>
  <Image source={FAMILY_IMAGE} accessible={false} resizeMode="stretch" style={{position:'absolute',width:1536*ratio,height:2048*ratio,left:size/2-hero.cx*ratio,top:size/2-hero.cy*ratio}}/>
 </View>;
}
export function FamilyGroup({size=128}:{size?:number}){
 return <Image source={FAMILY_IMAGE} accessibilityLabel="Rahiq family" accessible={false} resizeMode="contain" style={{width:size,height:size*4/3}}/>;
}
export function ChooseFamilyHero({selection,onSelect}:{selection:FamilySelection;onSelect:(id:FamilySelection)=>void}){
 const {isEnglish:en}=useLanguage();const t=(ar:string,eng:string)=>en?eng:ar;
 return <View style={s.choicePanel}>
  <Text style={s.heading}>{t('اختر بطل اللعبة','Choose your game hero')}</Text>
  <Pressable accessibilityRole="button" accessibilityState={{selected:selection==='team'}} onPress={()=>onSelect('team')} style={[s.team,selection==='team'&&s.selected]}>
   <FamilyGroup size={46}/><View style={{flex:1}}><Text style={[s.name,selection==='team'&&s.selectedText]}>{t('العائلة كلها','The whole family')}</Text><Text style={[s.mini,selection==='team'&&s.selectedText]}>{t('يتناوب أفراد العائلة الخمسة على التحديات','All five family members take turns in the challenges')}</Text></View>
   {selection==='team'&&<Text style={{color:'#FFF',fontSize:19,fontWeight:'900'}}>✓</Text>}
  </Pressable>
  <View style={s.heroes}>{FAMILY_HEROES.map(h=><Pressable key={h.id} accessibilityRole="button" accessibilityLabel={en?h.en:h.ar} accessibilityState={{selected:selection===h.id}} onPress={()=>onSelect(h.id)} style={[s.pick,selection===h.id&&s.selected]}>
   <FamilyPortrait id={h.id} size={53}/><Text style={[s.name,selection===h.id&&s.selectedText]}>{en?h.en:h.ar}</Text>
  </Pressable>)}</View>
 </View>;
}

export function FamilyHeroGuide({id,mood,message,action,team,celebrating=false}:{id:FamilyHeroId;mood:TutaMood;message:string;action:number;team:boolean;celebrating?:boolean}){
 const {isEnglish:en}=useLanguage();
 const hero=FAMILY_HEROES.find(h=>h.id===id)!;
 const [motion]=useState(()=>new Animated.Value(0));
 useEffect(()=>{
  motion.stopAnimation();motion.setValue(0);
  const animation=Animated.sequence([Animated.timing(motion,{toValue:1,duration:220,useNativeDriver:Platform.OS!=='web'}),Animated.timing(motion,{toValue:0,duration:300,useNativeDriver:Platform.OS!=='web'})]);
  if(action>0||celebrating)animation.start();return()=>animation.stop();
 },[id,mood,action,celebrating,motion]);
 const success=mood==='happy'||mood==='celebrate';
 const tryAgain=mood==='sad'||mood==='determined'||mood==='encourage';
 useEffect(()=>{if(action>0&&(success||tryAgain))speakFamilyHero(message,id,{language:en?'en':'ar'});},[action,celebrating,id,message,en,success,tryAgain]);
 const label=celebrating&&team?(en?'The Rahiq family':'عائلة رحيق'):(en?hero.en:hero.ar);
 return <View style={[s.guide,{backgroundColor:success?'#E2F5D8':tryAgain?'#FFF1DF':'#FFF6DF',borderColor:success?'#A6D99A':'#E7D6A1'}]}>
  <Animated.View style={{transform:[{translateY:motion.interpolate({inputRange:[0,1],outputRange:[0,success?-9:-3]})},{scale:motion.interpolate({inputRange:[0,1],outputRange:[1,success?1.08:1.03]})},{rotate:motion.interpolate({inputRange:[0,1],outputRange:['0deg',success?'5deg':'-5deg']})}]}}>
   {celebrating&&team?<FamilyGroup size={86}/>:<FamilyPortrait id={id} size={96}/>}
  </Animated.View>
  <View style={{flex:1,minWidth:0,gap:5}}><Text style={s.guideName}>{label} {success?'⭐ ✨':tryAgain?'😟 💛':''}</Text><Text accessibilityLiveRegion="polite" style={s.message}>{message}</Text><Pressable accessibilityRole="button" accessibilityLabel={en?'Replay this family member voice':'إعادة صوت فرد العائلة'} onPress={()=>speakFamilyHero(message,id,{language:en?'en':'ar',force:true})} style={s.voiceReplay}><Icon name="volume-high" size={16} color="#8C5B12"/><Text style={s.voiceReplayText}>{en?'Hear again':'استمع مجدداً'}</Text></Pressable></View>
 </View>;
}
const s=StyleSheet.create({
 choicePanel:{backgroundColor:'#FFFDF7',padding:12,borderRadius:19,borderWidth:1,borderColor:'#E4D6AA',gap:10},
 heading:{fontSize:16,fontWeight:'900',color:'#183C38',textAlign:'auto'},
 team:{flexDirection:'row',alignItems:'center',gap:10,padding:8,borderRadius:14,borderWidth:1,borderColor:'#D8E4D8',backgroundColor:'#FFF'},
 heroes:{flexDirection:'row',flexWrap:'wrap',justifyContent:'center',gap:6},
 pick:{alignItems:'center',justifyContent:'center',backgroundColor:'#FFF',borderWidth:1,borderColor:'#E8DFCB',paddingHorizontal:5,paddingVertical:6,borderRadius:13,minWidth:66,flexGrow:1,gap:5},
 selected:{backgroundColor:'#176B56',borderColor:'#176B56'},
 name:{fontSize:12,fontWeight:'900',color:'#183C38',textAlign:'center'},
 mini:{fontSize:12,lineHeight:17,color:'#536861',textAlign:'auto'},
 selectedText:{color:'#FFF'},
 guide:{borderRadius:18,borderWidth:1,padding:10,flexDirection:'row',gap:12,alignItems:'center'},
 guideName:{fontSize:17,fontWeight:'900',color:'#183C38',textAlign:'auto'},
 voiceReplay:{alignSelf:'flex-start',flexDirection:'row',alignItems:'center',gap:5,backgroundColor:'#FFF0C2',borderColor:'#E9D08C',borderWidth:1,borderRadius:999,paddingHorizontal:10,paddingVertical:6,minHeight:32},
 voiceReplayText:{fontSize:12,fontWeight:'900',color:'#8C5B12'},
 message:{fontSize:15,fontWeight:'700',lineHeight:22,color:'#53604C',textAlign:'auto'},
});
