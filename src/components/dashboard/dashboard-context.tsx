"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";

export interface DashboardUser {
  id: string;
  email: string;
  name: string;
  role: string;
  webauthnCredentialId?: string | null;
  connectedWeb3Address?: string | null;
  globalEmergencyLock: boolean;
}

interface DashboardContextValue {
  user: DashboardUser | null;
  loadingUser: boolean;
  selectedNetwork: "Base" | "Base Sepolia";
  setSelectedNetwork: (net: "Base" | "Base Sepolia") => void;
  pendingApprovalsCount: number;
  refreshSession: () => Promise<void>;
  refreshBadges: () => Promise<void>;
}

const DashboardContext = createContext<DashboardContextValue>({
  user: null,
  loadingUser: true,
  selectedNetwork: "Base",
  setSelectedNetwork: () => {},
  pendingApprovalsCount: 0,
  refreshSession: async () => {},
  refreshBadges: async () => {},
});

export function useDashboard() {
  return useContext(DashboardContext);
}

export function DashboardProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<DashboardUser | null>(null);
  const [loadingUser, setLoadingUser] = useState(true);
  const [selectedNetwork, setSelectedNetwork] = useState<"Base" | "Base Sepolia">("Base");
  const [pendingApprovalsCount, setPendingApprovalsCount] = useState(0);

  const refreshBadges = useCallback(async () => {
    try {
      const res = await fetch("/api/approvals");
      if (res.ok) {
        const data = await res.json();
        setPendingApprovalsCount(data.pending?.length ?? 0);
      }
    } catch {
      // ignore
    }
  }, []);

  const refreshSession = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/me");
      if (res.ok) {
        const data = await res.json();
        setUser(data.user ?? null);
        if (data.user) {
          await refreshBadges();
        }
      } else {
        setUser(null);
      }
    } catch {
      setUser(null);
    } finally {
      setLoadingUser(false);
    }
  }, [refreshBadges]);

  useEffect(() => {
    let active = true;
    fetch("/api/auth/me")
      .then((res) => (res.ok ? res.json() : { user: null }))
      .then(async (data) => {
        if (!active) return;
        setUser(data.user ?? null);
        if (data.user) {
          await refreshBadges();
        }
      })
      .catch(() => {
        if (active) setUser(null);
      })
      .finally(() => {
        if (active) setLoadingUser(false);
      });
    return () => {
      active = false;
    };
  }, [refreshBadges]);

  return (
    <DashboardContext.Provider
      value={{
        user,
        loadingUser,
        selectedNetwork,
        setSelectedNetwork,
        pendingApprovalsCount,
        refreshSession,
        refreshBadges,
      }}
    >
      {children}
    </DashboardContext.Provider>
  );
}
