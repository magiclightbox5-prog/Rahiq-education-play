import React, { useCallback, useEffect, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { ActivityIndicator, Pressable, Switch, Text, TextInput, View } from 'react-native';
import { supabase } from '@/lib/supabase';
import { getSyncConsent, listChildProfiles, loadChildSessions, setActiveChildId, setSyncConsent, type ChildProfile, type CloudGameSession } from '@/lib/supabase-progress';
import { ChildSelector } from '@/components/child-selector';
import { WeeklyProgressDashboard } from '@/components/weekly-progress-dashboard';

const ink = '#183C38';
const green = '#176B56';

export function SupabaseProgressPanel({ isEnglish = false }: { isEnglish?: boolean }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [children, setChildren] = useState<ChildProfile[]>([]);
  const [selected, setSelected] = useState<ChildProfile | null>(null);
  const [sessions, setSessions] = useState<CloudGameSession[]>([]);
  const [name, setName] = useState('');
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const selectedId = selected?.id;

  const refresh = useCallback(async () => {
    if (!supabase || !(await getSyncConsent())) return;
    const list = await listChildProfiles();
    setChildren(list);
    const next = selectedId ? list.find(c => c.id === selectedId) ?? list[0] : list[0];
    setSelected(next ?? null);
    if (next) {
      await setActiveChildId(next.id);
      const start = new Date();
      start.setHours(0, 0, 0, 0);
      start.setDate(start.getDate() - ((start.getDay() + 1) % 7));
      setSessions(await loadChildSessions(next.id, start.toISOString()));
    } else {
      setSessions([]);
    }
  }, [selectedId]);

  useEffect(() => {
    let alive = true;
    void getSyncConsent().then(value => { if (alive) setConsent(value); });
    if (consent) void refresh().catch(() => setMessage(isEnglish ? 'Could not load cloud progress.' : 'تعذّر تحميل التقدم السحابي.'));
    return () => { alive = false; };
  }, [consent, isEnglish, refresh]);

  useFocusEffect(useCallback(() => {
    if (consent) void refresh().catch(() => setMessage(isEnglish ? 'Could not load cloud progress.' : 'تعذّر تحميل التقدم السحابي.'));
  }, [consent, isEnglish, refresh]));

  const signIn = async (createAccount: boolean) => {
    if (!supabase) { setMessage(isEnglish ? 'Add the Supabase environment variables first.' : 'أضف متغيرات Supabase أولًا.'); return; }
    setBusy(true); setMessage('');
    const result = createAccount
      ? await supabase.auth.signUp({ email: email.trim(), password })
      : await supabase.auth.signInWithPassword({ email: email.trim(), password });
    setBusy(false);
    if (result.error) { setMessage(result.error.message); return; }
    setMessage(createAccount ? (isEnglish ? 'Check your email to confirm the account.' : 'تحقق من البريد لتأكيد الحساب.') : (isEnglish ? 'Signed in.' : 'تم تسجيل الدخول.'));
    if (!createAccount && consent) void refresh();
  };

  const addChild = async () => {
    if (!supabase || !name.trim()) return;
    setBusy(true);
    const { data: auth } = await supabase.auth.getUser();
    const { error } = await supabase.from('children').insert({ guardian_id: auth.user?.id, display_name: name.trim() });
    setBusy(false);
    if (error) { setMessage(error.message); return; }
    setName(''); await refresh();
  };

  const toggleConsent = async (value: boolean) => {
    await setSyncConsent(value); setConsent(value);
    if (!value) { setSessions([]); setChildren([]); setSelected(null); setMessage(isEnglish ? 'Cloud sync is off; local progress remains on this device.' : 'المزامنة متوقفة؛ يبقى التقدم المحلي على هذا الجهاز.'); }
    else setMessage(isEnglish ? 'Cloud sync enabled by parent.' : 'فعّل وليّ الأمر المزامنة السحابية.');
  };

  return <View style={{ gap: 12, marginBottom: 18 }}>
    <View style={{ padding: 14, backgroundColor: '#FFF8E8', borderRadius: 18, gap: 10 }}>
      <Text style={{ color: ink, fontSize: 18, fontWeight: '900', textAlign: 'right' }}>{isEnglish ? 'Weekly progress' : 'التقدم الأسبوعي'}</Text>
      <View style={{ flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'space-between' }}>
        <Text style={{ color: ink, fontWeight: '700', textAlign: 'right', flex: 1 }}>{isEnglish ? 'Parent-approved cloud sync' : 'مزامنة سحابية بموافقة وليّ الأمر'}</Text>
        <Switch value={consent} onValueChange={toggleConsent} accessibilityLabel={isEnglish ? 'Enable cloud sync' : 'تفعيل المزامنة السحابية'} />
      </View>
      {!supabase ? <Text style={{ color: '#805B24', textAlign: 'right' }}>{isEnglish ? 'Supabase is not configured yet.' : 'لم تُضبط بيانات Supabase بعد.'}</Text> : null}
      {consent && supabase ? <>
        <TextInput value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" placeholder={isEnglish ? 'Parent email' : 'بريد وليّ الأمر'} style={{ backgroundColor: '#FFF', borderRadius: 10, padding: 11, textAlign: 'right' }} />
        <TextInput value={password} onChangeText={setPassword} secureTextEntry placeholder={isEnglish ? 'Password' : 'كلمة المرور'} style={{ backgroundColor: '#FFF', borderRadius: 10, padding: 11, textAlign: 'right' }} />
        <View style={{ flexDirection: 'row-reverse', gap: 8 }}>
          <Pressable disabled={busy} onPress={() => void signIn(false)} style={{ backgroundColor: green, padding: 11, borderRadius: 10 }}><Text style={{ color: '#FFF', fontWeight: '800' }}>{isEnglish ? 'Sign in' : 'دخول'}</Text></Pressable>
          <Pressable disabled={busy} onPress={() => void signIn(true)} style={{ backgroundColor: '#E6F4EB', padding: 11, borderRadius: 10 }}><Text style={{ color: green, fontWeight: '800' }}>{isEnglish ? 'Create parent account' : 'إنشاء حساب وليّ أمر'}</Text></Pressable>
        </View>
        {busy ? <ActivityIndicator color={green} /> : null}
        {children.length > 0 ? <ChildSelector children={children} selectedChildId={selectedId ?? null} isEnglish={isEnglish} onSelect={child => { setSelected(child); void setActiveChildId(child.id); }} /> : null}
        <View style={{ flexDirection: 'row-reverse', gap: 8 }}>
          <TextInput value={name} onChangeText={setName} placeholder={isEnglish ? 'Child profile name' : 'اسم ملف الطفل'} style={{ flex: 1, backgroundColor: '#FFF', borderRadius: 10, padding: 11, textAlign: 'right' }} />
          <Pressable onPress={() => void addChild()} disabled={busy || !name.trim()} style={{ backgroundColor: green, padding: 11, borderRadius: 10, justifyContent: 'center' }}><Text style={{ color: '#FFF', fontWeight: '800' }}>{isEnglish ? 'Add' : 'إضافة'}</Text></Pressable>
        </View>
        {selected ? <WeeklyProgressDashboard childName={selected.display_name} sessions={sessions} /> : null}
      </> : null}
      {message ? <Text accessibilityLiveRegion="polite" style={{ color: '#53665B', textAlign: 'right', fontSize: 12 }}>{message}</Text> : null}
    </View>
  </View>;
}
