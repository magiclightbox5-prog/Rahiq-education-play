import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { ChildProfile } from '@/lib/supabase-progress';

export function ChildSelector({ children, selectedChildId, onSelect, isEnglish = false }: {
  children: ChildProfile[];
  selectedChildId: string | null;
  onSelect: (child: ChildProfile) => void;
  isEnglish?: boolean;
}) {
  if (!children.length) return <View style={styles.empty}><Text style={styles.emptyText}>{isEnglish ? 'Sign in and add a child profile to view progress.' : 'سجّل الدخول وأضف ملف طفل لعرض التقدم.'}</Text></View>;
  return <View style={styles.wrap}>
    <Text style={styles.label}>{isEnglish ? 'Choose a child' : 'اختَر الطفل'}</Text>
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
      {children.map(child => {
        const selected = child.id === selectedChildId;
        return <Pressable key={child.id} accessibilityRole="button" accessibilityState={{ selected }} onPress={() => onSelect(child)} style={[styles.item, selected && styles.selected]}>
          <Text style={styles.avatar}>🧒</Text>
          <Text numberOfLines={1} style={[styles.name, selected && styles.nameSelected]}>{child.display_name}</Text>
        </Pressable>;
      })}
    </ScrollView>
  </View>;
}

const styles = StyleSheet.create({
  wrap: { gap: 8, padding: 12, backgroundColor: '#FFFFFF', borderRadius: 18, borderWidth: 1, borderColor: '#E6E9E5' },
  label: { color: '#183C38', fontSize: 15, fontWeight: '800', textAlign: 'right' },
  row: { flexDirection: 'row-reverse', gap: 8 },
  item: { minWidth: 84, maxWidth: 130, alignItems: 'center', gap: 4, paddingHorizontal: 12, paddingVertical: 9, borderRadius: 14, borderWidth: 1, borderColor: '#E2E8E3', backgroundColor: '#F7F9F7' },
  selected: { backgroundColor: '#E6F4EB', borderColor: '#176B56' },
  avatar: { fontSize: 22 },
  name: { color: '#52665D', fontSize: 12, fontWeight: '700' },
  nameSelected: { color: '#176B56' },
  empty: { padding: 12, borderRadius: 14, backgroundColor: '#FFF8E8' },
  emptyText: { color: '#77551C', textAlign: 'right', fontSize: 12 },
});
