import { Feather } from "@expo/vector-icons";
import React, { useMemo, useState } from "react";
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import { useData } from "@/context/DataContext";
import { useColors } from "@/hooks/useColors";

type Period = "day" | "week" | "month";

function calcProfit(rec: any): { revenue: number; expenses: number; consumption: number; profit: number } {
  const conso = (rec.consumption || []).reduce((s: number, c: any) => s + (c.cout || 0), 0);
  const exp = Object.entries(rec.expenses || {})
    .filter(([k]) => k !== "autres_description")
    .reduce((s: number, [, v]) => s + (typeof v === "number" ? v : 0), 0);
  const revenue = rec.revenue || 0;
  return { revenue, expenses: exp, consumption: conso, profit: revenue - conso - exp };
}

export default function ReportsScreen() {
  const colors = useColors();
  const { records } = useData();
  const [period, setPeriod] = useState<Period>("day");

  const today = new Date().toISOString().split("T")[0];

  const filteredDates = useMemo(() => {
    const allDates = Object.keys(records).sort().reverse();
    if (period === "day") return allDates.slice(0, 1);
    if (period === "week") {
      const cutoff = new Date();
      cutoff.setDate(cutoff.getDate() - 7);
      return allDates.filter((d) => d >= cutoff.toISOString().split("T")[0]);
    }
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - 30);
    return allDates.filter((d) => d >= cutoff.toISOString().split("T")[0]);
  }, [records, period]);

  const totals = useMemo(() => {
    return filteredDates.reduce(
      (acc, date) => {
        const r = calcProfit(records[date]);
        acc.revenue += r.revenue;
        acc.expenses += r.expenses;
        acc.consumption += r.consumption;
        acc.profit += r.profit;
        return acc;
      },
      { revenue: 0, expenses: 0, consumption: 0, profit: 0 }
    );
  }, [filteredDates, records]);

  const periodLabels: Record<Period, string> = {
    day: "Aujourd'hui",
    week: "7 derniers jours",
    month: "30 derniers jours",
  };

  const SummaryCard = ({ label, value, color }: { label: string; value: number; color: string }) => (
    <View style={[styles.summaryCard, { backgroundColor: colors.card }]}>
      <Text style={[styles.summaryValue, { color }]}>{value.toFixed(2)}</Text>
      <Text style={[styles.summaryLabel, { color: colors.mutedForeground }]}>{label} (DA)</Text>
    </View>
  );

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.background }}>
      <View style={[styles.periodRow, { backgroundColor: colors.card }]}>
        {(["day", "week", "month"] as Period[]).map((p) => (
          <TouchableOpacity
            key={p}
            style={[styles.periodBtn, period === p && { backgroundColor: colors.primary }]}
            onPress={() => setPeriod(p)}
          >
            <Text style={[styles.periodText, { color: period === p ? "#fff" : colors.mutedForeground }]}>
              {periodLabels[p]}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <View style={styles.summaryGrid}>
        <SummaryCard label="Revenu" value={totals.revenue} color={colors.secondary} />
        <SummaryCard label="Consommation" value={totals.consumption} color={colors.warning} />
        <SummaryCard label="Dépenses" value={totals.expenses} color={colors.destructive} />
        <SummaryCard label="Bénéfice net" value={totals.profit} color={totals.profit >= 0 ? colors.success : colors.destructive} />
      </View>

      <View style={styles.detailSection}>
        <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>DÉTAIL PAR JOUR</Text>

        {filteredDates.length === 0 && (
          <View style={[styles.emptyState, { backgroundColor: colors.card }]}>
            <Feather name="calendar" size={36} color={colors.mutedForeground} />
            <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>Aucun enregistrement</Text>
          </View>
        )}

        {filteredDates.map((date) => {
          const rec = records[date];
          const r = calcProfit(rec);
          return (
            <View key={date} style={[styles.dayCard, { backgroundColor: colors.card }]}>
              <View style={styles.dayHeader}>
                <Text style={[styles.dayDate, { color: colors.text }]}>{date}</Text>
                <Text style={[styles.dayProfit, { color: r.profit >= 0 ? colors.success : colors.destructive }]}>
                  {r.profit >= 0 ? "+" : ""}{r.profit.toFixed(2)} DA
                </Text>
              </View>
              <View style={styles.dayDetails}>
                <View style={styles.dayDetail}>
                  <Text style={[styles.detailLabel, { color: colors.mutedForeground }]}>Revenu</Text>
                  <Text style={[styles.detailValue, { color: colors.secondary }]}>{r.revenue.toFixed(2)} DA</Text>
                </View>
                <View style={styles.dayDetail}>
                  <Text style={[styles.detailLabel, { color: colors.mutedForeground }]}>Conso.</Text>
                  <Text style={[styles.detailValue, { color: colors.warning }]}>{r.consumption.toFixed(2)} DA</Text>
                </View>
                <View style={styles.dayDetail}>
                  <Text style={[styles.detailLabel, { color: colors.mutedForeground }]}>Dépenses</Text>
                  <Text style={[styles.detailValue, { color: colors.destructive }]}>{r.expenses.toFixed(2)} DA</Text>
                </View>
              </View>
            </View>
          );
        })}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  periodRow: { flexDirection: "row", padding: 6, margin: 16, borderRadius: 12, gap: 4 },
  periodBtn: { flex: 1, paddingVertical: 8, borderRadius: 8, alignItems: "center" },
  periodText: { fontSize: 12, fontFamily: "Inter_600SemiBold" },
  summaryGrid: { flexDirection: "row", flexWrap: "wrap", paddingHorizontal: 12, gap: 8, marginBottom: 8 },
  summaryCard: { width: "47%", borderRadius: 12, padding: 14, shadowOpacity: 0.04, shadowRadius: 4, elevation: 1 },
  summaryValue: { fontSize: 20, fontFamily: "Inter_700Bold" },
  summaryLabel: { fontSize: 11, fontFamily: "Inter_400Regular", marginTop: 2 },
  detailSection: { paddingHorizontal: 16, paddingBottom: 30 },
  sectionLabel: { fontSize: 11, fontFamily: "Inter_600SemiBold", letterSpacing: 1, marginBottom: 10 },
  emptyState: { borderRadius: 14, padding: 32, alignItems: "center", gap: 10 },
  emptyText: { fontSize: 14, fontFamily: "Inter_400Regular" },
  dayCard: { borderRadius: 14, padding: 14, marginBottom: 10, shadowOpacity: 0.04, shadowRadius: 4, elevation: 1 },
  dayHeader: { flexDirection: "row", justifyContent: "space-between", marginBottom: 10 },
  dayDate: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  dayProfit: { fontSize: 15, fontFamily: "Inter_700Bold" },
  dayDetails: { flexDirection: "row", justifyContent: "space-between" },
  dayDetail: { alignItems: "center" },
  detailLabel: { fontSize: 11, fontFamily: "Inter_400Regular" },
  detailValue: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
});
