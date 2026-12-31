import { uiText } from "@/shared/ui-translations";
import { Platform } from "react-native";
import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useContext, useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { trpc } from '@/lib/trpc';

export type AppLanguage = 'ar' | 'en';
type LanguageContextValue = { language: AppLanguage; toggleLanguage: () => void; isEnglish: boolean; cloudSync: boolean; toggleCloudSync: () => void; syncMessage: string };
const KEY = 'rahiq-app-language-v1';
const CLOUD_KEY = 'rahiq-app-language-cloud-v1';
const LanguageContext = createContext<LanguageContextValue>({ language: 'en', toggleLanguage: () => {}, isEnglish: true, cloudSync: false, toggleCloudSync: () => {}, syncMessage: '' });
export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguage] = useState<AppLanguage>('en');
  useEffect(()=>{if(Platform.OS==="web"&&typeof document!=="undefined"){document.documentElement.lang=language;document.documentElement.dir=language==="ar"?"rtl":"ltr";document.title=language==="ar"?"رحيق التعليم — الصندوق الضوئي":"Rahiq Learning — Light Box";}},[language]);
  const [cloudSync, setCloudSync] = useState(false);
  const [syncMessage, setSyncMessage] = useState('');
  const cloud = trpc.languagePreference.get.useQuery(undefined, { enabled: cloudSync, retry: false, refetchOnWindowFocus: false });
  const saveCloud = trpc.languagePreference.set.useMutation();
  useEffect(() => { void Promise.all([AsyncStorage.getItem(KEY), AsyncStorage.getItem(CLOUD_KEY)]).then(([saved, cloudMode]) => { if (saved === 'en' || saved === 'ar') setLanguage(saved); if (cloudMode === 'true') setCloudSync(true); }).catch(() => {}); }, []);
  useEffect(() => { if (!cloudSync || !cloud.data) return; if (cloud.data.language !== language) setLanguage(cloud.data.language); }, [cloudSync, cloud.data?.language]);
  const toggleLanguage = () => { const next = language === 'ar' ? 'en' : 'ar'; setLanguage(next); void AsyncStorage.setItem(KEY, next).catch(() => {}); if (cloudSync) saveCloud.mutate({ language: next }, { onSuccess: () => setSyncMessage('Language saved to your account.'), onError: () => setSyncMessage('Cloud save failed. Your language remains on this device.') }); };
  const toggleCloudSync = () => {
    const next = !cloudSync;
    setCloudSync(next);
    void AsyncStorage.setItem(CLOUD_KEY, String(next)).catch(() => {});
    if (next) saveCloud.mutate({ language }, { onSuccess: () => { setSyncMessage('Cloud sync is on.'); void cloud.refetch(); }, onError: () => { setSyncMessage('Sign in to enable cloud sync; local storage is still active.'); setCloudSync(false); void AsyncStorage.setItem(CLOUD_KEY, 'false').catch(() => {}); } });
    else setSyncMessage('Language is saved on this device only.');
  };
  return <LanguageContext.Provider value={{ language, toggleLanguage, isEnglish: language === 'en', cloudSync, toggleCloudSync, syncMessage }}>{children}</LanguageContext.Provider>;
}
export const useLanguage = () => useContext(LanguageContext);
export function LanguageButton() {
  const { isEnglish, toggleLanguage, cloudSync, toggleCloudSync, syncMessage } = useLanguage();
  return <View style={{ alignItems: 'flex-end', gap: 5 }}><Pressable accessibilityRole="button" accessibilityLabel={isEnglish ? 'Switch to Arabic' : 'التبديل إلى الإنجليزية'} onPress={toggleLanguage} style={{ backgroundColor: '#FFFFFF', borderColor: '#D8E2DA', borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 8, minHeight: 38, justifyContent: 'center' }}><Text style={{ color: '#176B56', fontSize: 12, fontWeight: '800' }}>{isEnglish ? 'العربية' : 'English'}</Text></Pressable><Pressable accessibilityRole="switch" accessibilityState={{ checked: cloudSync }} onPress={toggleCloudSync} style={{ paddingHorizontal: 4, paddingVertical: 3 }}><Text style={{ color: '#637A70', fontSize: 10 }}>{uiText(isEnglish,cloudSync ? '☁ Cloud sync: ON' : '☁ Cloud sync: OFF')}</Text></Pressable>{syncMessage ? <Text accessibilityLiveRegion="polite" style={{ color: '#637A70', fontSize: 9, maxWidth: 190, textAlign: 'right' }}>{uiText(isEnglish,syncMessage)}</Text> : null}</View>;
}
export const ENGLISH_GAME_TITLES: Record<string, string> = {
  "size-compare":"Bigger and Smaller",opposites:"Opposites","picture-puzzle":"Picture Assembly","spot-differences":"Spot the Differences","daily-order":"Daily Activity Order",
  colors: 'Color World', shapes: 'Shape Treasure', dots: 'Glowing Dots', letters: 'Tuta’s Letters', 'letter-word': 'Words & Letters', numbers: 'Numbers', counting: 'Count with Tuta', animals: 'Animals', 'animal-sound': 'Animal Sounds', 'dino-puzzle': 'Dinosaur Puzzle', memory: 'Quick Memory', 'memory-sequence': 'Remember the Order', 'whats-missing': 'What’s Missing?', 'odd-one': 'Odd One Out', 'shadow-match': 'Match the Shadow', 'speed-match': 'Speed Match', 'fast-count': 'Quick Count', math: 'Little Math', sequence: 'Number Sequence', 'pattern-complete': 'Complete the Pattern',
};
export const ENGLISH_LEVELS: Record<number, string> = { 1: 'Beginner', 2: 'Skilled', 3: 'Intermediate', 4: 'Advanced', 5: 'Expert' };
