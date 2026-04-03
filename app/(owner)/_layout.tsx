import { Stack } from "expo-router";
import React from "react";
import { useColors } from "@/hooks/useColors";

export default function OwnerLayout() {
  const colors = useColors();
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: colors.owner },
        headerTintColor: "#fff",
        headerTitleStyle: { fontFamily: "Inter_600SemiBold", fontSize: 17 },
        headerBackTitle: "Retour",
      }}
    >
      <Stack.Screen name="dashboard" options={{ title: "Tableau de Bord", headerShown: false }} />
      <Stack.Screen name="stock" options={{ title: "Gérer le Stock" }} />
      <Stack.Screen name="consumption" options={{ title: "Consommation Quotidienne" }} />
      <Stack.Screen name="expenses" options={{ title: "Dépenses du Jour" }} />
      <Stack.Screen name="profit" options={{ title: "Revenu & Calcul du Profit" }} />
      <Stack.Screen name="reports" options={{ title: "Rapports" }} />
      <Stack.Screen name="correction" options={{ title: "Corriger / Supprimer" }} />
      <Stack.Screen name="users" options={{ title: "Gestion des Utilisateurs" }} />
      <Stack.Screen name="activity" options={{ title: "Rapport d'Activité" }} />
      <Stack.Screen name="settings" options={{ title: "Paramètres" }} />
    </Stack>
  );
}
