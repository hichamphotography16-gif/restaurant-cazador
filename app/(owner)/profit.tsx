import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import React, { useEffect, useMemo, useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import { NumberInput } from "@/components/NumberInput";
import { useData } from "@/context/DataContext";
import { useColors } from "@/hooks/useColors";

function todayStr() {
  return new Date().toISOString().split("T")[0];
}

export default function ProfitScreen() {
  const colors = useColors();
  const { records, saveRecord } = useData();
  const [revenue, setRevenue] = useState("0");

  const today = todayStr();
  const rec = records[today];

  useEffect(() => {
    if (rec?.revenue != null) {
      setRevenue(String(rec.revenue));
    }
  }, []);

  const parse = (v: string) => parseFloat(v.replace(",", ".") || "0") || 0;

  const calculation = useMemo(() => {
    const rev = parse(revenue);
    const conso = rec ? rec.consumption.reduce((s, c) => s + c.cout, 0) : 0;
    const exp = rec
      ? Object.entries(rec.expenses)
          .filter(([k]) => k !== "autres_description")
          .reduce((s, [, v]) => s + (typeof v === "number" ? v : 0), 0)
      : 0;
    const profit = rev - conso - exp;
    return { rev, conso, exp, profit };
  }, [revenue, rec]);

  const handleSave = async () => {
    const existing = rec ?? {
      date: today,
      consumption: [],
      expenses: { electricite: 0, salaires: 0, publicite: 0, autres: 0 },
      revenue: 0,
    };
    const updated = { ...existing, revenue: parse(revenue) };
    await saveRecord(today, updated);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    Alert.alert("Succès", "Revenu enregistré avec succès.", [
      { text: "OK", onPress: () => router.back() },
    ]);
  };

  const profitColor = calculation.profit >= 0 ? colors.success : colors.destructive;
  const profitLabel = calculation.profit >= 0 ? "Bénéfice net" : "Déficit";

  const StatRow = ({ label, value, color }: { label: string; value: number; color: string }) => (
    <View style={styles.statRow}>
      <Text style={[styles.statLabel, { color: colors.mutedForeground }]}>{label}</Text>
      <Text style={[styles.statValue, { color }]}>{value.toFixed(2)} DA</Text>
    </View>
  );

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView style={{ flex: 1, backgroundColor: colors.background }} keyboardShouldPersistTaps="handled">
        <View style={[styles.dateBar, { backgroundColor: colors.success }]}>
          <Feather name="trending-up" size={14} color="#fff" />
          <Text style={styles.dateText}>Profit du {today}</Text>
        </View>

        <View style={[styles.card, { backgroundColor: colors.card }]}>
          <Text style={[styles.cardTitle, { color: colors.text }]}>Saisir le revenu</Text>
          <NumberInput label="Revenu du jour (DA)" value={revenue} onChangeText={setRevenue} />
        </View>

        <View style={[styles.card, { backgroundColor: colors.card }]}>
          <Text style={[styles.cardTitle, { color: colors.text }]}>Calcul du profit</Text>

          <StatRow label="Revenu" value={calculation.rev} color={colors.secondary} />
          <View style={[styles.separator, { backgroundColor: colors.border }]} />
          <StatRow label="Coût de consommation" value={calculation.conso} color={colors.warning} />
          <StatRow label="Total des dépenses" value={calculation.exp} color={colors.destructive} />
          <View style={[styles.separator, { backgroundColor: colors.border }]} />

          <View style={[styles.profitBox, { backgroundColor: profitColor + "12", borderColor: profitColor }]}>
            <Text style={[styles.profitLabel, { color: profitColor }]}>{profitLabel}</Text>
            <Text style={[styles.profitValue, { color: profitColor }]}>
              {calculation.profit >= 0 ? "+" : ""}{calculation.profit.toFixed(2)} DA
            </Text>
          </View>

          {rec?.consumption && rec.consumption.length > 0 && (
            <>
              <Text style={[styles.subTitle, { color: colors.mutedForeground }]}>DÉTAIL CONSOMMATION</Text>
              {rec.consumption.map((c, i) => (
                <View key={i} style={styles.consumptionRow}>
                  <Text style={[styles.consumptionItem, { color: colors.text }]}>{c.article}</Text>
                  <Text style={[styles.consumptionCost, { color: colors.warning }]}>{c.cout.toFixed(2)} DA</Text>
                </View>
              ))}
            </>
          )}
        </View>

        <TouchableOpacity style={[styles.saveBtn, { backgroundColor: colors.success }]} onPress={handleSave} activeOpacity={0.8}>
          <Feather name="check" size={20} color="#fff" />
          <Text style={styles.saveBtnText}>Enregistrer le revenu</Text>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  dateBar: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 16, paddingVertical: 10 },
  dateText: { color: "#fff", fontSize: 13, fontFamily: "Inter_500Medium" },
  card: { margin: 16, marginBottom: 0, borderRadius: 14, padding: 16, shadowOpacity: 0.05, shadowRadius: 6, elevation: 2 },
  cardTitle: { fontSize: 17, fontFamily: "Inter_700Bold", marginBottom: 16 },
  statRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingVertical: 10 },
  statLabel: { fontSize: 14, fontFamily: "Inter_400Regular" },
  statValue: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  separator: { height: 1, marginVertical: 4 },
  profitBox: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", borderWidth: 2, borderRadius: 12, padding: 16, marginTop: 12 },
  profitLabel: { fontSize: 16, fontFamily: "Inter_700Bold" },
  profitValue: { fontSize: 22, fontFamily: "Inter_700Bold" },
  subTitle: { fontSize: 11, fontFamily: "Inter_600SemiBold", letterSpacing: 1, marginTop: 16, marginBottom: 8 },
  consumptionRow: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 4 },
  consumptionItem: { fontSize: 13, fontFamily: "Inter_400Regular" },
  consumptionCost: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  saveBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, margin: 16, marginTop: 20, marginBottom: 30, height: 52, borderRadius: 14 },
  saveBtnText: { color: "#fff", fontSize: 16, fontFamily: "Inter_700Bold" },
});
