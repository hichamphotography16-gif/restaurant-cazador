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

import { useAuth } from "@/context/AuthContext";
import { Article, ConsumptionItem, useData } from "@/context/DataContext";
import { useColors } from "@/hooks/useColors";

interface RowItem {
  article: Article;
  qty: string;
}

function todayStr() {
  return new Date().toISOString().split("T")[0];
}

export default function OwnerConsumptionScreen() {
  const colors = useColors();
  const { currentUser } = useAuth();
  const { inventory, records, saveConsumptionWithStock } = useData();
  const [rows, setRows] = useState<RowItem[]>([]);

  useEffect(() => {
    const today = todayStr();
    const rec = records[today];
    const initial = inventory.map((art) => {
      const existing = rec?.consumption.find((c) => c.article === art.nom);
      return { article: art, qty: existing ? String(existing.quantite) : "0" };
    });
    setRows(initial);
  }, [inventory, records]);

  const updateQty = (idx: number, val: string) => {
    const updated = [...rows];
    updated[idx] = { ...updated[idx], qty: val };
    setRows(updated);
  };

  const totalCost = rows.reduce((s, row) => {
    const q = parseFloat(row.qty.replace(",", ".") || "0");
    return s + (isNaN(q) || q < 0 ? 0 : q * row.article.prix);
  }, 0);

  const buildItems = async () => {
    const errors: string[] = [];
    const items: ConsumptionItem[] = [];
    
    for (const row of rows) {
      const qty = parseFloat(row.qty.replace(",", ".") || "0");
      
      if (isNaN(qty) || qty < 0) {
        errors.push(`• « ${row.article.nom} » : valeur invalide.`);
        continue;
      }
      
      if (qty > 0) {
        if (qty > row.article.quantite) {
          const cont = await new Promise<boolean>((resolve) => {
            Alert.alert(
              "Stock insuffisant",
              `La quantité pour « ${row.article.nom} » (${qty} kg) dépasse le stock (${row.article.quantite.toFixed(3)} kg).\n\nContinuer quand même ?`,
              [
                { text: "Annuler", onPress: () => resolve(false), style: "cancel" },
                { text: "Continuer", onPress: () => resolve(true) },
              ]
            );
          });
          
          if (!cont) return null; // Abort the save process if user cancels
        }
        items.push({ article: row.article.nom, quantite: qty, cout: qty * row.article.prix });
      }
    }
    return { items, errors };
  };

  const handleSave = async () => {
    const result = await buildItems();
    if (!result) return; // User pressed "Annuler"
    
    const { items, errors } = result;

    if (errors.length > 0) {
      Alert.alert("Erreurs", errors.join("\n"));
      return;
    }

    await doSave(items);
  };

  const doSave = async (items: ConsumptionItem[]) => {
    const today = todayStr();
    await saveConsumptionWithStock(today, items, currentUser?.id, currentUser?.name);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    Alert.alert(
      "Consommation enregistrée ✓",
      "Le stock a été mis à jour automatiquement.",
      [{ text: "OK", onPress: () => router.back() }]
    );
  };

  if (inventory.length === 0) {
    return (
      <View style={[styles.emptyFull, { backgroundColor: colors.background }]}>
        <Feather name="package" size={48} color={colors.mutedForeground} />
        <Text style={[styles.emptyTitle, { color: colors.text }]}>Stock vide</Text>
        <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>
          Ajoutez d'abord des articles dans « Gérer le Stock ».
        </Text>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <View style={[styles.totalBar, { backgroundColor: colors.secondary }]}>
        <Feather name="minus-circle" size={14} color="#fff" />
        <Text style={styles.totalText}>Coût total : {totalCost.toFixed(2)} DA</Text>
        <Text style={styles.stockNote}>→ sera déduit du stock</Text>
      </View>

      <ScrollView style={{ flex: 1, backgroundColor: colors.background }} keyboardShouldPersistTaps="handled">
        <View style={styles.headerRow}>
          <Text style={[styles.col, { color: colors.mutedForeground, flex: 2 }]}>ARTICLE</Text>
          <Text style={[styles.col, { color: colors.mutedForeground }]}>STOCK</Text>
          <Text style={[styles.col, { color: colors.mutedForeground }]}>QTÉ (kg)</Text>
          <Text style={[styles.col, { color: colors.mutedForeground }]}>COÛT</Text>
        </View>

        {rows.map((row, idx) => {
          const qty = parseFloat(row.qty.replace(",", ".") || "0");
          const cost = isNaN(qty) || qty < 0 ? 0 : qty * row.article.prix;
          const overStock = qty > row.article.quantite;
          return (
            <View
              key={row.article.nom}
              style={[
                styles.row,
                { backgroundColor: idx % 2 === 0 ? colors.card : colors.background },
                overStock && { borderLeftWidth: 3, borderLeftColor: colors.destructive },
              ]}
            >
              <Text style={[styles.articleName, { color: colors.text, flex: 2 }]} numberOfLines={2}>
                {row.article.nom}
              </Text>
              <Text
                style={[
                  styles.colText,
                  { color: row.article.quantite < 1 ? colors.destructive : colors.mutedForeground },
                ]}
              >
                {row.article.quantite.toFixed(1)}kg
              </Text>
              <TextInput
                style={[
                  styles.qtyInput,
                  {
                    borderColor: overStock ? colors.destructive : colors.border,
                    color: overStock ? colors.destructive : colors.text,
                    backgroundColor: colors.background,
                  },
                ]}
                value={row.qty}
                onChangeText={(v) => updateQty(idx, v)}
                keyboardType="decimal-pad"
                selectTextOnFocus
              />
              <Text style={[styles.colText, { color: colors.destructive }]}>{cost.toFixed(2)}</Text>
            </View>
          );
        })}

        <TouchableOpacity
          style={[styles.saveBtn, { backgroundColor: colors.secondary }]}
          onPress={handleSave}
          activeOpacity={0.8}
        >
          <Feather name="check" size={20} color="#fff" />
          <Text style={styles.saveBtnText}>Enregistrer la consommation</Text>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  emptyFull: { flex: 1, alignItems: "center", justifyContent: "center", gap: 12, padding: 32 },
  emptyTitle: { fontSize: 18, fontFamily: "Inter_600SemiBold" },
  emptyText: { fontSize: 14, fontFamily: "Inter_400Regular", textAlign: "center" },
  totalBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  totalText: { color: "#fff", fontSize: 14, fontFamily: "Inter_600SemiBold", flex: 1 },
  stockNote: { color: "rgba(255,255,255,0.8)", fontSize: 11, fontFamily: "Inter_400Regular" },
  headerRow: { flexDirection: "row", paddingHorizontal: 12, paddingVertical: 8, gap: 8, marginTop: 4 },
  col: { flex: 1, fontSize: 11, fontFamily: "Inter_600SemiBold", letterSpacing: 0.5, textAlign: "center" },
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 8,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(0,0,0,0.04)",
  },
  articleName: { fontSize: 13, fontFamily: "Inter_500Medium" },
  colText: { flex: 1, fontSize: 12, fontFamily: "Inter_400Regular", textAlign: "center" },
  qtyInput: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 8,
    height: 36,
    textAlign: "center",
    fontSize: 14,
    fontFamily: "Inter_600SemiBold",
  },
  saveBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    margin: 16,
    height: 52,
    borderRadius: 14,
  },
  saveBtnText: { color: "#fff", fontSize: 16, fontFamily: "Inter_700Bold" },
});