import { uiText } from '@/shared/ui-translations';
import { useLanguage } from '@/lib/language';
import { useState } from 'react';
import { Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { MaterialCommunityIcons as Icon } from "@/components/app-icon";
import { ScreenContainer } from '@/components/screen-container';
import { TutaMascot } from '@/components/tuta-mascot';
import { ExercisePicture } from '@/components/exercise-images';
import type { GeneratedActivity } from '@/shared/learning';

const ink = '#183C38';
const green = '#176B56';
export function ActivityPlay({ activity, visible, close }: { activity: GeneratedActivity; visible: boolean; close: () => void }) {
  const {isEnglish}=useLanguage();
  // The teacher must explicitly review the activity before presenting it.
  const [approved, setApproved] = useState(false);
  const [step, setStep] = useState(0);
  const steps = activity.phases ? [activity.phases.watch, activity.phases.apply, ...activity.steps] : activity.steps;
  const total = steps.length;
  const question = step === total;
  const finished = step > total;
  const exit = () => { setApproved(false); setStep(0); close(); };
  return <Modal visible={visible} animationType="slide" onRequestClose={exit} presentationStyle="fullScreen">
    <ScreenContainer edges={['top', 'bottom', 'left', 'right']} containerClassName="bg-[#FFF9ED]" safeAreaClassName="bg-[#FFF9ED]">
      <ScrollView contentContainerStyle={{ width: '100%', maxWidth: 620, alignSelf: 'center', padding: 20, gap: 18 }}>
        <Pressable accessibilityRole="button" onPress={exit} style={{ flexDirection: "row", alignItems: 'center', gap: 8, minHeight: 48 }}><Icon name="close-circle-outline" size={25} color={green}/><Text style={{ color: green, fontSize: 16, fontWeight: '800' }}>{uiText(isEnglish, "Close activity")}</Text></Pressable>
        <Text accessibilityRole="header" style={{ fontSize: 25, color: ink, fontWeight: '900', textAlign: "auto" }}>{activity.title}</Text>
        {!approved ? <>
          <View style={{ backgroundColor: '#FFF0CF', borderRadius: 24, padding: 18, gap: 12 }}>
            <Text style={{ fontSize: 21, color: ink, fontWeight: '900', textAlign: "auto" }}>{uiText(isEnglish, "Teacher or parent review")}</Text>
            <Text style={{ color: ink, fontSize: 16, textAlign: "auto", lineHeight: 25 }}>{uiText(isEnglish, "This activity is a learning suggestion. Review all steps and materials to make sure they’re age-appropriate before presenting them. Supervise children when they use lights and tools, and never shine a light into anyone’s eyes.")}</Text>
            <Text style={{ color: ink, fontSize: 16, fontWeight: '800', textAlign: "auto" }}>{uiText(isEnglish,"Materials")}: {activity.materials.join(',')}</Text>
            {[...steps, ...(activity.phases ? [activity.phases.verify] : [])].map((text, i) => <Text key={i} style={{ color: ink, fontSize: 15, lineHeight: 24, textAlign: "auto" }}>{i + 1}. {text}</Text>)}
            <Text style={{ color: ink, fontSize: 15, lineHeight: 24, textAlign: "auto" }}>{"" + uiText(isEnglish, "Check question:") + " "}{activity.checkQuestion}</Text>
            {activity.images && Object.entries(activity.images).map(([kind, path]) => path ? <View key={kind}><Text style={{ textAlign: "auto", fontWeight: '700', color: ink }}>{kind === 'solution' ? uiText(isEnglish, "Completed form") : kind === 'pieces' ? uiText(isEnglish, "Building blocks") : uiText(isEnglish, "Exercise")}</Text><ExercisePicture path={path} label={kind==="solution"?uiText(isEnglish,"Completed form"):kind==="pieces"?uiText(isEnglish,"Building blocks"):uiText(isEnglish,"Exercise")}/></View> : null)}
            <Text style={{ color: ink, fontSize: 15, lineHeight: 24, textAlign: "auto" }}>{"" + uiText(isEnglish, "Age adaptation:") + " "}{activity.ageAdaptation}</Text>
          </View>
          <BigButton label={uiText(isEnglish, "I’ve reviewed the activity, let’s get started together.")} onPress={() => setApproved(true)}/>
        </> : <>
          <View style={{ flexDirection: "row", gap: 6 }}>{Array.from({ length: total + 1 }, (_, i) => <View key={i} style={{ flex: 1, height: 10, borderRadius: 6, backgroundColor: i < step ? green : i === step ? '#F1BC48' : '#E2E7DD' }}/>)}</View>
          <View style={{ backgroundColor: '#FFFFFF', borderRadius: 28, padding: 24, alignItems: 'center', gap: 16 }}>
            <TutaMascot size={85} animated motion="explain" />
            <Text style={{ color: green, fontSize: 16, fontWeight: '900' }}>{finished ? uiText(isEnglish, "You finished the activity!") : question ? uiText(isEnglish, "Let’s think together!") : uiText(isEnglish,`Step ${step+1} of ${total}`,`الخطوة ${step+1} من ${total}`)}</Text>
            <Text style={{ color: ink, fontSize: 24, lineHeight: 38, textAlign: 'center', fontWeight: '700' }}>{finished ? uiText(isEnglish, "Great job trying and exploring!") : question ? activity.checkQuestion : steps[step]}</Text>
            {!finished && !question && step === 0 && activity.phases && activity.images?.solution && <ExercisePicture path={activity.images.solution} label={uiText(isEnglish, "Observation Form")}/>}
            {!finished && !question && (!activity.phases || step > 0) && activity.images?.exercise && <ExercisePicture path={activity.images.exercise} label={uiText(isEnglish, "Missing exercise")}/>}
            {finished && activity.phases && <Text style={{ color: ink, fontSize: 16, textAlign: 'center', lineHeight: 26 }}>{activity.phases.verify}</Text>}
            {finished && activity.images?.solution && <ExercisePicture path={activity.images.solution} label={uiText(isEnglish, "Comparison Chart")}/>}
            {!finished && !question && activity.phases && step === 1 && activity.images?.pieces && <ExercisePicture path={activity.images.pieces} label={uiText(isEnglish, "Building blocks")}/>}
            {question && <Text style={{ color: '#52695E', fontSize: 15, textAlign: 'center', lineHeight: 24 }}>{uiText(isEnglish, "Discuss your answer with your teacher or parent.")}</Text>}
          </View>
          {finished ? <><BigButton label={uiText(isEnglish, "Try again.")} onPress={() => setStep(0)}/><BigButton label={uiText(isEnglish, "Back to activities")} onPress={exit} secondary/></> : <>
            <BigButton label={question ? uiText(isEnglish, "We’ve finished our discussion.") : uiText(isEnglish, "You completed this step!")} onPress={() => setStep(prev => Math.min(total + 1, prev + 1))}/>
            {step > 0 && <BigButton label={uiText(isEnglish, "Previous step")} onPress={() => setStep(prev => Math.max(0, prev - 1))} secondary/>}
          </>}
        </>}
      </ScrollView>
    </ScreenContainer>
  </Modal>;
}
function BigButton({ label, onPress, secondary = false }: { label: string; onPress: () => void; secondary?: boolean }) {
  return <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => ({ minHeight: 55, borderRadius: 18, backgroundColor: secondary ? '#E0F0E4' : green, padding: 13, justifyContent: 'center', opacity: pressed ? 0.8 : 1 })}><Text style={{ color: secondary ? green : '#FFF', fontSize: 18, fontWeight: '900', textAlign: 'center' }}>{label}</Text></Pressable>;
}
