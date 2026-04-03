import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import React from "react";
import {
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import { useAuth } from "@/context/AuthContext";
import { useData } from "@/context/DataContext";
import { useColors } from "@/hooks/useColors";

function todayStr() {
  return new Date().toISOString().split("T")[0];
}

interface MenuCardProps {
  icon: string;
  title: string;
  description: string;
  color: string;
  onPress: () => void;
}

function MenuCard({ icon, title, description, color, onPress }: MenuCardProps) {
  const colors = useColors();
  return (
    <TouchableOpacity
      style={[styles.card, { backgroundColor: colors.card, shadowColor: color }]}
      onPress={() => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        onPress();
      }}
      activeOpacity={0.8}
    >
      <View style={[styles.cardIcon, { backgroundColor: color }]}>
        <Feather name={icon as any} size={22} color="#fff" />
      </View>
      <View style={styles.cardText}>
        <Text style={[styles.cardTitle, { color: colors.text }]}>{title}</Text>
        <Text style={[styles.cardDesc, { color: colors.mutedForeground }]}>{description}</Text>
      </View>
      <Feather name="chevron-right" size={18} color={colors.mutedForeground} />
    </TouchableOpacity>
  );
}

export default function OwnerDashboard() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { currentUser, logout } = useAuth();
  const { inventory, records } = useData();

  const today = todayStr();
  const todayRec = records[today];
  const nbArticles = inventory.length;
  const nbJournees = Object.keys(records).length;

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const botPad = Platform.OS === "web" ? 34 : insets.bottom;

  const todayProfit = todayRec
    ? (() => {
        const conso = todayRec.consumption.reduce((s, c) => s + c.cout, 0);
        const exp = Object.entries(todayRec.expenses)
          .filter(([k]) => k !== "autres_description")
          .reduce((s, [, v]) => s + (typeof v === "number" ? v : 0), 0);
        return todayRec.revenue - conso - exp;
      })()
    : null;

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={{ paddingBottom: botPad + 20 }}
    >
      <View style={[styles.header, { backgroundColor: colors.owner, paddingTop: topPad + 12 }]}>
        <View style={styles.headerTop}>
          <View>
            <Text style={styles.greeting}>Bienvenue,</Text>
            <Text style={styles.userName}>{currentUser?.name}</Text>
          </View>
          <TouchableOpacity
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              logout();
              router.replace("/login");
            }}
            style={styles.logoutBtn}
          >
            <Feather name="log-out" size={20} color="#fff" />
          </TouchableOpacity>
        </View>

        <Text style={styles.restaurantName}>Restaurant Cazador</Text>
        <Text style={styles.devLabel}>Application développée par HICHAM BENAMAR</Text>

        <View style={styles.statsRow}>
          <View style={styles.statBox}>
            <Text style={styles.statValue}>{nbArticles}</Text>
            <Text style={styles.statLabel}>Articles</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statBox}>
            <Text style={styles.statValue}>{nbJournees}</Text>
            <Text style={styles.statLabel}>Journées</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statBox}>
            <Text
              style={[
                styles.statValue,
                {
                  color:
                    todayProfit !== null
                      ? todayProfit >= 0
                        ? "#2ecc71"
                        : "#e74c3c"
                      : "#fff",
                },
              ]}
            >
              {todayProfit !== null
                ? `${todayProfit >= 0 ? "+" : ""}${todayProfit.toFixed(0)}`
                : "—"}
            </Text>
            <Text style={styles.statLabel}>Profit du jour (DA)</Text>
          </View>
        </View>
      </View>

      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: colors.mutedForeground }]}>
          FONCTIONS PRINCIPALES
        </Text>

        <MenuCard
          icon="package"
          title="Gérer le Stock"
          description="Ajouter, modifier et supprimer des articles"
          color="#2980b9"
          onPress={() => router.push("/(owner)/stock")}
        />
        <MenuCard
          icon="clipboard"
          title="Consommation Quotidienne"
          description="Enregistrer les quantités utilisées aujourd'hui"
          color="#27ae60"
          onPress={() => router.push("/(owner)/consumption")}
        />
        <MenuCard
          icon="credit-card"
          title="Dépenses du Jour"
          description="Électricité, salaires, publicité, autres dépenses"
          color="#e67e22"
          onPress={() => router.push("/(owner)/expenses")}
        />
        <MenuCard
          icon="trending-up"
          title="Revenu & Calcul du Profit"
          description="Saisir le revenu et calculer le bénéfice net"
          color="#16a085"
          onPress={() => router.push("/(owner)/profit")}
        />
        <MenuCard
          icon="bar-chart-2"
          title="Rapports"
          description="Rapports quotidien, hebdomadaire et mensuel"
          color="#8e44ad"
          onPress={() => router.push("/(owner)/reports")}
        />
        <MenuCard
          icon="edit-3"
          title="Corriger / Supprimer"
          description="Modifier ou supprimer des enregistrements passés"
          color="#c0392b"
          onPress={() => router.push("/(owner)/correction")}
        />
      </View>

      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: colors.mutedForeground }]}>
          ADMINISTRATION
        </Text>
        <MenuCard
          icon="users"
          title="Gestion des Utilisateurs"
          description="Créer et gérer les comptes utilisateurs"
          color="#2c3e50"
          onPress={() => router.push("/(owner)/users")}
        />
        <MenuCard
          icon="activity"
          title="Rapport d'Activité"
          description="Historique des actions de tous les utilisateurs"
          color="#1abc9c"
          onPress={() => router.push("/(owner)/activity")}
        />
        <MenuCard
          icon="settings"
          title="Paramètres"
          description="Code PIN, serveur local, configuration"
          color="#7f8c8d"
          onPress={() => router.push("/(owner)/settings")}
        />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  headerTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 2,
  },
  greeting: {
    color: "rgba(255,255,255,0.75)",
    fontSize: 13,
    fontFamily: "Inter_400Regular",
  },
  userName: {
    color: "#fff",
    fontSize: 20,
    fontFamily: "Inter_700Bold",
  },
  restaurantName: {
    color: "#fff",
    fontSize: 17,
    fontFamily: "Inter_600SemiBold",
    marginBottom: 2,
  },
  devLabel: {
    color: "rgba(255,255,255,0.6)",
    fontSize: 11,
    fontFamily: "Inter_400Regular",
    marginBottom: 14,
  },
  logoutBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.15)",
    alignItems: "center",
    justifyContent: "center",
  },
  statsRow: {
    flexDirection: "row",
    backgroundColor: "rgba(255,255,255,0.12)",
    borderRadius: 14,
    padding: 14,
    alignItems: "center",
  },
  statBox: { flex: 1, alignItems: "center" },
  statValue: {
    color: "#fff",
    fontSize: 20,
    fontFamily: "Inter_700Bold",
  },
  statLabel: {
    color: "rgba(255,255,255,0.7)",
    fontSize: 10,
    fontFamily: "Inter_400Regular",
    textAlign: "center",
    marginTop: 2,
  },
  statDivider: {
    width: 1,
    height: 36,
    backgroundColor: "rgba(255,255,255,0.2)",
  },
  section: { paddingHorizontal: 16, paddingTop: 20, gap: 10 },
  sectionTitle: {
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
    letterSpacing: 1,
    marginBottom: 2,
  },
  card: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    borderRadius: 14,
    gap: 14,
    shadowOpacity: 0.08,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  cardIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  cardText: { flex: 1 },
  cardTitle: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  cardDesc: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 2 },
});
