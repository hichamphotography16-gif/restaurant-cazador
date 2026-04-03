import { Feather } from "@expo/vector-icons";
import React from "react";
import { Image, StyleSheet, View } from "react-native";

import { useData } from "@/context/DataContext";
import { useColors } from "@/hooks/useColors";

interface AppLogoProps {
  size?: number;
}

export function AppLogo({ size = 90 }: AppLogoProps) {
  const colors = useColors();
  const { logoUri } = useData();
  const radius = size * 0.27;

  if (logoUri) {
    return (
      <Image
        source={{ uri: logoUri }}
        style={[styles.image, { width: size, height: size, borderRadius: radius }]}
        resizeMode="cover"
      />
    );
  }

  return (
    <View
      style={[
        styles.defaultBox,
        {
          width: size,
          height: size,
          borderRadius: radius,
          backgroundColor: colors.primary,
        },
      ]}
    >
      <Feather name="coffee" size={size * 0.48} color="#fff" />
    </View>
  );
}

const styles = StyleSheet.create({
  defaultBox: {
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOpacity: 0.15,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
  image: {
    shadowColor: "#000",
    shadowOpacity: 0.15,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
});
