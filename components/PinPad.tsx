import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React, { useState } from "react";
import {
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import { useColors } from "@/hooks/useColors";

interface PinPadProps {
  onConfirm: (pin: string) => void;
  onCancel?: () => void;
  title?: string;
  subtitle?: string;
  maxLength?: number;
  confirmLabel?: string;
}

export function PinPad({
  onConfirm,
  onCancel,
  title = "Code d'accès",
  subtitle = "Entrez votre code PIN",
  maxLength = 8,
  confirmLabel = "Confirmer",
}: PinPadProps) {
  const colors = useColors();
  const [pin, setPin] = useState("");

  const press = (digit: string) => {
    if (pin.length < maxLength) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      setPin((p) => p + digit);
    }
  };

  const backspace = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setPin((p) => p.slice(0, -1));
  };

  const confirm = () => {
    if (pin.length >= 4) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      onConfirm(pin);
      setPin("");
    }
  };

  const dots = Array.from({ length: Math.max(4, pin.length + 1) }, (_, i) => i < pin.length);

  const rows = [
    ["7", "8", "9"],
    ["4", "5", "6"],
    ["1", "2", "3"],
  ];

  return (
    <View style={[styles.container, { backgroundColor: colors.card }]}>
      <View style={[styles.header, { backgroundColor: colors.primary }]}>
        <Feather name="lock" size={22} color="#fff" />
        <Text style={styles.headerTitle}>{title}</Text>
        <Text style={styles.headerSubtitle}>{subtitle}</Text>
      </View>

      <View style={styles.dotsRow}>
        {dots.map((filled, i) => (
          <View
            key={i}
            style={[
              styles.dot,
              {
                backgroundColor: filled ? colors.primary : "transparent",
                borderColor: colors.primary,
              },
            ]}
          />
        ))}
      </View>

      <View style={styles.pad}>
        {rows.map((row, ri) => (
          <View key={ri} style={styles.row}>
            {row.map((digit) => (
              <TouchableOpacity
                key={digit}
                style={[styles.key, { backgroundColor: colors.muted }]}
                onPress={() => press(digit)}
                activeOpacity={0.7}
              >
                <Text style={[styles.keyText, { color: colors.text }]}>{digit}</Text>
              </TouchableOpacity>
            ))}
          </View>
        ))}
        <View style={styles.row}>
          <TouchableOpacity
            style={[styles.key, { backgroundColor: colors.destructive }]}
            onPress={backspace}
            activeOpacity={0.7}
          >
            <Feather name="delete" size={22} color="#fff" />
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.key, { backgroundColor: colors.muted }]}
            onPress={() => press("0")}
            activeOpacity={0.7}
          >
            <Text style={[styles.keyText, { color: colors.text }]}>0</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.key, { backgroundColor: colors.success }]}
            onPress={confirm}
            activeOpacity={0.7}
          >
            <Feather name="check" size={22} color="#fff" />
          </TouchableOpacity>
        </View>
      </View>

      {onCancel && (
        <TouchableOpacity
          style={[styles.cancelBtn, { borderColor: colors.border }]}
          onPress={onCancel}
          activeOpacity={0.7}
        >
          <Text style={[styles.cancelText, { color: colors.mutedForeground }]}>Annuler</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: 16,
    overflow: "hidden",
    width: "100%",
    maxWidth: 340,
    alignSelf: "center",
  },
  header: {
    paddingVertical: 20,
    alignItems: "center",
    gap: 6,
  },
  headerTitle: {
    color: "#fff",
    fontSize: 18,
    fontFamily: "Inter_700Bold",
  },
  headerSubtitle: {
    color: "rgba(255,255,255,0.8)",
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    textAlign: "center",
    paddingHorizontal: 16,
  },
  dotsRow: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 14,
    paddingVertical: 20,
  },
  dot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: 2,
  },
  pad: {
    paddingHorizontal: 20,
    paddingBottom: 12,
    gap: 10,
  },
  row: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 12,
  },
  key: {
    width: 72,
    height: 60,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  keyText: {
    fontSize: 22,
    fontFamily: "Inter_600SemiBold",
  },
  cancelBtn: {
    borderTopWidth: 1,
    paddingVertical: 14,
    alignItems: "center",
  },
  cancelText: {
    fontSize: 15,
    fontFamily: "Inter_500Medium",
  },
});
