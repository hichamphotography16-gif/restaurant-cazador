import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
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
import { useAuth } from "@/context/AuthContext";
import { Purchase, useData } from "@/context/DataContext";
import { useColors } from "@/hooks/useColors";

interface PurchaseLineItem {
  id: string;
  article: string;
  quantite: string;
  prixUnitaire: string;
}

function todayStr() {
  return new Date().toISOString().split("T")[0];
}

function genId() {
  return Date.now().toString() + Math.random().toString(36).substr(2, 9);
}

export default function PurchasesScreen() {
  const colors = useColors();
  const { currentUser } = useAuth();
  const { addPurchaseWithStock } = useData();
  const [lines, setLines] = useState<PurchaseLineItem[]>([
    { id: genId(), article: "", quantite: "", prixUnitaire: "" },
  ]);

  const addLine = () => {
    setLines((prev) => [...prev, { id: genId(), article: "", quantite: "", prixUnitaire: "" }]);
  };

  const removeLine = (id: string) => {
    if (lines.length === 1) return;
    setLines((prev) => prev.filter((l) => l.id !== id));
  };

  const updateLine = (id: string, field: keyof Omit<PurchaseLineItem, "id">, value: string) => {
    setLines((prev) => prev.map((l) => (l.id === id ? { ...l, [field]: value } : l)));
  };

  const lineTotal = (line: PurchaseLineItem) => {
    const q = parseFloat(line.quantite.replace(",", ".") || "0");
    const p = parseFloat(line.prixUnitaire.replace(",", ".") || "0");
    return isNaN(q) || isNaN(p) ? 0 : q * p;
  };

  const grandTotal = lines.reduce((s, l) => s + lineTotal(l), 0);

  const handleSave = async () => {
    const errors: string[] = [];
    const items: Purchase["items"] = [];

    for (const line of lines) {
      if (!line.article.trim()) {
        errors.push("Nom d'article manquant.");
        continue;
      }
      const qty = parseFloat(line.quantite.replace(",", ".") || "0");
      const prix = parseFloat(line.prixUnitaire.replace(",", ".") || "0");
      if (isNaN(qty) || qty <= 0) {
        errors.push(`« ${line.article} » : quantité invalide.`);
        continue;
      }
      if (isNaN(prix) || prix < 0) {
        errors.push(`« ${line.article} » : prix invalide.`);
        continue;
      }
      items.push({ article: line.article.trim(), quantite: qty, prixUnitaire: prix, total: qty * prix });
    }

    if (errors.length > 0) {
      Alert.alert("Erreurs", errors.join("\n"));
      return;
    }

    if (items.length === 0) {
      Alert.alert("Liste vide", "Ajoutez au moins un article.");
      return;
    }

    const purchase: Purchase = {
      id: genId(),
      date: todayStr(),
      items,
      total: grandTotal,
      userId: currentUser?.id ?? "",
      userName: currentUser?.name ?? "",
    };

    await addPurchaseWithStock(purchase);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    Alert.alert(
      "Achat enregistré ✓",
      `Total : ${grandTotal.toFixed(2)} DA\n\nLe stock du propriétaire a été mis à jour automatiquement.`,
      [{ text: "OK", onPress: () => router.back() }]
    );
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <View style={[styles.totalBar, { backgroundColor: colors.success }]}>
        <Feather name="shopping-cart" size={14} color="#fff" />
        <Text style={styles.totalText}>Total : {grandTotal.toFixed(2)} DA</Text>
        <Text style={styles.stockNote}>→ sera ajouté au stock</Text>
      </View>
      <ScrollView style={{ flex: 1, backgroundColor: colors.background }} keyboardShouldPersistTaps="handled">
        <View style={[styles.infoBar, { backgroundColor: colors.secondary + "15", borderColor: colors.secondary }]}>
          <Feather name="info" size={14} color={colors.secondary} />
          <Text style={[styles.infoText, { color: colors.secondary }]}>
            Les articles achetés seront automatiquement ajoutés au stock du propriétaire.
          </Text>
        </View>

        <View style={{ padding: 16, gap: 12 }}>
          {lines.map((line, idx) => (
            <View key={line.id} style={[styles.lineCard, { backgroundColor: colors.card }]}>
              <View style={styles.lineHeader}>
                <Text style={[styles.lineNum, { color: colors.mutedForeground }]}>Article #{idx + 1}</Text>
                <TouchableOpacity onPress={() => removeLine(line.id)} disabled={lines.length === 1}>
                  <Feather
                    name="minus-circle"
                    size={20}
                    color={lines.length === 1 ? colors.muted : colors.destructive}
                  />
                </TouchableOpacity>
              </View>

              <Text style={[styles.label, { color: colors.mutedForeground }]}>Nom de l'article</Text>
              <TextInput
                style={[
                  styles.textInput,
                  { borderColor: colors.border, color: colors.text, backgroundColor: colors.background },
                ]}
                value={line.article}
                onChangeText={(v) => updateLine(line.id, "article", v)}
                placeholder="Ex: Poisson, Légumes..."
                placeholderTextColor={colors.mutedForeground}
              />

              <View style={styles.row}>
                <View style={{ flex: 1 }}>
                  <NumberInput
                    label="Quantité (kg)"
                    value={line.quantite}
                    onChangeText={(v) => updateLine(line.id, "quantite", v)}
                    suffix="kg"
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <NumberInput
                    label="Prix unitaire (DA/kg)"
                    value={line.prixUnitaire}
                    onChangeText={(v) => updateLine(line.id, "prixUnitaire", v)}
                    suffix="DA"
                  />
                </View>
              </View>

              {lineTotal(line) > 0 && (
                <Text style={[styles.lineTotal, { color: colors.success }]}>
                  Sous-total : {lineTotal(line).toFixed(2)} DA
                </Text>
              )}
            </View>
          ))}

          <TouchableOpacity
            style={[styles.addLineBtn, { borderColor: colors.border }]}
            onPress={addLine}
            activeOpacity={0.8}
          >
            <Feather name="plus" size={18} color={colors.secondary} />
            <Text style={[styles.addLineBtnText, { color: colors.secondary }]}>Ajouter un article</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.saveBtn, { backgroundColor: colors.success }]}
            onPress={handleSave}
            activeOpacity={0.8}
          >
            <Feather name="check" size={20} color="#fff" />
            <Text style={styles.saveBtnText}>Enregistrer l'achat</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  totalBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  totalText: { color: "#fff", fontSize: 14, fontFamily: "Inter_600SemiBold", flex: 1 },
  stockNote: { color: "rgba(255,255,255,0.8)", fontSize: 11, fontFamily: "Inter_400Regular" },
  infoBar: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    marginHorizontal: 16,
    marginTop: 12,
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
  },
  infoText: { fontSize: 12, fontFamily: "Inter_400Regular", flex: 1, lineHeight: 18 },
  lineCard: { borderRadius: 14, padding: 14, shadowOpacity: 0.04, shadowRadius: 4, elevation: 1 },
  lineHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
  },
  lineNum: { fontSize: 12, fontFamily: "Inter_600SemiBold" },
  label: { fontSize: 13, fontFamily: "Inter_500Medium", marginBottom: 4 },
  textInput: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    height: 46,
    fontSize: 15,
    fontFamily: "Inter_400Regular",
    marginBottom: 12,
  },
  row: { flexDirection: "row", gap: 10 },
  lineTotal: { fontSize: 14, fontFamily: "Inter_700Bold", textAlign: "right" },
  addLineBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    height: 46,
    borderRadius: 12,
    borderWidth: 1.5,
    borderStyle: "dashed",
  },
  addLineBtnText: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  saveBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    height: 52,
    borderRadius: 14,
  },
  saveBtnText: { color: "#fff", fontSize: 16, fontFamily: "Inter_700Bold" },
});