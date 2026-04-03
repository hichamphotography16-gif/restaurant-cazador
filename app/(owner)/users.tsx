import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React, { useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

import { PinPad } from "@/components/PinPad";
import { AppUser, useAuth } from "@/context/AuthContext";
import { useColors } from "@/hooks/useColors";

export default function UsersScreen() {
  const colors = useColors();
  const { users, createUser, deleteUser, updateUserPin } = useAuth();
  const [showCreate, setShowCreate] = useState(false);
  const [showChangePin, setShowChangePin] = useState<AppUser | null>(null);
  const [newUserName, setNewUserName] = useState("");
  const [newUserPin, setNewUserPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");
  const [step, setStep] = useState<"name" | "pin" | "confirm">("name");
  const [changePinStep, setChangePinStep] = useState<"old" | "new" | "confirm">("old");
  const [tempOldPin, setTempOldPin] = useState("");
  const [tempNewPin, setTempNewPin] = useState("");

  const normalUsers = users.filter((u) => u.role === "user");

  const startCreate = () => {
    setNewUserName("");
    setNewUserPin("");
    setConfirmPin("");
    setStep("name");
    setShowCreate(true);
  };

  const handleCreate = async () => {
    if (!newUserName.trim()) {
      Alert.alert("Nom requis", "Veuillez saisir le nom de l'utilisateur.");
      return;
    }
    if (newUserPin.length < 4) {
      Alert.alert("PIN trop court", "Le code PIN doit contenir au moins 4 chiffres.");
      return;
    }
    if (newUserPin !== confirmPin) {
      Alert.alert("PIN différents", "Les deux codes PIN ne correspondent pas.");
      return;
    }
    const ok = await createUser(newUserName.trim(), newUserPin);
    if (ok) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setShowCreate(false);
    } else {
      Alert.alert("Erreur", "Ce code PIN est déjà utilisé. Choisissez-en un autre.");
    }
  };

  const handleDelete = (user: AppUser) => {
    Alert.alert(
      "Supprimer l'utilisateur",
      `Supprimer le compte de « ${user.name} » ?`,
      [
        { text: "Annuler", style: "cancel" },
        {
          text: "Supprimer",
          style: "destructive",
          onPress: async () => {
            await deleteUser(user.id);
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
          },
        },
      ]
    );
  };

  const handleChangePinFlow = (pin: string) => {
    if (!showChangePin) return;
    if (changePinStep === "old") {
      setTempOldPin(pin);
      setChangePinStep("new");
    } else if (changePinStep === "new") {
      setTempNewPin(pin);
      setChangePinStep("confirm");
    } else {
      if (pin !== tempNewPin) {
        Alert.alert("PIN différents", "Les codes ne correspondent pas.");
        setChangePinStep("new");
        return;
      }
      updateUserPin(showChangePin.id, tempOldPin, tempNewPin).then((ok) => {
        if (ok) {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          setShowChangePin(null);
          setChangePinStep("old");
        } else {
          Alert.alert("Ancien PIN incorrect", "Le code PIN actuel est incorrect.");
          setChangePinStep("old");
        }
      });
    }
  };

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.background }}>
      <View style={[styles.header, { backgroundColor: colors.primary }]}>
        <Text style={styles.headerText}>{normalUsers.length} utilisateur(s) enregistré(s)</Text>
      </View>

      <View style={styles.content}>
        <TouchableOpacity
          style={[styles.addBtn, { backgroundColor: colors.success }]}
          onPress={startCreate}
          activeOpacity={0.8}
        >
          <Feather name="user-plus" size={20} color="#fff" />
          <Text style={styles.addBtnText}>Créer un compte utilisateur</Text>
        </TouchableOpacity>

        {normalUsers.length === 0 && (
          <View style={[styles.emptyState, { backgroundColor: colors.card }]}>
            <Feather name="users" size={36} color={colors.mutedForeground} />
            <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>Aucun utilisateur créé</Text>
          </View>
        )}

        {normalUsers.map((user) => (
          <View key={user.id} style={[styles.userCard, { backgroundColor: colors.card }]}>
            <View style={[styles.userAvatar, { backgroundColor: colors.user }]}>
              <Feather name="user" size={20} color="#fff" />
            </View>
            <View style={styles.userInfo}>
              <Text style={[styles.userName, { color: colors.text }]}>{user.name}</Text>
              <Text style={[styles.userDate, { color: colors.mutedForeground }]}>
                Créé le {new Date(user.createdAt).toLocaleDateString("fr-FR")}
              </Text>
            </View>
            <View style={styles.userActions}>
              <TouchableOpacity
                onPress={() => {
                  setShowChangePin(user);
                  setChangePinStep("old");
                  setTempOldPin("");
                  setTempNewPin("");
                }}
                style={[styles.actionBtn, { backgroundColor: colors.secondary + "20" }]}
              >
                <Feather name="key" size={16} color={colors.secondary} />
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => handleDelete(user)}
                style={[styles.actionBtn, { backgroundColor: colors.destructive + "15" }]}
              >
                <Feather name="trash-2" size={16} color={colors.destructive} />
              </TouchableOpacity>
            </View>
          </View>
        ))}
      </View>

      <Modal visible={showCreate} animationType="slide" presentationStyle="pageSheet">
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
          <ScrollView
            style={{ flex: 1, backgroundColor: colors.background }}
            contentContainerStyle={styles.modalContent}
            keyboardShouldPersistTaps="handled"
          >
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>Créer un utilisateur</Text>
              <TouchableOpacity onPress={() => setShowCreate(false)}>
                <Feather name="x" size={22} color={colors.text} />
              </TouchableOpacity>
            </View>

            <Text style={[styles.label, { color: colors.mutedForeground }]}>Nom de l'utilisateur</Text>
            <TextInput
              style={[styles.textInput, { borderColor: colors.border, color: colors.text, backgroundColor: colors.card }]}
              value={newUserName}
              onChangeText={setNewUserName}
              placeholder="Ex: Ahmed, Sara..."
              placeholderTextColor={colors.mutedForeground}
            />

            <Text style={[styles.label, { color: colors.mutedForeground }]}>Code PIN secret (4–8 chiffres)</Text>
            <TextInput
              style={[styles.textInput, { borderColor: colors.border, color: colors.text, backgroundColor: colors.card }]}
              value={newUserPin}
              onChangeText={setNewUserPin}
              placeholder="Code PIN"
              placeholderTextColor={colors.mutedForeground}
              keyboardType="numeric"
              secureTextEntry
              maxLength={8}
            />

            <Text style={[styles.label, { color: colors.mutedForeground }]}>Confirmer le code PIN</Text>
            <TextInput
              style={[styles.textInput, { borderColor: colors.border, color: colors.text, backgroundColor: colors.card }]}
              value={confirmPin}
              onChangeText={setConfirmPin}
              placeholder="Répéter le code PIN"
              placeholderTextColor={colors.mutedForeground}
              keyboardType="numeric"
              secureTextEntry
              maxLength={8}
            />

            <TouchableOpacity
              style={[styles.createBtn, { backgroundColor: colors.success }]}
              onPress={handleCreate}
              activeOpacity={0.8}
            >
              <Feather name="check" size={20} color="#fff" />
              <Text style={styles.createBtnText}>Créer le compte</Text>
            </TouchableOpacity>
          </ScrollView>
        </KeyboardAvoidingView>
      </Modal>

      <Modal visible={!!showChangePin} animationType="slide" presentationStyle="pageSheet">
        <ScrollView style={{ flex: 1, backgroundColor: colors.background }} contentContainerStyle={styles.modalContent}>
          <View style={styles.modalHeader}>
            <Text style={[styles.modalTitle, { color: colors.text }]}>
              Changer PIN — {showChangePin?.name}
            </Text>
            <TouchableOpacity onPress={() => { setShowChangePin(null); setChangePinStep("old"); }}>
              <Feather name="x" size={22} color={colors.text} />
            </TouchableOpacity>
          </View>
          <PinPad
            title={changePinStep === "old" ? "Ancien PIN" : changePinStep === "new" ? "Nouveau PIN" : "Confirmer"}
            subtitle={
              changePinStep === "old"
                ? "Entrez l'ancien code PIN"
                : changePinStep === "new"
                ? "Choisissez le nouveau code PIN"
                : "Confirmez le nouveau code PIN"
            }
            onConfirm={handleChangePinFlow}
          />
        </ScrollView>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  header: { paddingHorizontal: 16, paddingVertical: 12 },
  headerText: { color: "#fff", fontSize: 13, fontFamily: "Inter_500Medium" },
  content: { padding: 16, gap: 10 },
  addBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, height: 50, borderRadius: 12 },
  addBtnText: { color: "#fff", fontSize: 15, fontFamily: "Inter_600SemiBold" },
  emptyState: { borderRadius: 14, padding: 32, alignItems: "center", gap: 10, marginTop: 10 },
  emptyText: { fontSize: 14, fontFamily: "Inter_400Regular" },
  userCard: { flexDirection: "row", alignItems: "center", padding: 14, borderRadius: 14, gap: 12, shadowOpacity: 0.04, shadowRadius: 4, elevation: 1 },
  userAvatar: { width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center" },
  userInfo: { flex: 1 },
  userName: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  userDate: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 2 },
  userActions: { flexDirection: "row", gap: 8 },
  actionBtn: { width: 36, height: 36, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  modalContent: { padding: 20, gap: 10, flexGrow: 1 },
  modalHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 20 },
  modalTitle: { fontSize: 18, fontFamily: "Inter_700Bold" },
  label: { fontSize: 13, fontFamily: "Inter_500Medium" },
  textInput: { borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, height: 46, fontSize: 15, fontFamily: "Inter_400Regular" },
  createBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, height: 50, borderRadius: 12, marginTop: 10 },
  createBtnText: { color: "#fff", fontSize: 15, fontFamily: "Inter_600SemiBold" },
});
