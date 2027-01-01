import {useRef} from 'react';
import {Animated,Pressable,StyleSheet,Text,View} from 'react-native';
import {Image} from 'expo-image';
import {useLanguage} from '@/lib/language';
import {useHeartBank} from '@/lib/heart-context';
import {MEDAL_COLORS,type Level, type MedalTier} from '@/shared/play-games';
import {getSectionVisualTheme} from '@/shared/rahiq-visual-identity';

type RecordData={medals:MedalTier[];best:number;seconds:number};
type Role={id:string;ar:string;en:string;icon:string;atlas:'a'|'b';cell:number};
const GROUPS:{id:string;ar:string;en:string;roles:Role[]}[]=[
 {id:'education',ar:'التعليم',en:'Education',roles:[{id:'teacher',ar:'المعلّمة',en:'Teacher',icon:'👩‍🏫',atlas:'a',cell:0},{id:'student',ar:'التلميذ',en:'Student',icon:'🎒',atlas:'a',cell:1}]},
 {id:'rescue',ar:'الأمن والإنقاذ',en:'Safety & rescue',roles:[{id:'police',ar:'الشرطي',en:'Police officer',icon:'👮',atlas:'a',cell:2},{id:'firefighter',ar:'رجل الإطفاء',en:'Firefighter',icon:'🧑‍🚒',atlas:'a',cell:3}]},
 {id:'build-farm',ar:'البناء والزراعة',en:'Building & farming',roles:[{id:'builder',ar:'البنّاء',en:'Builder',icon:'👷',atlas:'a',cell:4},{id:'farmer',ar:'المزارع',en:'Farmer',icon:'🧑‍🌾',atlas:'a',cell:5}]},
 {id:'health',ar:'الرعاية الصحية',en:'Healthcare',roles:[{id:'doctor',ar:'الطبيب',en:'Doctor',icon:'🧑‍⚕️',atlas:'b',cell:2},{id:'nurse',ar:'الممرضة',en:'Nurse',icon:'👩‍⚕️',atlas:'b',cell:3}]},
 {id:'arts',ar:'الفنون والخياطة',en:'Arts & tailoring',roles:[{id:'chef',ar:'الطباخ',en:'Chef',icon:'👨‍🍳',atlas:'b',cell:0},{id:'dancer',ar:'الراقصة',en:'Dancer',icon:'💃',atlas:'b',cell:1},{id:'singer',ar:'المغنّية',en:'Singer',icon:'🎤',atlas:'b',cell:4},{id:'tailor',ar:'الخيّاط',en:'Tailor',icon:'🧵',atlas:'b',cell:5}]},
];
const ink='#183C38';
const familyVisual=getSectionVisualTheme('family');
export function ProfessionCatalog({level,records,ready,onPick}:{level:Level;records:Record<string,RecordData>;ready:boolean;onPick:(id:string)=>void}){
 const {isEnglish:en}=useLanguage();const bank=useHeartBank();const visual=getSectionVisualTheme('family');const t=(ar:string,eng:string)=>en?eng:ar;
 return <View style={[s.catalog,{backgroundColor:visual.surface,borderColor:visual.border,borderWidth:1,borderRadius:20,padding:10}]}>
  <View style={[s.banner,{backgroundColor:visual.accent}]}><Text accessibilityRole="header" style={s.bannerTitle}>{t('رحيق المهن','Rahiq Professions')}</Text><Text style={s.bannerSub}>{t('12 مهنة مصوّرة · استكشف المهن ومهامها','12 illustrated professions · Explore jobs and their tools')}</Text><Text style={s.bannerMetric}>⭐ {GROUPS.flatMap(g=>g.roles).reduce((sum,role)=>sum+(records[`jobs:${role.id}:${level}`]?.medals.length??0),0)}/60 · {t('المستوى','Level')} {level} · {t('اضغط على المهنة لبدء تحدّيها الخاص','Tap a profession to start its own challenge')}</Text></View>
  {GROUPS.map(group=><View key={group.id} style={s.groupWrap}><Text style={[s.group,{color:visual.text}]}>{t(group.ar,group.en)}</Text><View style={s.grid}>{group.roles.map(role=><ProfessionCard key={role.id} role={role} level={level} record={records[`jobs:${role.id}:${level}`]} ready={ready&&bank.hearts>0} en={en} t={t} onPick={onPick}/>)}</View></View>)}
 </View>;
}
function ProfessionCard({role,level,record,ready,en,t,onPick}:{role:Role;level:Level;record?:RecordData;ready:boolean;en:boolean;t:(ar:string,eng:string)=>string;onPick:(id:string)=>void}){
 const scale=useRef(new Animated.Value(1)).current;const translateY=useRef(new Animated.Value(0)).current;const busy=useRef(false);
 const pressIn=()=>{if(!ready)return;Animated.parallel([Animated.spring(scale,{toValue:.96,useNativeDriver:true,speed:35,bounciness:3}),Animated.timing(translateY,{toValue:2,duration:100,useNativeDriver:true})]).start();};
 const pressOut=()=>{Animated.parallel([Animated.spring(scale,{toValue:1,useNativeDriver:true,speed:24,bounciness:7}),Animated.spring(translateY,{toValue:0,useNativeDriver:true,speed:24,bounciness:7})]).start();};
 return <Animated.View style={[s.animatedCard,{transform:[{scale},{translateY}],opacity:ready?1:.55}]}><Pressable accessibilityRole="button" accessibilityLabel={t(role.ar,role.en)} accessibilityHint={t('يفتح تحديًا مستقلاً لهذه المهنة','Opens an individual challenge for this profession')} disabled={!ready} onPressIn={pressIn} onPressOut={pressOut} onPress={()=>{if(busy.current)return;busy.current=true;Animated.sequence([Animated.timing(scale,{toValue:.92,duration:80,useNativeDriver:true}),Animated.spring(scale,{toValue:1,useNativeDriver:true,speed:20,bounciness:8})]).start(()=>{onPick('profession:'+role.id);setTimeout(()=>{busy.current=false;},250);});}} style={[s.card,{backgroundColor:familyVisual.stage,borderColor:familyVisual.border}]}><View style={[s.cardImage,{backgroundColor:familyVisual.accentSoft}]}><View style={s.portraitFrame}><Image source={role.atlas==='a'?require('../assets/kids-games/profession-art/atlas-a.webp'):require('../assets/kids-games/profession-art/atlas-b.webp')} contentFit="fill" style={[s.atlas,{left:`-${(role.cell%3)*90}px`,top:`-${Math.floor(role.cell/3)*90}px`}]}/></View></View><Text style={[s.title,{color:familyVisual.text}]}>{t(role.ar,role.en)}</Text><View style={s.stars}>{Array.from({length:5},(_,i)=><Text key={i} style={{color:record?.medals[i]?MEDAL_COLORS[record.medals[i]]:'#D5D8CF'}}>★</Text>)}</View><Text style={s.small}>{t('أفضل نتيجة','Best')} {record?.best??0}/10{record?.seconds?' · '+record.seconds+(en?'s':' ث'):''}</Text></Pressable></Animated.View>;
}
const s=StyleSheet.create({catalog:{gap:12},banner:{backgroundColor:'#176B56',padding:16,borderRadius:18,gap:6},bannerTitle:{fontSize:23,color:'#fff',fontWeight:'900'},bannerSub:{fontSize:14,color:'#E6F8EF',lineHeight:21},bannerMetric:{fontSize:13,fontWeight:'800',color:'#FFE7A3'},groupWrap:{gap:8},group:{fontWeight:'900',fontSize:17,color:ink},grid:{flexDirection:'row',flexWrap:'wrap',gap:8,justifyContent:'center'},animatedCard:{width:'48%',flexGrow:1},card:{minHeight:150,backgroundColor:'#fff',borderRadius:15,borderWidth:1,borderColor:'#DCE7D8',padding:8,gap:5,alignItems:'center',justifyContent:'center',overflow:'hidden'},cardImage:{width:'100%',height:96,borderRadius:11,backgroundColor:'#EAF5EC',alignItems:'center',justifyContent:'center',overflow:'hidden'},portraitFrame:{width:90,height:90,overflow:'hidden',borderRadius:10,backgroundColor:'#FFF'},atlas:{position:'absolute',width:270,height:180},title:{fontWeight:'800',fontSize:15,color:ink,textAlign:'center'},stars:{flexDirection:'row',gap:3,fontSize:17},small:{fontSize:12,color:'#536861',textAlign:'center'}});
