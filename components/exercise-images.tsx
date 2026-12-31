import { englishText } from "@/shared/english-games";
import { uiText } from '@/shared/ui-translations';
import { useLanguage } from '@/lib/language';
import { useState } from 'react';
import { ActivityIndicator, Image, Pressable, Text, View } from 'react-native';
import { getApiBaseUrl } from '@/constants/oauth';
import { trpc } from '@/lib/trpc';
import { IMAGE_KINDS, IMAGE_LABELS, TECHNIQUE_IDS, type GeneratedActivity, type ImageKind, type TechniqueId } from '@/shared/learning';

export function imageUri(path: string) { return path.startsWith('/manus-storage/generated/') ? `${getApiBaseUrl()}${path}` : undefined; }
export function ExercisePicture({ path, label }: { path: string; label: string }) {
  const {isEnglish}=useLanguage();
  const [failed, setFailed] = useState(false);
  const uri = imageUri(path);
  return !uri || failed ? <Text style={{ textAlign: 'center', color: '#9D6237' }}>{uiText(isEnglish, "Couldn’t load the image. Check your connection.")}</Text> : <Image accessibilityLabel={label} source={{ uri }} resizeMode="contain" onError={() => setFailed(true)} style={{ width: '100%', height: 260, backgroundColor: '#FFF', borderRadius: 12 }} />;
}
export function ExerciseImages({ activity, lesson, gradeId, onImage }: { activity: GeneratedActivity; lesson: string; gradeId: string; onImage?: (kind: ImageKind, url: string) => void }) {
  const {isEnglish}=useLanguage();
  const generation = trpc.learning.generateExerciseImage.useMutation();
  const [notice, setNotice] = useState('');
  const [active, setActive] = useState<ImageKind | null>(null);
  const plan = activity.visualPlan;
  if (!plan || !TECHNIQUE_IDS.includes(activity.methodId as TechniqueId)) return <Text style={{ color: '#758077', textAlign: "auto", marginTop: 12 }}>{uiText(isEnglish, "To add images related to this technique, regenerate the activity from the original lesson.")}</Text>;
  const create = async (kind: ImageKind) => {
    if (!onImage || active) return;
    setNotice(''); setActive(kind);
    try {
      const result = await generation.mutateAsync({ lesson, gradeId, methodId: activity.methodId as TechniqueId, title: activity.title, visualPlan: plan, kind });
      onImage(result.kind, result.url);
    } catch (error) { setNotice("Couldn’t generate the image."); }
    finally { setActive(null); }
  };
  return <View style={{ backgroundColor: '#F3F7F2', borderRadius: 16, padding: 12, marginTop: 14, gap: 10 }}>
    <Text style={{ fontSize: 16, fontWeight: '800', color: '#176B56', textAlign: "auto" }}>{uiText(isEnglish, "Exercise Photo Studio")}</Text>
    <Text style={{ color: '#52695E', textAlign: "auto", lineHeight: 19, fontSize: 12 }}>{uiText(isEnglish, "Images are generated on demand from a shared visual plan. Check that the pieces, quantities, and sizes match before printing or showing them to your child.")}</Text>
    {IMAGE_KINDS.map(kind => <View key={kind} style={{ backgroundColor: '#FFF', padding: 10, borderRadius: 12, gap: 8 }}>
      <Text style={{ color: '#183C38', fontWeight: '800', textAlign: "auto" }}>{isEnglish?englishText(IMAGE_LABELS[kind]):IMAGE_LABELS[kind]}</Text>
      <Text style={{ color: '#52695E', fontSize: 12, textAlign: "auto" }}>{plan[kind]}</Text>
      {activity.images?.[kind] ? <ExercisePicture key={activity.images[kind]} path={activity.images[kind]!} label={isEnglish?englishText(IMAGE_LABELS[kind]):IMAGE_LABELS[kind]} /> : null}
      {onImage && <Pressable accessibilityRole="button" disabled={active !== null} onPress={() => void create(kind)} style={{ backgroundColor: '#176B56', opacity: active && active !== kind ? 0.45 : 1, minHeight: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center' }}>
        {active === kind ? <ActivityIndicator color="#FFF"/> : <Text style={{ color: '#FFF', fontWeight: '800' }}>{activity.images?.[kind] ? uiText(isEnglish, "Regenerate image") : uiText(isEnglish, "Generate image")}</Text>}
      </Pressable>}
    </View>)}
    {notice ? <Text accessibilityLiveRegion="polite" style={{ color: '#9D6237', textAlign: "auto" }}>{uiText(isEnglish,notice)}</Text> : null}
  </View>;
}
