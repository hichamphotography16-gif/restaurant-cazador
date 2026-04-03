import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

import { NumberInput } from "@/components/NumberInput";
import { useData } from "@/context/DataContext";
import { useColors } from "@/hooks/useColors";

function todayStr() {
  return new Date().toISOString().split("T")[0];
}

export default function ExpensesScreen() {
  const colors = useColors();
  const { records, saveRecord } = useData();

  const [electricite, setElectricite] = useState("0");
  const [salaires, setSalaires] = useState("0");
  const [publicite, setPublicite] = useState("0");
  const [autres, setAutres] = useState("0");
  const [autresDesc, setAutresDesc] = useState("");

  const today = todayStr();
  const existing = records[today];

  useEffect(() => {
    if (existing?.expenses) {
      setElectricite(String(existing.expenses.electricite || 0));
      setSalaires(String(existing.expenses.salaires || 0));
      setPublicite(String(existing.expenses.publicite || 0));
      setAutres(String(existing.expenses.autres || 0));
      setAutresDesc(existing.expenses.autres_description || "");
    }
  }, []);

  const parse = (v: string) => parseFloat(v.replace(",", ".") || "0") || 0;

  const total = parse(electricite) + parse(salaires) + parse(publicite) + parse(autres);

  const handleSave = async () => {
    const autresVal = parse(autres);
    if (autresVal > 0 && !autresDesc.trim()) {
      Alert.alert("Description manquante", "Veuillez indiquer la description des « Autres dépenses ».");
      return;
    }

    const rec = existing ?? {
      date: today,
      consumption: [],
      expenses: { electricite: 0, salaires: 0, publicite: 0, autres: 0 },
      revenue: 0,
    };

    const updated = {
      ...rec,
      expenses: {
        electricite: parse(electricite),
        salaires: parse(salaires),
        publicite: parse(publicite),
        autres: autresVal,
        autres_description: autresDesc.trim(),
      },
    };
    await saveRecord(today, updated);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    Alert.alert("Succès", "Dépenses enregistrées avec succès.", [
      { text: "OK", onPress: () => router.back() },
    ]);
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView style={{ flex: 1, backgroundColor: colors.background }} keyboardShouldPersistTaps="handled">
        <View style={[styles.dateBar, { backgroundColor: colors.warning }]}>
          <Feather name="calendar" size={14} color="#fff" />
          <Text style={styles.dateText}>Dépenses du {today}</Text>
        </View>

        <View style={[styles.card, { backgroundColor: colors.card }]}>
          <Text style={[styles.cardTitle, { color: colors.text }]}>Dépenses du jour</Text>

          <NumberInput label="Électricité" value={electricite} onChangeText={setElectricite} />
          <NumberInput label="Salaires" value={salaires} onChangeText={setSalaires} />
          <NumberInput label="Publicité" value={publicite} onChangeText={setPublicite} />
          <NumberInput label="Autres dépenses" value={autres} onChangeText={setAutres} />

          <Text style={[styles.label, { color: colors.mutedForeground }]}>Description des autres dépenses</Text>
          <TextInput
            style={[styles.textInput, { borderColor: colors.border, color: colors.text, backgroundColor: colors.background }]}
            value={autresDesc}
            onChangeText={setAutresDesc}
            placeholder="Ex: Réparations, fournitures..."
            placeholderTextColor={colors.mutedForeground}
          />

          <View style={[styles.totalRow, { backgroundColor: colors.warning + "15", borderColor: colors.warning }]}>
            <Text style={[styles.totalLabel, { color: colors.warning }]}>Total des dépenses</Text>
            <Text style={[styles.totalValue, { color: colors.warning }]}>{total.toFixed(2)} DA</Text>
          </View>
        </View>

        <TouchableOpacity style={[styles.saveBtn, { backgroundColor: colors.warning }]} onPress={handleSave} activeOpacity={0.8}>
          <Feather name="check" size={20} color="#fff" />
          <Text style={styles.saveBtnText}>Enregistrer les dépenses</Text>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  dateBar: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 16, paddingVertical: 10 },
  dateText: { color: "#fff", fontSize: 13, fontFamily: "Inter_500Medium" },
  card: { margin: 16, borderRadius: 14, padding: 16, shadowOpacity: 0.05, shadowRadius: 6, elevation: 2 },
  cardTitle: { fontSize: 17, fontFamily: "Inter_700Bold", marginBottom: 16 },
  label: { fontSize: 13, fontFamily: "Inter_500Medium", marginBottom: 4 },
  textInput: { borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, height: 46, fontSize: 15, fontFamily: "Inter_400Regular", marginBottom: 12 },
  totalRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", borderWidth: 1, borderRadius: 10, padding: 14, marginTop: 4 },
  totalLabel: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  totalValue: { fontSize: 18, fontFamily: "Inter_700Bold" },
  saveBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, marginHorizontal: 16, marginBottom: 30, height: 52, borderRadius: 14 },
  saveBtnText: { color: "#fff", fontSize: 16, fontFamily: "Inter_700Bold" },
});
