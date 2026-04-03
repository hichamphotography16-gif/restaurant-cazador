import { Feather } from "@expo/vector-icons";
import React, { useMemo, useState } from "react";
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import { useAuth } from "@/context/AuthContext";
import { useData } from "@/context/DataContext";
import { useColors } from "@/hooks/useColors";

export default function ActivityScreen() {
  const colors = useColors();
  const { users } = useAuth();
  const { records, purchases } = useData();
  const [selectedUser, setSelectedUser] = useState<string | null>(null);

  const normalUsers = users.filter((u) => u.role === "user");

  const userActivity = useMemo(() => {
    return normalUsers.map((user) => {
      const userRecords = Object.entries(records).filter(([, r]) => r.userId === user.id);
      const userPurchases = purchases.filter((p) => p.userId === user.id);
      const totalConsumption = userRecords.reduce((s, [, r]) => s + r.consumption.reduce((cs, c) => cs + c.cout, 0), 0);
      const totalPurchases = userPurchases.reduce((s, p) => s + p.total, 0);
      return {
        user,
        recordCount: userRecords.length,
        purchaseCount: userPurchases.length,
        totalConsumption,
        totalPurchases,
        lastActivity: userRecords.length > 0 ? userRecords.map(([d]) => d).sort().reverse()[0] : null,
        records: userRecords,
        purchases: userPurchases,
      };
    });
  }, [normalUsers, records, purchases]);

  const selected = selectedUser ? userActivity.find((ua) => ua.user.id === selectedUser) : null;

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.background }}>
      <View style={[styles.headerBar, { backgroundColor: colors.primary }]}>
        <Text style={styles.headerText}>Rapport d'activité des utilisateurs</Text>
      </View>

      <View style={styles.content}>
        {normalUsers.length === 0 && (
          <View style={[styles.emptyState, { backgroundColor: colors.card }]}>
            <Feather name="users" size={36} color={colors.mutedForeground} />
            <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>Aucun utilisateur</Text>
          </View>
        )}

        {userActivity.map(({ user, recordCount, purchaseCount, totalConsumption, totalPurchases, lastActivity }) => (
          <TouchableOpacity
            key={user.id}
            style={[
              styles.userCard,
              { backgroundColor: colors.card },
              selectedUser === user.id && { borderColor: colors.primary, borderWidth: 2 },
            ]}
            onPress={() => setSelectedUser(selectedUser === user.id ? null : user.id)}
            activeOpacity={0.85}
          >
            <View style={[styles.userAvatar, { backgroundColor: colors.user }]}>
              <Feather name="user" size={20} color="#fff" />
            </View>
            <View style={styles.userInfo}>
              <Text style={[styles.userName, { color: colors.text }]}>{user.name}</Text>
              {lastActivity && (
                <Text style={[styles.lastActivity, { color: colors.mutedForeground }]}>
                  Dernière activité : {lastActivity}
                </Text>
              )}
            </View>
            <View style={styles.userStats}>
              <View style={styles.statChip}>
                <Feather name="clipboard" size={12} color={colors.secondary} />
                <Text style={[styles.statNum, { color: colors.secondary }]}>{recordCount}</Text>
              </View>
              <View style={styles.statChip}>
                <Feather name="shopping-bag" size={12} color={colors.success} />
                <Text style={[styles.statNum, { color: colors.success }]}>{purchaseCount}</Text>
              </View>
            </View>
          </TouchableOpacity>
        ))}

        {selected && (
          <View style={[styles.detailCard, { backgroundColor: colors.card }]}>
            <Text style={[styles.detailTitle, { color: colors.text }]}>
              Activité de {selected.user.name}
            </Text>

            <View style={styles.detailRow}>
              <Text style={[styles.detailLabel, { color: colors.mutedForeground }]}>Consommations enregistrées</Text>
              <Text style={[styles.detailValue, { color: colors.text }]}>{selected.recordCount}</Text>
            </View>
            <View style={styles.detailRow}>
              <Text style={[styles.detailLabel, { color: colors.mutedForeground }]}>Total consommation</Text>
              <Text style={[styles.detailValue, { color: colors.warning }]}>{selected.totalConsumption.toFixed(2)} DA</Text>
            </View>
            <View style={styles.detailRow}>
              <Text style={[styles.detailLabel, { color: colors.mutedForeground }]}>Achats enregistrés</Text>
              <Text style={[styles.detailValue, { color: colors.text }]}>{selected.purchaseCount}</Text>
            </View>
            <View style={styles.detailRow}>
              <Text style={[styles.detailLabel, { color: colors.mutedForeground }]}>Total achats</Text>
              <Text style={[styles.detailValue, { color: colors.success }]}>{selected.totalPurchases.toFixed(2)} DA</Text>
            </View>

            {selected.records.length > 0 && (
              <>
                <Text style={[styles.subTitle, { color: colors.mutedForeground }]}>CONSOMMATIONS</Text>
                {selected.records.slice(0, 5).map(([date, rec]) => (
                  <View key={date} style={[styles.activityItem, { borderLeftColor: colors.warning }]}>
                    <Text style={[styles.activityDate, { color: colors.text }]}>{date}</Text>
                    <Text style={[styles.activityDetail, { color: colors.mutedForeground }]}>
                      {rec.consumption.length} article(s) — {rec.consumption.reduce((s, c) => s + c.cout, 0).toFixed(2)} DA
                    </Text>
                  </View>
                ))}
              </>
            )}

            {selected.purchases.length > 0 && (
              <>
                <Text style={[styles.subTitle, { color: colors.mutedForeground }]}>ACHATS</Text>
                {selected.purchases.slice(0, 5).map((p) => (
                  <View key={p.id} style={[styles.activityItem, { borderLeftColor: colors.success }]}>
                    <Text style={[styles.activityDate, { color: colors.text }]}>{p.date}</Text>
                    <Text style={[styles.activityDetail, { color: colors.mutedForeground }]}>
                      {p.items.length} article(s) — {p.total.toFixed(2)} DA
                    </Text>
                  </View>
                ))}
              </>
            )}
          </View>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  headerBar: { paddingHorizontal: 16, paddingVertical: 12 },
  headerText: { color: "#fff", fontSize: 13, fontFamily: "Inter_500Medium" },
  content: { padding: 16, gap: 10 },
  emptyState: { borderRadius: 14, padding: 32, alignItems: "center", gap: 10 },
  emptyText: { fontSize: 14, fontFamily: "Inter_400Regular" },
  userCard: { flexDirection: "row", alignItems: "center", padding: 14, borderRadius: 14, gap: 12, shadowOpacity: 0.04, shadowRadius: 4, elevation: 1 },
  userAvatar: { width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center" },
  userInfo: { flex: 1 },
  userName: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  lastActivity: { fontSize: 11, fontFamily: "Inter_400Regular", marginTop: 2 },
  userStats: { gap: 4 },
  statChip: { flexDirection: "row", alignItems: "center", gap: 4 },
  statNum: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  detailCard: { borderRadius: 14, padding: 16, shadowOpacity: 0.04, shadowRadius: 4, elevation: 1, gap: 8 },
  detailTitle: { fontSize: 16, fontFamily: "Inter_700Bold", marginBottom: 4 },
  detailRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  detailLabel: { fontSize: 13, fontFamily: "Inter_400Regular" },
  detailValue: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  subTitle: { fontSize: 11, fontFamily: "Inter_600SemiBold", letterSpacing: 1, marginTop: 8 },
  activityItem: { borderLeftWidth: 3, paddingLeft: 10, paddingVertical: 4 },
  activityDate: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  activityDetail: { fontSize: 12, fontFamily: "Inter_400Regular" },
});
