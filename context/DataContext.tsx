import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { createContext, useCallback, useContext, useEffect, useState } from "react";

export interface Article {
  nom: string;
  quantite: number;
  prix: number;
}

export interface ConsumptionItem {
  article: string;
  quantite: number;
  cout: number;
}

export interface Expenses {
  electricite: number;
  salaires: number;
  publicite: number;
  autres: number;
  autres_description?: string;
}

export interface DayRecord {
  date: string;
  consumption: ConsumptionItem[];
  expenses: Expenses;
  revenue: number;
  userId?: string;
  userName?: string;
}

export interface Purchase {
  id: string;
  date: string;
  items: { article: string; quantite: number; prixUnitaire: number; total: number }[];
  total: number;
  userId: string;
  userName: string;
}

const INVENTORY_KEY = "cazador_inventory";
const RECORDS_KEY = "cazador_records";
const PURCHASES_KEY = "cazador_purchases";
const LOGO_KEY = "cazador_logo_uri";

interface DataContextValue {
  inventory: Article[];
  records: Record<string, DayRecord>;
  purchases: Purchase[];
  logoUri: string | null;
  saveInventory: (items: Article[]) => Promise<void>;
  saveRecord: (date: string, record: DayRecord) => Promise<void>;
  deleteRecord: (date: string) => Promise<void>;
  addPurchase: (purchase: Purchase) => Promise<void>;
  /**
   * Enregistre un achat ET met à jour le stock en ajoutant les quantités achetées.
   * Si l'article existe déjà dans le stock → quantité augmentée, prix mis à jour.
   * Si l'article est nouveau → ajouté au stock automatiquement.
   */
  addPurchaseWithStock: (purchase: Purchase) => Promise<void>;
  /**
   * Enregistre la consommation d'une journée ET ajuste le stock :
   * - Restitue l'ancienne consommation au stock
   * - Déduit la nouvelle consommation du stock
   */
  saveConsumptionWithStock: (
    date: string,
    items: ConsumptionItem[],
    userId?: string,
    userName?: string
  ) => Promise<void>;
  saveLogo: (uri: string | null) => Promise<void>;
  getTodayRecord: () => DayRecord;
  reloadData: () => Promise<void>;
}

const DataContext = createContext<DataContextValue | null>(null);

function todayStr() {
  return new Date().toISOString().split("T")[0];
}

function defaultRecord(): DayRecord {
  return {
    date: todayStr(),
    consumption: [],
    expenses: { electricite: 0, salaires: 0, publicite: 0, autres: 0 },
    revenue: 0,
  };
}

export function DataProvider({ children }: { children: React.ReactNode }) {
  const [inventory, setInventory] = useState<Article[]>([]);
  const [records, setRecords] = useState<Record<string, DayRecord>>({});
  const [purchases, setPurchases] = useState<Purchase[]>([]);
  const [logoUri, setLogoUri] = useState<string | null>(null);

  const reloadData = useCallback(async () => {
    try {
      const [inv, rec, pur, logo] = await Promise.all([
        AsyncStorage.getItem(INVENTORY_KEY),
        AsyncStorage.getItem(RECORDS_KEY),
        AsyncStorage.getItem(PURCHASES_KEY),
        AsyncStorage.getItem(LOGO_KEY),
      ]);
      if (inv) setInventory(JSON.parse(inv));
      if (rec) setRecords(JSON.parse(rec));
      if (pur) setPurchases(JSON.parse(pur));
      if (logo) setLogoUri(logo);
    } catch {}
  }, []);

  useEffect(() => {
    reloadData();
  }, [reloadData]);

  const saveInventory = useCallback(async (items: Article[]) => {
    setInventory(items);
    await AsyncStorage.setItem(INVENTORY_KEY, JSON.stringify(items));
  }, []);

  const saveRecord = useCallback(
    async (date: string, record: DayRecord) => {
      const updated = { ...records, [date]: record };
      setRecords(updated);
      await AsyncStorage.setItem(RECORDS_KEY, JSON.stringify(updated));
    },
    [records]
  );

  const deleteRecord = useCallback(
    async (date: string) => {
      const updated = { ...records };
      delete updated[date];
      setRecords(updated);
      await AsyncStorage.setItem(RECORDS_KEY, JSON.stringify(updated));
    },
    [records]
  );

  const addPurchase = useCallback(
    async (purchase: Purchase) => {
      const updated = [...purchases, purchase];
      setPurchases(updated);
      await AsyncStorage.setItem(PURCHASES_KEY, JSON.stringify(updated));
    },
    [purchases]
  );

  /**
   * Achat : ajoute les quantités au stock.
   * Match par nom (insensible à la casse).
   * Nouveaux articles créés automatiquement dans le stock.
   */
  const addPurchaseWithStock = useCallback(
    async (purchase: Purchase) => {
      const newInv: Article[] = [...inventory];

      for (const item of purchase.items) {
        const key = item.article.trim().toLowerCase();
        const idx = newInv.findIndex((a) => a.nom.trim().toLowerCase() === key);
        if (idx >= 0) {
          newInv[idx] = {
            ...newInv[idx],
            quantite: newInv[idx].quantite + item.quantite,
            prix: item.prixUnitaire,
          };
        } else {
          newInv.push({
            nom: item.article.trim(),
            quantite: item.quantite,
            prix: item.prixUnitaire,
          });
        }
      }

      const newPurchases = [...purchases, purchase];
      setPurchases(newPurchases);
      setInventory(newInv);

      await Promise.all([
        AsyncStorage.setItem(INVENTORY_KEY, JSON.stringify(newInv)),
        AsyncStorage.setItem(PURCHASES_KEY, JSON.stringify(newPurchases)),
      ]);
    },
    [inventory, purchases]
  );

  /**
   * Consommation : ajuste le stock.
   * 1) Restitue l'ancienne consommation de cette date au stock.
   * 2) Déduit la nouvelle consommation du stock (min 0).
   */
  const saveConsumptionWithStock = useCallback(
    async (date: string, newItems: ConsumptionItem[], userId?: string, userName?: string) => {
      const oldRecord = records[date];
      const oldItems: ConsumptionItem[] = oldRecord?.consumption ?? [];

      const stockChanges: Record<string, number> = {};

      for (const item of oldItems) {
        stockChanges[item.article] = (stockChanges[item.article] ?? 0) + item.quantite;
      }
      for (const item of newItems) {
        stockChanges[item.article] = (stockChanges[item.article] ?? 0) - item.quantite;
      }

      const newInv = inventory.map((art) => {
        const delta = stockChanges[art.nom] ?? 0;
        return { ...art, quantite: Math.max(0, art.quantite + delta) };
      });

      const existingRecord = oldRecord ?? {
        date,
        consumption: [],
        expenses: { electricite: 0, salaires: 0, publicite: 0, autres: 0 },
        revenue: 0,
      };
      const updatedRecord: DayRecord = {
        ...existingRecord,
        consumption: newItems,
        userId,
        userName,
      };
      const newRecords = { ...records, [date]: updatedRecord };

      setInventory(newInv);
      setRecords(newRecords);

      await Promise.all([
        AsyncStorage.setItem(INVENTORY_KEY, JSON.stringify(newInv)),
        AsyncStorage.setItem(RECORDS_KEY, JSON.stringify(newRecords)),
      ]);
    },
    [inventory, records]
  );

  const saveLogo = useCallback(async (uri: string | null) => {
    setLogoUri(uri);
    if (uri) {
      await AsyncStorage.setItem(LOGO_KEY, uri);
    } else {
      await AsyncStorage.removeItem(LOGO_KEY);
    }
  }, []);

  const getTodayRecord = useCallback((): DayRecord => {
    const today = todayStr();
    return records[today] ?? defaultRecord();
  }, [records]);

  return (
    <DataContext.Provider
      value={{
        inventory,
        records,
        purchases,
        logoUri,
        saveInventory,
        saveRecord,
        deleteRecord,
        addPurchase,
        addPurchaseWithStock,
        saveConsumptionWithStock,
        saveLogo,
        getTodayRecord,
        reloadData,
      }}
    >
      {children}
    </DataContext.Provider>
  );
}

export function useData() {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error("useData must be used within DataProvider");
  return ctx;
}

export function todayString() {
  return new Date().toISOString().split("T")[0];
}