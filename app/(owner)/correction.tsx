import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React, { useState } from "react";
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
import { DayRecord, useData } from "@/context/DataContext";
import { useColors } from "@/hooks/useColors";

export default function CorrectionScreen() {
  const colors = useColors();
  const { records, saveRecord, deleteRecord } = useData();
  const [selectedDate, setSelectedDate] = useState<string | null>(null);

  const [electricite, setElectricite] = useState("0");
  const [salaires, setSalaires] = useState("0");
  const [publicite, setPublicite] = useState("0");
  const [autres, setAutres] = useState("0");
  const [autresDesc, setAutresDesc] = useState("");
  const [revenue, setRevenue] = useState("0");

  const sortedDates = Object.keys(records).sort().reverse();

  const parse = (v: string) => parseFloat(v.replace(",", ".") || "0") || 0;

  const loadDate = (date: string) => {
    const rec = records[date];
    if (!rec) return;
    setElectricite(String(rec.expenses?.electricite || 0));
    setSalaires(String(rec.expenses?.salaires || 0));
    setPublicite(String(rec.expenses?.publicite || 0));
    setAutres(String(rec.expenses?.autres || 0));
    setAutresDesc(rec.expenses?.autres_description || "");
    setRevenue(String(rec.revenue || 0));
    setSelectedDate(date);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  const totalDep = parse(electricite) + parse(salaires) + parse(publicite) + parse(autres);

  const calcProfit = () => {
    if (!selectedDate) return 0;
    const rec = records[selectedDate];
    const conso = rec?.consumption.reduce((s, c) => s + c.cout, 0) ?? 0;
    return parse(revenue) - conso - totalDep;
  };

  const handleSave = async () => {
    if (!selectedDate) return;
    const rec = records[selectedDate];
    if (!rec) return;

    const autresVal = parse(autres);
    if (autresVal > 0 && !autresDesc.trim()) {
      Alert.alert("Description manquante", "Veuillez indiquer la description des « Autres dépenses ».");
      return;
    }

    const updated: DayRecord = {
      ...rec,
      expenses: {
        electricite: parse(electricite),
        salaires: parse(salaires),
        publicite: parse(publicite),
        autres: autresVal,
        autres_description: autresDesc.trim(),
      },
      revenue: parse(revenue),
    };
    await saveRecord(selectedDate, updated);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    Alert.alert("Correction enregistrée", `Les données du ${selectedDate} ont été corrigées.`);
  };

  const handleDelete = () => {
    if (!selectedDate) return;
    Alert.alert(
      "Supprimer cette journée",
      `Voulez-vous vraiment SUPPRIMER toutes les données du ${selectedDate} ?\n\nCette action est irréversible.`,
      [
        { text: "Annuler", style: "cancel" },
        {
          text: "Supprimer",
          style: "destructive",
          onPress: async () => {
            await deleteRecord(selectedDate);
            setSelectedDate(null);
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
          },
        },
      ]
    );
  };

  const profit = calcProfit();
  const profitColor = profit >= 0 ? colors.success : colors.destructive;
  const selectedRec = selectedDate ? records[selectedDate] : null;

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <View style={{ flex: 1, flexDirection: Platform.OS === "web" ? "row" : "column" }}>
        <View style={[styles.sidePanel, { backgroundColor: colors.card }]}>
          <Text style={[styles.panelTitle, { color: colors.mutedForeground }]}>DATES ENREGISTRÉES</Text>
          <ScrollView>
            {sortedDates.length === 0 && (
              <Text style={[styles.noDates, { color: colors.mutedForeground }]}>(aucun enregistrement)</Text>
            )}
            {sortedDates.map((date) => (
              <TouchableOpacity
                key={date}
                style={[
                  styles.dateItem,
                  selectedDate === date && { backgroundColor: colors.primary + "15" },
                ]}
                onPress={() => loadDate(date)}
                activeOpacity={0.8}
              >
                <Text
                  style={[
                    styles.dateText,
                    { color: selectedDate === date ? colors.primary : colors.text },
                  ]}
                >
                  {date}
                </Text>
                {selectedDate === date && <Feather name="chevron-right" size={14} color={colors.primary} />}
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        <ScrollView style={{ flex: 1, backgroundColor: colors.background }} keyboardShouldPersistTaps="handled">
          {!selectedDate ? (
            <View style={styles.selectPrompt}>
              <Feather name="calendar" size={40} color={colors.mutedForeground} />
              <Text style={[styles.selectText, { color: colors.mutedForeground }]}>
                Sélectionnez une date pour voir, modifier ou supprimer ses données
              </Text>
            </View>
          ) : (
            <>
              <View style={[styles.selectedHeader, { backgroundColor: colors.primary }]}>
                <Text style={styles.selectedDateText}>Enregistrement du {selectedDate}</Text>
              </View>

              {selectedRec && selectedRec.consumption.length > 0 && (
                <View style={[styles.section, { backgroundColor: colors.card }]}>
                  <Text style={[styles.sectionTitle, { color: colors.text }]}>Consommation</Text>
                  {selectedRec.consumption.map((c, i) => (
                    <View key={i} style={styles.consoRow}>
                      <Text style={[styles.consoItem, { color: colors.text }]}>{c.article}</Text>
                      <Text style={[styles.consoDetail, { color: colors.mutedForeground }]}>
                        {c.quantite.toFixed(3)} kg → {c.cout.toFixed(2)} DA
                      </Text>
                    </View>
                  ))}
                </View>
              )}

              <View style={[styles.section, { backgroundColor: colors.card }]}>
                <Text style={[styles.sectionTitle, { color: colors.text }]}>Dépenses (modifiables)</Text>
                <NumberInput label="Électricité" value={electricite} onChangeText={setElectricite} />
                <NumberInput label="Salaires" value={salaires} onChangeText={setSalaires} />
                <NumberInput label="Publicité" value={publicite} onChangeText={setPublicite} />
                <NumberInput label="Autres" value={autres} onChangeText={setAutres} />
                <Text style={[styles.label, { color: colors.mutedForeground }]}>Description des autres</Text>
                <TextInput
                  style={[styles.textInput, { borderColor: colors.border, color: colors.text, backgroundColor: colors.background }]}
                  value={autresDesc}
                  onChangeText={setAutresDesc}
                  placeholder="Description..."
                  placeholderTextColor={colors.mutedForeground}
                />
                <View style={styles.depTotal}>
                  <Text style={[styles.depTotalLabel, { color: colors.mutedForeground }]}>Total dépenses</Text>
                  <Text style={[styles.depTotalValue, { color: colors.destructive }]}>{totalDep.toFixed(2)} DA</Text>
                </View>
              </View>

              <View style={[styles.section, { backgroundColor: colors.card }]}>
                <Text style={[styles.sectionTitle, { color: colors.text }]}>Revenu (modifiable)</Text>
                <NumberInput label="Revenu (DA)" value={revenue} onChangeText={setRevenue} />
                <View style={[styles.profitRow, { backgroundColor: profitColor + "12", borderColor: profitColor }]}>
                  <Text style={[styles.profitLabel, { color: profitColor }]}>
                    {profit >= 0 ? "Bénéfice" : "Déficit"}
                  </Text>
                  <Text style={[styles.profitValue, { color: profitColor }]}>
                    {profit >= 0 ? "+" : ""}{profit.toFixed(2)} DA
                  </Text>
                </View>
              </View>

              <View style={styles.actionBtns}>
                <TouchableOpacity
                  style={[styles.actionBtn, { backgroundColor: colors.secondary }]}
                  onPress={handleSave}
                  activeOpacity={0.8}
                >
                  <Feather name="edit-2" size={18} color="#fff" />
                  <Text style={styles.actionBtnText}>Enregistrer les corrections</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.actionBtn, { backgroundColor: colors.destructive }]}
                  onPress={handleDelete}
                  activeOpacity={0.8}
                >
                  <Feather name="trash-2" size={18} color="#fff" />
                  <Text style={styles.actionBtnText}>Supprimer cette journée</Text>
                </TouchableOpacity>
              </View>
            </>
          )}
        </ScrollView>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  sidePanel: { width: 130, paddingTop: 12 },
  panelTitle: { fontSize: 10, fontFamily: "Inter_600SemiBold", letterSpacing: 0.8, paddingHorizontal: 10, marginBottom: 6 },
  noDates: { fontSize: 12, fontFamily: "Inter_400Regular", textAlign: "center", padding: 16 },
  dateItem: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: 10, paddingVertical: 10, borderRadius: 8, margin: 4 },
  dateText: { fontSize: 12, fontFamily: "Inter_500Medium" },
  selectPrompt: { flex: 1, alignItems: "center", justifyContent: "center", padding: 40, gap: 12, marginTop: 60 },
  selectText: { fontSize: 14, fontFamily: "Inter_400Regular", textAlign: "center", lineHeight: 22 },
  selectedHeader: { paddingHorizontal: 16, paddingVertical: 12 },
  selectedDateText: { color: "#fff", fontSize: 15, fontFamily: "Inter_600SemiBold" },
  section: { margin: 12, borderRadius: 14, padding: 14, shadowOpacity: 0.04, shadowRadius: 4, elevation: 1 },
  sectionTitle: { fontSize: 15, fontFamily: "Inter_700Bold", marginBottom: 12 },
  consoRow: { paddingVertical: 4, borderBottomWidth: 1, borderBottomColor: "rgba(0,0,0,0.05)" },
  consoItem: { fontSize: 13, fontFamily: "Inter_500Medium" },
  consoDetail: { fontSize: 12, fontFamily: "Inter_400Regular" },
  label: { fontSize: 13, fontFamily: "Inter_500Medium", marginBottom: 4 },
  textInput: { borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, height: 44, fontSize: 14, fontFamily: "Inter_400Regular", marginBottom: 10 },
  depTotal: { flexDirection: "row", justifyContent: "space-between", paddingTop: 8 },
  depTotalLabel: { fontSize: 13, fontFamily: "Inter_400Regular" },
  depTotalValue: { fontSize: 14, fontFamily: "Inter_700Bold" },
  profitRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", borderWidth: 2, borderRadius: 10, padding: 12, marginTop: 6 },
  profitLabel: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  profitValue: { fontSize: 18, fontFamily: "Inter_700Bold" },
  actionBtns: { padding: 12, gap: 10, paddingBottom: 30 },
  actionBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, height: 50, borderRadius: 12 },
  actionBtnText: { color: "#fff", fontSize: 14, fontFamily: "Inter_600SemiBold" },
});
