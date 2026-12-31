import React, { useMemo } from "react";
import { ScrollView, StyleSheet, Text, View, useWindowDimensions } from "react-native";

type Session = {
  id: string;
  game_id: string;
  score: number;
  stars: number;
  played_at: string;
};

type Props = {
  childName: string;
  sessions: Session[];
  weekStartsOn?: 0 | 1 | 6; // الأحد أو الاثنين أو السبت
};

const ARABIC_DAYS = ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];

function startOfWeek(date: Date, weekStartsOn: 0 | 1 | 6) {
  const result = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const daysBack = (result.getDay() - weekStartsOn + 7) % 7;
  result.setDate(result.getDate() - daysBack);
  result.setHours(0, 0, 0, 0);
  return result;
}

function formatDate(date: Date) {
  return new Intl.DateTimeFormat("ar", { day: "numeric", month: "short" }).format(date);
}

export function WeeklyProgressDashboard({ childName, sessions, weekStartsOn = 6 }: Props) {
  const { width } = useWindowDimensions();
  const compact = width < 520;
  const { weeklySessions, daysActive, stars, uniqueGames, rangeLabel } = useMemo(() => {
    const start = startOfWeek(new Date(), weekStartsOn);
    const end = new Date(start);
    end.setDate(end.getDate() + 7);
    const weekly = sessions.filter((session) => {
      const at = new Date(session.played_at);
      return at >= start && at < end;
    });
    const activeDays = new Set(weekly.map((session) => new Date(session.played_at).toDateString()));
    const games = new Set(weekly.map((session) => session.game_id));
    const lastDay = new Date(end);
    lastDay.setDate(lastDay.getDate() - 1);
    return {
      weeklySessions: weekly,
      daysActive: activeDays.size,
      stars: weekly.reduce((sum, session) => sum + session.stars, 0),
      uniqueGames: games.size,
      rangeLabel: `${formatDate(start)} – ${formatDate(lastDay)}`,
    };
  }, [sessions, weekStartsOn]);

  const tiles = [
    { label: "أيام النشاط", value: `${daysActive} / 7`, icon: "📅" },
    { label: "جولات اللعب", value: `${weeklySessions.length}`, icon: "🎮" },
    { label: "النجوم المكتسبة", value: `${stars}`, icon: "⭐" },
    { label: "ألعاب مختلفة", value: `${uniqueGames}`, icon: "✨" },
  ];

  return (
    <ScrollView contentContainerStyle={styles.page}>
      <View style={styles.header}>
        <Text style={styles.eyebrow}>ملخص النشاط</Text>
        <Text accessibilityRole="header" style={styles.title}>تقدّم {childName} هذا الأسبوع</Text>
        <Text style={styles.range}>{rangeLabel}</Text>
      </View>

      <View style={[styles.stats, compact && styles.statsCompact]}>
        {tiles.map((tile) => (
          <View key={tile.label} style={[styles.statCard, compact && styles.statCardCompact]}>
            <Text style={styles.icon}>{tile.icon}</Text>
            <Text style={styles.statValue}>{tile.value}</Text>
            <Text style={styles.statLabel}>{tile.label}</Text>
          </View>
        ))}
      </View>

      <View style={styles.section}>
        <Text accessibilityRole="header" style={styles.sectionTitle}>أيام الأسبوع</Text>
        <Text style={styles.helper}>كل دائرة ملوّنة تمثل يومًا لعب فيه {childName}.</Text>
        <View style={styles.daysRow}>
          {Array.from({ length: 7 }, (_, index) => {
            const dayIndex = (weekStartsOn + index) % 7;
            const dayDate = startOfWeek(new Date(), weekStartsOn);
            dayDate.setDate(dayDate.getDate() + index);
            const active = weeklySessions.some((session) => new Date(session.played_at).toDateString() === dayDate.toDateString());
            return (
              <View key={dayIndex} style={styles.dayItem}>
                <View style={[styles.dayDot, active && styles.dayDotActive]} />
                <Text style={styles.dayName}>{ARABIC_DAYS[dayIndex]}</Text>
              </View>
            );
          })}
        </View>
      </View>

      <View style={styles.section}>
        <Text accessibilityRole="header" style={styles.sectionTitle}>آخر الجولات هذا الأسبوع</Text>
        {weeklySessions.length === 0 ? (
          <View style={styles.empty}>
            <Text style={styles.emptyTitle}>لم تُسجّل جولات هذا الأسبوع بعد</Text>
            <Text style={styles.helper}>ابدأوا لعبة، وستظهر النجوم والتقدّم هنا.</Text>
          </View>
        ) : (
          weeklySessions.slice().sort((a, b) => b.played_at.localeCompare(a.played_at)).slice(0, 8).map((session) => (
            <View key={session.id} style={styles.sessionRow}>
              <View style={styles.sessionInfo}>
                <Text style={styles.sessionTitle}>{session.game_id}</Text>
                <Text style={styles.helper}>{new Intl.DateTimeFormat("ar", { weekday: "long", hour: "numeric", minute: "2-digit" }).format(new Date(session.played_at))}</Text>
              </View>
              <Text style={styles.sessionStars}>⭐ {session.stars}</Text>
            </View>
          ))
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { width: "100%", maxWidth: 960, alignSelf: "center", padding: 16, paddingBottom: 36, gap: 18, direction: "rtl" },
  header: { backgroundColor: "#e6f4eb", borderRadius: 22, padding: 20, borderWidth: 1, borderColor: "#c8e7d5" },
  eyebrow: { color: "#24725f", fontSize: 14, fontWeight: "700", textAlign: "right" },
  title: { color: "#173b34", fontSize: 24, fontWeight: "800", textAlign: "right", marginTop: 5 },
  range: { color: "#58716b", fontSize: 14, textAlign: "right", marginTop: 7 },
  stats: { flexDirection: "row-reverse", flexWrap: "wrap", gap: 10 },
  statsCompact: { gap: 8 },
  statCard: { flexGrow: 1, flexBasis: "22%", minWidth: 145, backgroundColor: "#fff", borderRadius: 18, padding: 16, borderWidth: 1, borderColor: "#e6e9e5", alignItems: "flex-end" },
  statCardCompact: { flexBasis: "46%", minWidth: 130, padding: 13 },
  icon: { fontSize: 22 },
  statValue: { color: "#176b58", fontSize: 25, fontWeight: "800", marginTop: 8 },
  statLabel: { color: "#43564f", fontSize: 13, textAlign: "right", marginTop: 3 },
  section: { backgroundColor: "#fff", borderRadius: 20, padding: 16, borderWidth: 1, borderColor: "#e6e9e5", gap: 12 },
  sectionTitle: { color: "#173b34", fontSize: 18, fontWeight: "800", textAlign: "right" },
  helper: { color: "#66746f", fontSize: 13, textAlign: "right" },
  daysRow: { flexDirection: "row-reverse", justifyContent: "space-between", gap: 4 },
  dayItem: { alignItems: "center", gap: 7, flex: 1 },
  dayDot: { width: 18, height: 18, borderRadius: 9, backgroundColor: "#e3e8e5", borderWidth: 2, borderColor: "#d2dbd6" },
  dayDotActive: { backgroundColor: "#23a17a", borderColor: "#17815f" },
  dayName: { color: "#56665f", fontSize: 10, textAlign: "center" },
  empty: { backgroundColor: "#f7faf8", borderRadius: 14, padding: 16, alignItems: "flex-end", gap: 6 },
  emptyTitle: { color: "#23463d", fontSize: 15, fontWeight: "700", textAlign: "right" },
  sessionRow: { flexDirection: "row-reverse", alignItems: "center", justifyContent: "space-between", borderTopWidth: 1, borderTopColor: "#eef0ed", paddingVertical: 11, gap: 12 },
  sessionInfo: { flex: 1, gap: 4, alignItems: "flex-end" },
  sessionTitle: { color: "#263f38", fontSize: 14, fontWeight: "700", textAlign: "right" },
  sessionStars: { color: "#7a5915", fontSize: 14, fontWeight: "700" },
});
