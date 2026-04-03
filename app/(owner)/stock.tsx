import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React, { useState } from "react";
import {
  Alert,
  FlatList,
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
import { Article, useData } from "@/context/DataContext";
import { useColors } from "@/hooks/useColors";

export default function StockScreen() {
  const colors = useColors();
  const { inventory, saveInventory } = useData();
  const [nom, setNom] = useState("");
  const [quantite, setQuantite] = useState("");
  const [prix, setPrix] = useState("");
  const [editingNom, setEditingNom] = useState<string | null>(null);

  const clearForm = () => {
    setNom("");
    setQuantite("");
    setPrix("");
    setEditingNom(null);
  };

  const selectArticle = (art: Article) => {
    setNom(art.nom);
    setQuantite(String(art.quantite));
    setPrix(String(art.prix));
    setEditingNom(art.nom);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  const addOrUpdate = async () => {
    if (!nom.trim()) {
      Alert.alert("Champ vide", "Le nom de l'article est obligatoire.");
      return;
    }
    const qt = parseFloat(quantite.replace(",", "."));
    const pr = parseFloat(prix.replace(",", "."));
    if (isNaN(qt) || qt < 0) {
      Alert.alert("Valeur invalide", "La quantité doit être un nombre positif.");
      return;
    }
    if (isNaN(pr) || pr < 0) {
      Alert.alert("Valeur invalide", "Le prix doit être un nombre positif.");
      return;
    }

    if (editingNom) {
      const updated = inventory.map((a) =>
        a.nom === editingNom ? { nom: nom.trim(), quantite: qt, prix: pr } : a
      );
      await saveInventory(updated);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } else {
      if (inventory.find((a) => a.nom.toLowerCase() === nom.trim().toLowerCase())) {
        Alert.alert("Doublon", `L'article « ${nom} » existe déjà.`);
        return;
      }
      await saveInventory([...inventory, { nom: nom.trim(), quantite: qt, prix: pr }]);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
    clearForm();
  };

  const deleteArticle = (art: Article) => {
    Alert.alert(
      "Supprimer l'article",
      `Voulez-vous supprimer « ${art.nom} » ?`,
      [
        { text: "Annuler", style: "cancel" },
        {
          text: "Supprimer",
          style: "destructive",
          onPress: async () => {
            await saveInventory(inventory.filter((a) => a.nom !== art.nom));
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
          },
        },
      ]
    );
  };

  const totalValeur = inventory.reduce((s, a) => s + a.quantite * a.prix, 0);

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView style={{ flex: 1, backgroundColor: colors.background }} keyboardShouldPersistTaps="handled">
        <View style={[styles.summaryBar, { backgroundColor: colors.primary }]}>
          <Text style={styles.summaryText}>
            {inventory.length} article(s) — Valeur totale : {totalValeur.toFixed(2)} DA
          </Text>
        </View>

        <View style={[styles.formCard, { backgroundColor: colors.card }]}>
          <Text style={[styles.formTitle, { color: colors.text }]}>
            {editingNom ? `Modifier « ${editingNom} »` : "Ajouter un article"}
          </Text>

          <Text style={[styles.label, { color: colors.mutedForeground }]}>Nom de l'article</Text>
          <TextInput
            style={[styles.textInput, { borderColor: colors.border, color: colors.text, backgroundColor: colors.background }]}
            value={nom}
            onChangeText={setNom}
            placeholder="Ex: Poisson, Tomate..."
            placeholderTextColor={colors.mutedForeground}
          />

          <NumberInput label="Quantité (kg)" value={quantite} onChangeText={setQuantite} suffix="kg" />
          <NumberInput label={`Prix d'achat (DA/kg)`} value={prix} onChangeText={setPrix} suffix="DA/kg" />

          <View style={styles.btnRow}>
            <TouchableOpacity
              style={[styles.btn, { backgroundColor: editingNom ? colors.secondary : colors.success }]}
              onPress={addOrUpdate}
              activeOpacity={0.8}
            >
              <Feather name={editingNom ? "edit-2" : "plus"} size={18} color="#fff" />
              <Text style={styles.btnText}>{editingNom ? "Modifier" : "Ajouter"}</Text>
            </TouchableOpacity>
            {editingNom && (
              <TouchableOpacity style={[styles.btn, { backgroundColor: colors.muted }]} onPress={clearForm} activeOpacity={0.8}>
                <Feather name="x" size={18} color={colors.text} />
                <Text style={[styles.btnText, { color: colors.text }]}>Annuler</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>

        <View style={styles.listSection}>
          <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>STOCK ACTUEL</Text>
          {inventory.length === 0 && (
            <View style={[styles.emptyState, { backgroundColor: colors.card }]}>
              <Feather name="package" size={36} color={colors.mutedForeground} />
              <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>Aucun article dans le stock</Text>
            </View>
          )}
          {inventory.map((art) => (
            <TouchableOpacity
              key={art.nom}
              style={[styles.articleRow, { backgroundColor: colors.card }]}
              onPress={() => selectArticle(art)}
              activeOpacity={0.85}
            >
              <View style={[styles.articleIcon, { backgroundColor: colors.owner + "20" }]}>
                <Feather name="box" size={18} color={colors.owner} />
              </View>
              <View style={styles.articleInfo}>
                <Text style={[styles.articleNom, { color: colors.text }]}>{art.nom}</Text>
                <Text style={[styles.articleDetail, { color: colors.mutedForeground }]}>
                  {art.quantite.toFixed(3)} kg — {art.prix.toFixed(2)} DA/kg
                </Text>
              </View>
              <View style={styles.articleRight}>
                <Text style={[styles.articleValeur, { color: colors.primary }]}>
                  {(art.quantite * art.prix).toFixed(2)} DA
                </Text>
                <TouchableOpacity onPress={() => deleteArticle(art)} style={styles.deleteBtn}>
                  <Feather name="trash-2" size={16} color={colors.destructive} />
                </TouchableOpacity>
              </View>
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  summaryBar: { paddingHorizontal: 16, paddingVertical: 10 },
  summaryText: { color: "#fff", fontSize: 13, fontFamily: "Inter_500Medium" },
  formCard: { margin: 16, borderRadius: 14, padding: 16, shadowOpacity: 0.05, shadowRadius: 6, elevation: 2 },
  formTitle: { fontSize: 16, fontFamily: "Inter_600SemiBold", marginBottom: 12 },
  label: { fontSize: 13, fontFamily: "Inter_500Medium", marginBottom: 4 },
  textInput: { borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, height: 46, fontSize: 15, fontFamily: "Inter_400Regular", marginBottom: 12 },
  btnRow: { flexDirection: "row", gap: 10, marginTop: 4 },
  btn: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, height: 46, borderRadius: 10 },
  btnText: { color: "#fff", fontSize: 15, fontFamily: "Inter_600SemiBold" },
  listSection: { paddingHorizontal: 16, paddingBottom: 30 },
  sectionLabel: { fontSize: 11, fontFamily: "Inter_600SemiBold", letterSpacing: 1, marginBottom: 10 },
  emptyState: { borderRadius: 14, padding: 32, alignItems: "center", gap: 10 },
  emptyText: { fontSize: 14, fontFamily: "Inter_400Regular" },
  articleRow: { flexDirection: "row", alignItems: "center", padding: 14, borderRadius: 12, marginBottom: 8, gap: 12, shadowOpacity: 0.04, shadowRadius: 4, elevation: 1 },
  articleIcon: { width: 40, height: 40, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  articleInfo: { flex: 1 },
  articleNom: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  articleDetail: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 2 },
  articleRight: { alignItems: "flex-end", gap: 4 },
  articleValeur: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  deleteBtn: { padding: 4 },
});
