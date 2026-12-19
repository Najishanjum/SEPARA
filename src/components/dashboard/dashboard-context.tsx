"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { signOutFirebase } from "@/lib/firebase/client";

export interface DashboardUser {
  id: string;
  email: string;
  name: string;
  role: string;
  webauthnCredentialId?: string | null;
  connectedWeb3Address?: string | null;
  globalEmergencyLock: boolean;
}

export interface DashboardReferralSummary {
  referralCode: string;
  referralCount: number;
  rewardThreshold: number;
  rewardsUnlocked: boolean;
  remainingForReward: number;
  referredBy: string | null;
}

export type AuthProviderMode = "FIREBASE" | "DEMO" | "SUPABASE" | "LOCAL" | null;

interface DashboardContextValue {
  user: DashboardUser | null;
  referral: DashboardReferralSummary | null;
  loadingUser: boolean;
  supabaseConfigured: boolean;
  firebaseConfigured: boolean;
  authProvider: AuthProviderMode;
  signInProvider: string | null;
  selectedNetwork: "Base" | "Base Sepolia";
  setSelectedNetwork: (net: "Base" | "Base Sepolia") => void;
  pendingApprovalsCount: number;
  refreshSession: () => Promise<void>;
  refreshBadges: () => Promise<void>;
  signOut: () => Promise<void>;
}

const DashboardContext = createContext<DashboardContextValue>({
  user: null,
  referral: null,
  loadingUser: true,
  supabaseConfigured: false,
  firebaseConfigured: false,
  authProvider: null,
  signInProvider: null,
  selectedNetwork: "Base",
  setSelectedNetwork: () => {},
  pendingApprovalsCount: 0,
  refreshSession: async () => {},
  refreshBadges: async () => {},
  signOut: async () => {},
});

export function useDashboard() {
  return useContext(DashboardContext);
}

export function DashboardProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<DashboardUser | null>(null);
  const [referral, setReferral] = useState<DashboardReferralSummary | null>(null);
  const [loadingUser, setLoadingUser] = useState(true);
  const [supabaseConfigured, setSupabaseConfigured] = useState(false);
  const [firebaseConfigured, setFirebaseConfigured] = useState(false);
  const [authProvider, setAuthProvider] = useState<AuthProviderMode>(null);
  const [signInProvider, setSignInProvider] = useState<string | null>(null);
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
        setSupabaseConfigured(Boolean(data.supabaseConfigured));
        setFirebaseConfigured(Boolean(data.firebaseConfigured));
        setAuthProvider(data.authProvider ?? null);
        setSignInProvider(data.signInProvider ?? null);
        setReferral(data.referral ?? null);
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
        setSupabaseConfigured(Boolean(meData.supabaseConfigured));
        setFirebaseConfigured(Boolean(meData.firebaseConfigured));
        setAuthProvider(meData.authProvider ?? "DEMO");
        setSignInProvider(meData.signInProvider ?? null);
        setReferral(meData.referral ?? null);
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

  const signOut = useCallback(async () => {
    await signOutFirebase();
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    setReferral(null);
    setAuthProvider(null);
    setSignInProvider(null);
    setPendingApprovalsCount(0);
  }, []);

  useEffect(() => {
    let active = true;
    async function initSession() {
      try {
        const res = await fetch("/api/auth/me");
        const data = res.ok ? await res.json() : { user: null };
        if (!active) return;
        setSupabaseConfigured(Boolean(data.supabaseConfigured));
        setFirebaseConfigured(Boolean(data.firebaseConfigured));
        setAuthProvider(data.authProvider ?? null);
        setSignInProvider(data.signInProvider ?? null);
        setReferral(data.referral ?? null);
        if (data.user) {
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
          setSupabaseConfigured(Boolean(meJson.supabaseConfigured));
          setFirebaseConfigured(Boolean(meJson.firebaseConfigured));
          setAuthProvider(meJson.authProvider ?? "DEMO");
          setSignInProvider(meJson.signInProvider ?? null);
          setReferral(meJson.referral ?? null);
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
        referral,
        loadingUser,
        supabaseConfigured,
        firebaseConfigured,
        authProvider,
        signInProvider,
        selectedNetwork,
        setSelectedNetwork,
        pendingApprovalsCount,
        refreshSession,
        refreshBadges,
        signOut,
      }}
    >
      {children}
    </DashboardContext.Provider>
  );
}
