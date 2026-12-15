"use client";

import React, { createContext, useCallback, useContext, useState } from "react";
import { WagmiProvider } from "wagmi";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import { CheckCircle2, AlertTriangle, Info, X } from "lucide-react";
import { wagmiConfig } from "@/lib/wagmi";

export type ToastTone = "success" | "error" | "info";

interface ToastItem {
  id: string;
  title: string;
  description?: string;
  tone: ToastTone;
}

interface ToastContextValue {
  toast: (item: Omit<ToastItem, "id">) => void;
}

const ToastContext = createContext<ToastContextValue>({
  toast: () => {},
});

export function useToast() {
  return useContext(ToastContext);
}

export function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 10000,
            refetchOnWindowFocus: false,
          },
        },
      })
  );

  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const toast = useCallback((item: Omit<ToastItem, "id">) => {
    const id = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-3), { ...item, id }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  return (
    <WagmiProvider config={wagmiConfig}>
      <QueryClientProvider client={queryClient}>
        <MotionConfig reducedMotion="user">
          <ToastContext.Provider value={{ toast }}>
            {children}
            <div
              aria-live="polite"
              className="fixed bottom-20 lg:bottom-6 right-5 z-[100] flex flex-col gap-2.5 max-w-sm w-full pointer-events-none px-4 sm:px-0"
            >
              <AnimatePresence>
                {toasts.map((t) => (
                  <motion.div
                    key={t.id}
                    initial={{ opacity: 0, y: 16, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 8, scale: 0.96 }}
                    transition={{ type: "spring", stiffness: 380, damping: 28 }}
                    className="pointer-events-auto rounded-2xl bg-[#141318] text-white border border-white/10 shadow-[0_20px_48px_-12px_rgba(0,0,0,0.45)] px-4 py-3.5 flex items-start gap-3"
                  >
                    {t.tone === "success" && (
                      <CheckCircle2 className="w-4 h-4 text-[#36B88A] shrink-0 mt-0.5" />
                    )}
                    {t.tone === "error" && (
                      <AlertTriangle className="w-4 h-4 text-[#E96C75] shrink-0 mt-0.5" />
                    )}
                    {t.tone === "info" && (
                      <Info className="w-4 h-4 text-[#FFC52F] shrink-0 mt-0.5" />
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-white">{t.title}</p>
                      {t.description && (
                        <p className="text-xs text-[#A6A4AE] mt-0.5 leading-relaxed">
                          {t.description}
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => setToasts((prev) => prev.filter((item) => item.id !== t.id))}
                      className="text-[#A6A4AE] hover:text-white transition-colors"
                      aria-label="Dismiss notification"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          </ToastContext.Provider>
        </MotionConfig>
      </QueryClientProvider>
    </WagmiProvider>
  );
}
