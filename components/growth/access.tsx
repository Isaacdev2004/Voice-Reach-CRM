"use client";
import { usePathname } from "next/navigation";
import { useUser } from "@clerk/nextjs";
import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
const Access = createContext(false);
export function GrowthAccessProvider({ children }: { children: ReactNode }) {
  const { user, isLoaded } = useUser(),
    owner = user?.id;
  const pathname = usePathname();
  const [state, setState] = useState<{
    owner: string;
    path: string;
    enabled: boolean;
  } | null>(null);
  useEffect(() => {
    setState(null);
    if (!owner || !isLoaded) return;
    const financial =
      pathname === "/dashboard" || pathname.startsWith("/dashboard/goals");
    if (financial) {
      const entry = performance.getEntriesByType("navigation")[0] as
        | PerformanceNavigationTiming
        | undefined;
      if (!entry) return;
      if (
        new URL(entry.name).pathname !== pathname ||
        window.fbq ||
        window.gtag ||
        document.querySelector(
          "#meta-pixel,#ga4,script[src*='googletagmanager'],script[src*='facebook.net']",
        )
      ) {
        window.location.replace(window.location.href);
        return;
      }
    }
    const c = new AbortController();
    void fetch("/api/growth/access", {
      cache: "no-store",
      signal: c.signal,
      headers: { "X-MyARI-Owner": owner },
    })
      .then(async (r) => {
        const d = await r.json();
        if (!c.signal.aborted)
          setState({
            owner,
            path: pathname,
            enabled: r.ok && d.success === true && d.enabled === true,
          });
      })
      .catch(() => {});
    return () => c.abort();
  }, [owner, isLoaded, pathname]);
  return (
    <Access.Provider
      value={
        !!owner &&
        state?.owner === owner &&
        state.path === pathname &&
        state.enabled
      }
    >
      {children}
    </Access.Provider>
  );
}
export const useGrowthEnabled = () => useContext(Access);
export function GrowthContactLink({ contactId }: { contactId: string }) {
  const enabled = useGrowthEnabled();
  return enabled ? (
    <a
      href={`/dashboard/goals?contactId=${contactId}`}
      className="inline-flex min-h-10 items-center rounded-full border border-outline-variant/30 bg-white px-3 text-sm text-rose-gold-deep"
    >
      Goals & commissions →
    </a>
  ) : null;
}
