import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import React from "react";
import {
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import { useAuth } from "@/context/AuthContext";
import { useData } from "@/context/DataContext";
import { useColors } from "@/hooks/useColors";

function todayStr() {
  return new Date().toISOString().split("T")[0];
}

interface ActionCardProps {
  icon: string;
  title: string;
  description: string;
  color: string;
  onPress: () => void;
}

function ActionCard({ icon, title, description, color, onPress }: ActionCardProps) {
  const colors = useColors();
  return (
    <TouchableOpacity
      style={[styles.actionCard, { backgroundColor: colors.card }]}
      onPress={() => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        onPress();
      }}
      activeOpacity={0.85}
    >
      <View style={[styles.actionIcon, { backgroundColor: color }]}>
        <Feather name={icon as any} size={26} color="#fff" />
      </View>
      <Text style={[styles.actionTitle, { color: colors.text }]}>{title}</Text>
      <Text style={[styles.actionDesc, { color: colors.mutedForeground }]}>{description}</Text>
    </TouchableOpacity>
  );
}

export default function UserDashboard() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { currentUser, logout } = useAuth();
  const { records, purchases } = useData();

  const today = todayStr();
  const todayRec = records[today];
  const hasConsumptionToday = !!(todayRec && todayRec.consumption.length > 0 && todayRec.userId === currentUser?.id);
  const myPurchases = purchases.filter((p) => p.userId === currentUser?.id);
  const totalPurchasesToday = myPurchases.filter((p) => p.date === today).reduce((s, p) => s + p.total, 0);

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const botPad = Platform.OS === "web" ? 34 : insets.bottom;

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={{ paddingBottom: botPad + 20 }}
    >
      <View style={[styles.header, { backgroundColor: colors.user, paddingTop: topPad + 12 }]}>
        <View style={styles.headerTop}>
          <View>
            <Text style={styles.greeting}>Bonjour,</Text>
            <Text style={styles.userName}>{currentUser?.name}</Text>
          </View>
          <TouchableOpacity
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              logout();
              router.replace("/login");
            }}
            style={styles.logoutBtn}
          >
            <Feather name="log-out" size={20} color="#fff" />
          </TouchableOpacity>
        </View>
        <Text style={styles.devLabel}>Application développée par HICHAM BENAMAR</Text>
        <Text style={styles.todayDate}>{today}</Text>
      </View>

      <View style={styles.statusRow}>
        <View style={[styles.statusChip, { backgroundColor: hasConsumptionToday ? colors.success + "20" : colors.muted }]}>
          <Feather
            name={hasConsumptionToday ? "check-circle" : "clock"}
            size={14}
            color={hasConsumptionToday ? colors.success : colors.mutedForeground}
          />
          <Text style={[styles.statusText, { color: hasConsumptionToday ? colors.success : colors.mutedForeground }]}>
            {hasConsumptionToday ? "Consommation enregistrée" : "Consommation en attente"}
          </Text>
        </View>
        {totalPurchasesToday > 0 && (
          <View style={[styles.statusChip, { backgroundColor: colors.success + "20" }]}>
            <Feather name="shopping-bag" size={14} color={colors.success} />
            <Text style={[styles.statusText, { color: colors.success }]}>
              Achats : {totalPurchasesToday.toFixed(2)} DA
            </Text>
          </View>
        )}
      </View>

      <View style={styles.grid}>
        <ActionCard
          icon="clipboard"
          title="Consommation Quotidienne"
          description="Enregistrer les matières utilisées aujourd'hui"
          color={colors.secondary}
          onPress={() => router.push("/(user)/consumption")}
        />
        <ActionCard
          icon="shopping-bag"
          title="Enregistrer un Achat"
          description="Ajouter un achat de matières premières"
          color={colors.success}
          onPress={() => router.push("/(user)/purchases")}
        />
      </View>

      <View style={styles.historySection}>
        <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>MES ACHATS RÉCENTS</Text>
        {myPurchases.length === 0 && (
          <View style={[styles.emptyState, { backgroundColor: colors.card }]}>
            <Feather name="shopping-bag" size={32} color={colors.mutedForeground} />
            <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>Aucun achat enregistré</Text>
          </View>
        )}
        {myPurchases
          .slice()
          .reverse()
          .slice(0, 5)
          .map((p) => (
            <View key={p.id} style={[styles.purchaseRow, { backgroundColor: colors.card }]}>
              <View style={[styles.purchaseIcon, { backgroundColor: colors.success + "20" }]}>
                <Feather name="shopping-bag" size={16} color={colors.success} />
              </View>
              <View style={styles.purchaseInfo}>
                <Text style={[styles.purchaseDate, { color: colors.text }]}>{p.date}</Text>
                <Text style={[styles.purchaseItems, { color: colors.mutedForeground }]}>
                  {p.items.length} article(s)
                </Text>
              </View>
              <Text style={[styles.purchaseTotal, { color: colors.success }]}>{p.total.toFixed(2)} DA</Text>
            </View>
          ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  headerTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 6,
  },
  greeting: { color: "rgba(255,255,255,0.75)", fontSize: 14, fontFamily: "Inter_400Regular" },
  userName: { color: "#fff", fontSize: 22, fontFamily: "Inter_700Bold" },
  logoutBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: "rgba(255,255,255,0.15)", alignItems: "center", justifyContent: "center" },
  devLabel: { color: "rgba(255,255,255,0.6)", fontSize: 11, fontFamily: "Inter_400Regular", marginBottom: 4 },
  todayDate: { color: "rgba(255,255,255,0.8)", fontSize: 13, fontFamily: "Inter_500Medium" },
  statusRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, paddingHorizontal: 16, paddingTop: 14 },
  statusChip: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20 },
  statusText: { fontSize: 12, fontFamily: "Inter_500Medium" },
  grid: { flexDirection: "row", flexWrap: "wrap", padding: 16, gap: 12 },
  actionCard: { width: "47%", borderRadius: 16, padding: 16, alignItems: "center", gap: 10, shadowOpacity: 0.05, shadowRadius: 6, elevation: 2 },
  actionIcon: { width: 60, height: 60, borderRadius: 18, alignItems: "center", justifyContent: "center" },
  actionTitle: { fontSize: 14, fontFamily: "Inter_600SemiBold", textAlign: "center" },
  actionDesc: { fontSize: 11, fontFamily: "Inter_400Regular", textAlign: "center" },
  historySection: { paddingHorizontal: 16, gap: 8 },
  sectionLabel: { fontSize: 11, fontFamily: "Inter_600SemiBold", letterSpacing: 1 },
  emptyState: { borderRadius: 14, padding: 24, alignItems: "center", gap: 8 },
  emptyText: { fontSize: 13, fontFamily: "Inter_400Regular" },
  purchaseRow: { flexDirection: "row", alignItems: "center", padding: 12, borderRadius: 12, gap: 12, shadowOpacity: 0.04, shadowRadius: 4, elevation: 1 },
  purchaseIcon: { width: 36, height: 36, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  purchaseInfo: { flex: 1 },
  purchaseDate: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  purchaseItems: { fontSize: 12, fontFamily: "Inter_400Regular" },
  purchaseTotal: { fontSize: 14, fontFamily: "Inter_700Bold" },
});
