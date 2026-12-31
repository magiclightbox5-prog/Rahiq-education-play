import { uiText } from '@/shared/ui-translations';
import { ENGLISH_CURRICULUM } from '@/shared/curriculum-english';
import { englishText } from '@/shared/english-games';
import { useState } from 'react';
import { Linking, Pressable, ScrollView, Text, View } from 'react-native';
import { MaterialCommunityIcons as Icon } from "@/components/app-icon";
import { ScreenContainer } from '@/components/screen-container';
import { TutaMascot } from '@/components/tuta-mascot';
import { ActivityCard } from '@/components/activity-card';
import { CURRICULUM_MODELS, curriculumPack } from '@/shared/curriculum-models';
import { GRADES, TECHNIQUES, type SavedActivityPack, type ImageKind } from '@/shared/learning';
import { saveActivityPack } from '@/lib/learning-storage';
import { useLanguage, LanguageButton } from '@/lib/language';

export default function CurriculumScreen() {
  const { isEnglish } = useLanguage();
  const [grade, setGrade] = useState<SavedActivityPack['gradeId']>('kg');
  const [technique, setTechnique] = useState('all');
  const [overrides, setOverrides] = useState<Record<string, SavedActivityPack>>({});
  const [notice, setNotice] = useState('');
  const model = (isEnglish ? ENGLISH_CURRICULUM : CURRICULUM_MODELS).find(m => m.gradeId === grade)!;
  const basePack = curriculumPack(model);
  const pack = {...basePack, activities:basePack.activities.map(a=>({...a,images:overrides[grade]?.activities.find(b=>b.methodId===a.methodId)?.images ?? a.images}))};
  const visible = pack.activities.filter(a => technique === 'all' || a.methodId === technique);
  const update = (methodId: string, kind: ImageKind, url: string) => {
    setOverrides(old => { const base = old[grade] ?? curriculumPack(model); return {...old, [grade]: {...base, activities: base.activities.map(a => a.methodId === methodId ? {...a, images: {...a.images, [kind]: url}} : a)}}; });
    setNotice("Image added. Save the pack to keep it.");
  };
  const save = async () => { try { await saveActivityPack(pack); setNotice("Form saved to My Activities."); } catch { setNotice("Couldn’t save. Try again."); } };
  return <ScreenContainer edges={['top','left','right']} containerClassName="bg-[#FFF9ED]" safeAreaClassName="bg-[#FFF9ED]">
    <ScrollView contentContainerStyle={{padding:18,paddingBottom:32,maxWidth:760,width:'100%',alignSelf:'center',gap:15}}><View style={{alignItems:"flex-end"}}><LanguageButton /></View>
      <View style={{backgroundColor:'#176B56',borderRadius:26,padding:18,flexDirection: "row",alignItems:'center',gap:12}}>
        <TutaMascot size={105}/><View style={{flex:1}}><Text style={{color:'#FFDA73',fontSize:13,fontWeight:'800',textAlign: "auto"}}>{uiText(isEnglish, "Tuta’s Learning Library")}</Text><Text style={{color:'#FFF',fontSize:24,fontWeight:'900',textAlign: "auto",marginVertical:6}}>{uiText(isEnglish, "Let’s explore lessons together!")}</Text><Text style={{color:'#F1F7ED',fontSize:14,lineHeight:23,textAlign: "auto"}}>{uiText(isEnglish, "9 grades · 126 ready-made activities")}</Text></View>
      </View>
      <Text style={{fontSize:20,fontWeight:'900',color:'#183C38',textAlign: "auto"}}>{uiText(isEnglish, "Choose a grade")}</Text>
      <View style={{flexDirection: "row",flexWrap:'wrap',gap:8}}>{GRADES.map(g => <Pressable key={g.id} accessibilityRole="button" accessibilityState={{selected:grade===g.id}} onPress={()=>{setGrade(g.id);setTechnique('all');setNotice('');}} style={{backgroundColor:grade===g.id?'#176B56':'#FFF',borderWidth:1,borderColor:grade===g.id?'#176B56':'#E8E5D9',borderRadius:16,minHeight:48,padding:12,flexGrow:1,flexBasis:'29%'}}><Text style={{textAlign:'center',color:grade===g.id?'#FFF':'#183C38',fontWeight:'800'}}>{isEnglish?englishText(g.label):g.label}</Text></Pressable>)}</View>
      <View style={{backgroundColor:'#FFF',borderWidth:1,borderColor:'#E8E5D9',borderRadius:22,padding:16,gap:8}}>
        <Text style={{color:'#9B641A',fontWeight:'800',textAlign: "auto"}}>{isEnglish?englishText(model.subject):model.subject} · {uiText(isEnglish, "Suggested learning model")}</Text><Text style={{fontSize:22,fontWeight:'900',color:'#183C38',textAlign: "auto"}}>{model.title}</Text><Text style={{color:'#46534B',lineHeight:23,textAlign: "auto"}}>{model.learningGoal}</Text>
        <Text style={{color:'#68776D',fontSize:12,lineHeight:19,textAlign: "auto"}}>{uiText(isEnglish, "10 clear-strip activities + 4 companion activities. Spread them across suitable sessions, and check that they match your book edition.")}</Text>
        <Pressable accessibilityRole="link" onPress={()=>void Linking.openURL(model.sourceUrl).catch(()=>setNotice("Couldn’t open the reference."))}><Text style={{color:'#176B56',textAlign: "auto",textDecorationLine:'underline',fontSize:12,lineHeight:19}}>{"" + uiText(isEnglish, "Topic selection reference:") + " "}{model.sourceNote}</Text></Pressable>
        <Pressable accessibilityRole="button" onPress={()=>void save()} style={{backgroundColor:'#176B56',borderRadius:14,padding:13,flexDirection: "row",alignItems:'center',justifyContent:'center',gap:7}}><Icon name="bookmark-outline" size={22} color="#FFF"/><Text style={{color:'#FFF',fontWeight:'800'}}>{uiText(isEnglish, "Save pack to My Activities")}</Text></Pressable>
        {notice ? <Text accessibilityLiveRegion="polite" style={{textAlign: "auto",color:'#176B56'}}>{uiText(isEnglish,notice)}</Text>:null}
      </View>
      <Text style={{fontSize:19,fontWeight:'900',color:'#183C38',textAlign: "auto"}}>{uiText(isEnglish, "Explore techniques")}</Text>
      <View style={{flexDirection: "row",flexWrap:'wrap',gap:6}}>{[{id:'all',name:uiText(isEnglish, "All techniques"),color:'#176B56'},...TECHNIQUES].map(t=><Pressable key={t.id} accessibilityRole="button" accessibilityState={{selected:technique===t.id}} onPress={()=>setTechnique(t.id)} style={{backgroundColor:technique===t.id?'#176B56':'#FFF',borderRadius:14,borderWidth:1,borderColor:technique===t.id?'#176B56':'#E8E5D9',padding:10,minHeight:44,justifyContent:'center'}}><Text style={{color:technique===t.id?'#FFF':'#183C38',fontWeight:'700'}}>{isEnglish?englishText(t.name):uiText(false,t.name)}</Text></Pressable>)}</View>
      {visible.map(a=><ActivityCard key={`${grade}-${a.methodId}`} activity={a} index={TECHNIQUES.findIndex(t=>t.id===a.methodId)} lesson={`${model.title}: ${model.learningGoal}`} gradeId={grade} initiallyExpanded={technique!=='all'} onImage={(kind,url)=>update(a.methodId,kind,url)}/>)}
      <Text style={{color:'#657068',textAlign: "auto",fontSize:12,lineHeight:20}}>{uiText(isEnglish, "These activities are original and prepared in advance, based on the light box model and the educational topics mentioned. They aren’t copies of official textbooks or a complete curriculum. Image generation requires a server connection.")}</Text>
    </ScrollView>
  </ScreenContainer>;
}
