import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import * as ImagePicker from "expo-image-picker";
import { router } from "expo-router";
import React, { useState } from "react";
import {
  Alert,
  Image,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import { PinPad } from "@/components/PinPad";
import { useAuth } from "@/context/AuthContext";
import { useData } from "@/context/DataContext";
import { useColors } from "@/hooks/useColors";

type PinStep = "old" | "new" | "confirm";

export default function SettingsScreen() {
  const colors = useColors();
  const { logout, changeOwnerPin } = useAuth();
  const { logoUri, saveLogo } = useData();

  const [showChangePinModal, setShowChangePinModal] = useState(false);
  const [pinStep, setPinStep] = useState<PinStep>("old");
  const [tempOldPin, setTempOldPin] = useState("");
  const [tempNewPin, setTempNewPin] = useState("");

  const handlePinFlow = (pin: string) => {
    if (pinStep === "old") {
      setTempOldPin(pin);
      setPinStep("new");
    } else if (pinStep === "new") {
      if (pin.length < 4) {
        Alert.alert("PIN trop court", "Minimum 4 chiffres.");
        return;
      }
      setTempNewPin(pin);
      setPinStep("confirm");
    } else {
      if (pin !== tempNewPin) {
        Alert.alert("PIN différents", "Les codes ne correspondent pas.");
        setPinStep("new");
        return;
      }
      changeOwnerPin(tempOldPin, tempNewPin).then((ok) => {
        if (ok) {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          setShowChangePinModal(false);
          setPinStep("old");
          Alert.alert("Succès", "Code PIN modifié avec succès.");
        } else {
          Alert.alert("Ancien PIN incorrect", "Le code PIN actuel est incorrect.");
          setPinStep("old");
        }
      });
    }
  };

  const handleChangeLogo = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== "granted") {
      Alert.alert(
        "Permission refusée",
        "Veuillez autoriser l'accès à la galerie dans les paramètres de votre téléphone."
      );
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });

    if (!result.canceled && result.assets.length > 0) {
      const uri = result.assets[0].uri;
      await saveLogo(uri);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      Alert.alert("Logo mis à jour", "Le logo de l'application a été changé avec succès.");
    }
  };

  const handleRemoveLogo = () => {
    Alert.alert(
      "Supprimer le logo",
      "Voulez-vous revenir au logo par défaut ?",
      [
        { text: "Annuler", style: "cancel" },
        {
          text: "Supprimer",
          style: "destructive",
          onPress: async () => {
            await saveLogo(null);
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
          },
        },
      ]
    );
  };

  const SettingRow = ({
    icon,
    label,
    subtitle,
    color,
    onPress,
  }: {
    icon: string;
    label: string;
    subtitle?: string;
    color: string;
    onPress: () => void;
  }) => (
    <TouchableOpacity
      style={[styles.settingRow, { backgroundColor: colors.card }]}
      onPress={onPress}
      activeOpacity={0.8}
    >
      <View style={[styles.settingIcon, { backgroundColor: color + "20" }]}>
        <Feather name={icon as any} size={20} color={color} />
      </View>
      <View style={styles.settingText}>
        <Text style={[styles.settingLabel, { color: colors.text }]}>{label}</Text>
        {subtitle && (
          <Text style={[styles.settingSubtitle, { color: colors.mutedForeground }]}>
            {subtitle}
          </Text>
        )}
      </View>
      <Feather name="chevron-right" size={18} color={colors.mutedForeground} />
    </TouchableOpacity>
  );

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.background }}>
      <View style={styles.content}>

        <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>LOGO DE L'APPLICATION</Text>

        <View style={[styles.logoCard, { backgroundColor: colors.card }]}>
          <View style={styles.logoPreviewArea}>
            {logoUri ? (
              <Image
                source={{ uri: logoUri }}
                style={[styles.logoPreview, { borderColor: colors.border }]}
                resizeMode="cover"
              />
            ) : (
              <View style={[styles.logoDefault, { backgroundColor: colors.primary }]}>
                <Feather name="coffee" size={32} color="#fff" />
              </View>
            )}
            <View style={{ flex: 1 }}>
              <Text style={[styles.logoTitle, { color: colors.text }]}>
                {logoUri ? "Logo personnalisé" : "Logo par défaut"}
              </Text>
              <Text style={[styles.logoSub, { color: colors.mutedForeground }]}>
                Le logo s'affiche sur l'écran de connexion et le tableau de bord
              </Text>
            </View>
          </View>

          <View style={styles.logoBtns}>
            <TouchableOpacity
              style={[styles.logoBtn, { backgroundColor: colors.primary }]}
              onPress={handleChangeLogo}
              activeOpacity={0.8}
            >
              <Feather name="image" size={16} color="#fff" />
              <Text style={styles.logoBtnText}>
                {logoUri ? "Changer le logo" : "Choisir un logo"}
              </Text>
            </TouchableOpacity>

            {logoUri && (
              <TouchableOpacity
                style={[styles.logoBtn, { backgroundColor: colors.destructive }]}
                onPress={handleRemoveLogo}
                activeOpacity={0.8}
              >
                <Feather name="trash-2" size={16} color="#fff" />
                <Text style={styles.logoBtnText}>Supprimer</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>

        <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>SÉCURITÉ</Text>
        <SettingRow
          icon="key"
          label="Changer le code PIN propriétaire"
          subtitle="Code d'accès principal au compte"
          color={colors.owner}
          onPress={() => {
            setPinStep("old");
            setTempOldPin("");
            setTempNewPin("");
            setShowChangePinModal(true);
          }}
        />

        <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>SYNCHRONISATION</Text>
        <View style={[styles.infoCard, { backgroundColor: colors.card }]}>
          <Feather name="wifi" size={20} color={colors.secondary} />
          <View style={{ flex: 1 }}>
            <Text style={[styles.infoTitle, { color: colors.text }]}>Serveur local</Text>
            <Text style={[styles.infoText, { color: colors.mutedForeground }]}>
              Les utilisateurs se connectent via l'application avec leurs codes PIN et envoient leurs données directement à votre compte. Les données sont synchronisées automatiquement.
            </Text>
          </View>
        </View>

        <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>APPLICATION</Text>
        <View style={[styles.infoCard, { backgroundColor: colors.card }]}>
          <Feather name="info" size={20} color={colors.mutedForeground} />
          <View style={{ flex: 1 }}>
            <Text style={[styles.infoTitle, { color: colors.text }]}>Restaurant Cazador</Text>
            <Text style={[styles.infoText, { color: colors.mutedForeground }]}>
              Application développée par HICHAM BENAMAR{"\n"}Gestion des Profits — Restaurant{"\n"}Devise : Dinar Algérien (DA)
            </Text>
          </View>
        </View>

        <TouchableOpacity
          style={[styles.logoutBtn, { borderColor: colors.destructive }]}
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
            logout();
            router.replace("/login");
          }}
          activeOpacity={0.8}
        >
          <Feather name="log-out" size={18} color={colors.destructive} />
          <Text style={[styles.logoutText, { color: colors.destructive }]}>Se déconnecter</Text>
        </TouchableOpacity>
      </View>

      <Modal visible={showChangePinModal} animationType="slide" presentationStyle="pageSheet">
        <ScrollView
          style={{ flex: 1, backgroundColor: colors.background }}
          contentContainerStyle={styles.modalContent}
        >
          <View style={styles.modalHeader}>
            <Text style={[styles.modalTitle, { color: colors.text }]}>
              Changer le PIN propriétaire
            </Text>
            <TouchableOpacity onPress={() => setShowChangePinModal(false)}>
              <Feather name="x" size={22} color={colors.text} />
            </TouchableOpacity>
          </View>
          <PinPad
            title={
              pinStep === "old" ? "Ancien PIN" : pinStep === "new" ? "Nouveau PIN" : "Confirmer"
            }
            subtitle={
              pinStep === "old"
                ? "Entrez votre code PIN actuel"
                : pinStep === "new"
                ? "Choisissez un nouveau code PIN"
                : "Confirmez le nouveau code PIN"
            }
            onConfirm={handlePinFlow}
          />
        </ScrollView>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, gap: 10 },
  sectionLabel: {
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
    letterSpacing: 1,
    marginTop: 10,
    marginBottom: 2,
  },
  logoCard: {
    borderRadius: 14,
    padding: 14,
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 1,
    gap: 14,
  },
  logoPreviewArea: { flexDirection: "row", alignItems: "center", gap: 14 },
  logoPreview: { width: 70, height: 70, borderRadius: 18, borderWidth: 1 },
  logoDefault: {
    width: 70,
    height: 70,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  logoTitle: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  logoSub: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 4, lineHeight: 18 },
  logoBtns: { flexDirection: "row", gap: 10 },
  logoBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
    flex: 1,
    justifyContent: "center",
  },
  logoBtnText: { color: "#fff", fontSize: 13, fontFamily: "Inter_600SemiBold" },
  settingRow: {
    flexDirection: "row",
    alignItems: "center",
    padding: 14,
    borderRadius: 14,
    gap: 12,
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 1,
  },
  settingIcon: { width: 44, height: 44, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  settingText: { flex: 1 },
  settingLabel: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  settingSubtitle: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 2 },
  infoCard: {
    flexDirection: "row",
    padding: 14,
    borderRadius: 14,
    gap: 12,
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 1,
  },
  infoTitle: { fontSize: 14, fontFamily: "Inter_600SemiBold", marginBottom: 4 },
  infoText: { fontSize: 13, fontFamily: "Inter_400Regular", lineHeight: 20 },
  logoutBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    height: 50,
    borderRadius: 12,
    borderWidth: 1.5,
    marginTop: 10,
  },
  logoutText: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  modalContent: { padding: 20, gap: 10, flexGrow: 1 },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20,
  },
  modalTitle: { fontSize: 18, fontFamily: "Inter_700Bold" },
});
