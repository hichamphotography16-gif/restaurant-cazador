import { Stack } from "expo-router";
import React from "react";
import { useColors } from "@/hooks/useColors";

export default function UserLayout() {
  const colors = useColors();
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: colors.user },
        headerTintColor: "#fff",
        headerTitleStyle: { fontFamily: "Inter_600SemiBold", fontSize: 17 },
        headerBackTitle: "Retour",
      }}
    >
      <Stack.Screen name="dashboard" options={{ title: "Mon Espace", headerShown: false }} />
      <Stack.Screen name="consumption" options={{ title: "Consommation Quotidienne" }} />
      <Stack.Screen name="purchases" options={{ title: "Enregistrer un Achat" }} />
    </Stack>
  );
}
