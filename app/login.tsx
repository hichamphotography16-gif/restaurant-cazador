import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import React, { useState } from "react";
import {
  Alert,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Feather } from "@expo/vector-icons";

import { AppLogo } from "@/components/AppLogo";
import { PinPad } from "@/components/PinPad";
import { useAuth } from "@/context/AuthContext";
import { useColors } from "@/hooks/useColors";

export default function LoginScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { login } = useAuth();
  const [error, setError] = useState("");

  const handleConfirm = async (pin: string) => {
    const ok = await login(pin);
    if (ok) {
      setError("");
      router.replace("/");
    } else {
      setError("Code PIN incorrect. Accès refusé.");
    }
  };

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const botPad = Platform.OS === "web" ? 34 : insets.bottom;

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={[
        styles.container,
        { paddingTop: topPad + 20, paddingBottom: botPad + 20 },
      ]}
      keyboardShouldPersistTaps="handled"
    >
      <AppLogo size={90} />

      <Text style={[styles.title, { color: colors.primary }]}>Restaurant Cazador</Text>
      <Text style={[styles.subtitle, { color: colors.mutedForeground }]}>
        Gestion des Profits
      </Text>

      <Text style={[styles.devLabel, { color: colors.mutedForeground }]}>
        Application développée par HICHAM BENAMAR
      </Text>

      {error ? (
        <View style={[styles.errorBox, { backgroundColor: "#fde8e8", borderColor: colors.destructive }]}>
          <Feather name="alert-circle" size={16} color={colors.destructive} />
          <Text style={[styles.errorText, { color: colors.destructive }]}>{error}</Text>
        </View>
      ) : null}

      <PinPad
        title="Accès Restreint"
        subtitle="Entrez votre code PIN pour accéder"
        onConfirm={handleConfirm}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    paddingHorizontal: 24,
    gap: 16,
    flexGrow: 1,
  },
  title: {
    fontSize: 26,
    fontFamily: "Inter_700Bold",
    textAlign: "center",
  },
  subtitle: {
    fontSize: 15,
    fontFamily: "Inter_400Regular",
    textAlign: "center",
  },
  devLabel: {
    fontSize: 12,
    fontFamily: "Inter_500Medium",
    textAlign: "center",
    marginBottom: 4,
  },
  errorBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    width: "100%",
    maxWidth: 340,
  },
  errorText: {
    fontSize: 13,
    fontFamily: "Inter_500Medium",
    flex: 1,
  },
});
