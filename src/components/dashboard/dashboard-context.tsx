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
        if (data.user) {
          setUser(data.user);
          await refreshBadges();
          return;
        }
      }
      // Auto-enter Demo Account view so /dashboard always opens directly without an auth wall
      const demoLogin = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ demo: true }),
      });
      if (demoLogin.ok) {
        const meRes = await fetch("/api/auth/me");
        const meData = meRes.ok ? await meRes.json() : { user: null };
        setUser(
          meData.user ?? {
            id: "demo_owner_separa",
            email: "demo@separa.security",
            name: "Alex Mercer (Demo Owner)",
            role: "OWNER",
            globalEmergencyLock: false,
          }
        );
        await refreshBadges();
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
    async function initSession() {
      try {
        const res = await fetch("/api/auth/me");
        const data = res.ok ? await res.json() : { user: null };
        if (data.user) {
          if (!active) return;
          setUser(data.user);
          await refreshBadges();
          return;
        }
        // Automatically launch Demo View so visitors see the full dashboard immediately
        const demoRes = await fetch("/api/auth/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ demo: true }),
        });
        if (!active) return;
        if (demoRes.ok) {
          const demoJson = await demoRes.json();
          const meRes = await fetch("/api/auth/me");
          const meJson = meRes.ok ? await meRes.json() : { user: null };
          if (!active) return;
          setUser(
            meJson.user ?? {
              id: demoJson.user?.id || "demo_owner_separa",
              email: demoJson.user?.email || "demo@separa.security",
              name: demoJson.user?.name || "Alex Mercer (Demo Owner)",
              role: "OWNER",
              globalEmergencyLock: false,
            }
          );
          await refreshBadges();
        }
      } catch {
        if (active) setUser(null);
      } finally {
        if (active) setLoadingUser(false);
      }
    }
    void initSession();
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
