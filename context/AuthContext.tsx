import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { createContext, useCallback, useContext, useEffect, useState } from "react";

export type UserRole = "owner" | "user";

export interface AppUser {
  id: string;
  name: string;
  pin: string;
  role: UserRole;
  createdAt: string;
}

interface AuthState {
  currentUser: AppUser | null;
  isLoading: boolean;
  users: AppUser[];
}

interface AuthContextValue extends AuthState {
  login: (pin: string) => Promise<boolean>;
  logout: () => void;
  createUser: (name: string, pin: string) => Promise<boolean>;
  updateUserPin: (userId: string, oldPin: string, newPin: string) => Promise<boolean>;
  deleteUser: (userId: string) => Promise<boolean>;
  changeOwnerPin: (oldPin: string, newPin: string) => Promise<boolean>;
}

const USERS_KEY = "cazador_users";
const DEFAULT_OWNER_PIN = "1234";
const OWNER_ID = "owner_001";

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [currentUser, setCurrentUser] = useState<AppUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [users, setUsers] = useState<AppUser[]>([]);

  const loadUsers = useCallback(async () => {
    try {
      const stored = await AsyncStorage.getItem(USERS_KEY);
      if (stored) {
        const parsed: AppUser[] = JSON.parse(stored);
        setUsers(parsed);
        return parsed;
      } else {
        const defaultOwner: AppUser = {
          id: OWNER_ID,
          name: "Propriétaire",
          pin: DEFAULT_OWNER_PIN,
          role: "owner",
          createdAt: new Date().toISOString(),
        };
        await AsyncStorage.setItem(USERS_KEY, JSON.stringify([defaultOwner]));
        setUsers([defaultOwner]);
        return [defaultOwner];
      }
    } catch {
      return [];
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const login = useCallback(async (pin: string): Promise<boolean> => {
    const allUsers = await loadUsers();
    const found = allUsers.find((u) => u.pin === pin);
    if (found) {
      setCurrentUser(found);
      return true;
    }
    return false;
  }, [loadUsers]);

  const logout = useCallback(() => {
    setCurrentUser(null);
  }, []);

  const createUser = useCallback(async (name: string, pin: string): Promise<boolean> => {
    try {
      const stored = await AsyncStorage.getItem(USERS_KEY);
      const allUsers: AppUser[] = stored ? JSON.parse(stored) : [];

      if (allUsers.find((u) => u.pin === pin)) return false;

      const newUser: AppUser = {
        id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
        name: name.trim(),
        pin,
        role: "user",
        createdAt: new Date().toISOString(),
      };

      const updated = [...allUsers, newUser];
      await AsyncStorage.setItem(USERS_KEY, JSON.stringify(updated));
      setUsers(updated);
      return true;
    } catch {
      return false;
    }
  }, []);

  const updateUserPin = useCallback(async (userId: string, oldPin: string, newPin: string): Promise<boolean> => {
    try {
      const stored = await AsyncStorage.getItem(USERS_KEY);
      const allUsers: AppUser[] = stored ? JSON.parse(stored) : [];
      const user = allUsers.find((u) => u.id === userId);
      if (!user || user.pin !== oldPin) return false;

      user.pin = newPin;
      await AsyncStorage.setItem(USERS_KEY, JSON.stringify(allUsers));
      setUsers([...allUsers]);
      return true;
    } catch {
      return false;
    }
  }, []);

  const deleteUser = useCallback(async (userId: string): Promise<boolean> => {
    try {
      const stored = await AsyncStorage.getItem(USERS_KEY);
      const allUsers: AppUser[] = stored ? JSON.parse(stored) : [];
      const updated = allUsers.filter((u) => u.id !== userId);
      await AsyncStorage.setItem(USERS_KEY, JSON.stringify(updated));
      setUsers(updated);
      return true;
    } catch {
      return false;
    }
  }, []);

  const changeOwnerPin = useCallback(async (oldPin: string, newPin: string): Promise<boolean> => {
    try {
      const stored = await AsyncStorage.getItem(USERS_KEY);
      const allUsers: AppUser[] = stored ? JSON.parse(stored) : [];
      const owner = allUsers.find((u) => u.role === "owner");
      if (!owner || owner.pin !== oldPin) return false;

      owner.pin = newPin;
      await AsyncStorage.setItem(USERS_KEY, JSON.stringify(allUsers));
      setUsers([...allUsers]);
      if (currentUser?.role === "owner") {
        setCurrentUser({ ...currentUser, pin: newPin });
      }
      return true;
    } catch {
      return false;
    }
  }, [currentUser]);

  return (
    <AuthContext.Provider
      value={{
        currentUser,
        isLoading,
        users,
        login,
        logout,
        createUser,
        updateUserPin,
        deleteUser,
        changeOwnerPin,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
