"use client";
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { api, refreshSession } from "@/lib/api";
import { switchUser, wipeLocalData } from "@/lib/store";

export type SessionUser = {
  id: string;
  email: string | null;
  name: string;
  role: "candidate" | "recruiter" | "admin";
  emailVerified: boolean;
  isDemo: boolean;
  hasPassword: boolean;
  providers: string[];
  github: { login: string; scope: string; connectedAt: string; private: boolean } | null;
  createdAt: string;
};

type Ctx = {
  status: "loading" | "authenticated" | "anonymous";
  user: SessionUser | null;
  setUser: (u: SessionUser) => void;
  reload: () => Promise<void>;
  signOut: () => Promise<void>;
  deleteAccount: () => Promise<boolean>;
};

const AuthCtx = createContext<Ctx | null>(null);
const REFRESH_EARLY_MS = 2 * 60_000;

const LAST_USER_KEY = "roleproof:last-user";
/** Device-local copy of who is signed in, used only to keep the app usable offline. Cleared on sign-out. */
function rememberUser(u: SessionUser | null) {
  try {
    if (u) localStorage.setItem(LAST_USER_KEY, JSON.stringify(u));
    else localStorage.removeItem(LAST_USER_KEY);
  } catch {
    /* storage unavailable */
  }
}
function lastUser(): SessionUser | null {
  try {
    const raw = localStorage.getItem(LAST_USER_KEY);
    return raw ? (JSON.parse(raw) as SessionUser) : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<Ctx["status"]>("loading");
  const [user, setUserState] = useState<SessionUser | null>(null);
  const expiresAt = useRef(0);
  const loadedFor = useRef<string | null>(null);
  const router = useRouter();
  const path = usePathname();

  const adopt = useCallback(async (u: SessionUser | null, exp?: number) => {
    if (exp) expiresAt.current = exp;
    rememberUser(u);
    if (loadedFor.current !== (u?.id ?? null)) {
      loadedFor.current = u?.id ?? null;
      await switchUser(u?.id ?? null);
    }
    setUserState(u);
    setStatus(u ? "authenticated" : "anonymous");
  }, []);

  const reload = useCallback(async () => {
    let r = await api<{ user: SessionUser; accessExpiresAt: number }>("/api/auth/me");
    if (!r.ok && r.status === 401 && (await refreshSession())) r = await api<{ user: SessionUser; accessExpiresAt: number }>("/api/auth/me");
    // Offline (network error, not a 401): keep the last signed-in user on this device so the installed app still opens.
    // The server still checks every API call; we re-check as soon as the connection returns.
    if (!r.ok && r.status === 0) {
      const last = lastUser();
      if (last) return adopt(last, Date.now() + 60_000);
    }
    await adopt(r.ok ? r.data.user : null, r.ok ? r.data.accessExpiresAt : 0);
  }, [adopt]);

  useEffect(() => {
    const onOnline = () => void reload();
    window.addEventListener("online", onOnline);
    return () => window.removeEventListener("online", onOnline);
  }, [reload]);

  useEffect(() => {
    void reload();
    // reload only once on mount; navigation keeps the same session
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Keep the short-lived access token fresh while the app is open (refresh-token rotation happens server-side).
  useEffect(() => {
    if (status !== "authenticated") return;
    const tick = async () => {
      if (expiresAt.current - Date.now() > REFRESH_EARLY_MS) return;
      const r = await api<{ user: SessionUser; accessExpiresAt: number }>("/api/auth/refresh", { method: "POST" });
      if (r.ok) {
        expiresAt.current = r.data.accessExpiresAt;
        setUserState(r.data.user);
      } else if (r.status === 401 || r.status === 403) {
        await adopt(null);
        router.push(`/login?next=${encodeURIComponent(path)}&expired=1`);
      }
    };
    const id = setInterval(tick, 30_000);
    const onVis = () => document.visibilityState === "visible" && void tick();
    document.addEventListener("visibilitychange", onVis);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [status, adopt, router, path]);

  const signOut = useCallback(async () => {
    await api("/api/auth/logout", { method: "POST" });
    await adopt(null);
    router.push("/login?signedOut=1");
  }, [adopt, router]);

  const deleteAccount = useCallback(async () => {
    const r = await api("/api/auth/account", { method: "DELETE" });
    if (!r.ok) return false;
    rememberUser(null);
    wipeLocalData();
    loadedFor.current = null;
    setUserState(null);
    setStatus("anonymous");
    router.push("/?deleted=1");
    return true;
  }, [router]);

  const setUser = useCallback((u: SessionUser) => void adopt(u, Date.now() + 14 * 60_000), [adopt]);

  return <AuthCtx.Provider value={{ status, user, setUser, reload, signOut, deleteAccount }}>{children}</AuthCtx.Provider>;
}

export function useAuth(): Ctx {
  const c = useContext(AuthCtx);
  if (!c) throw new Error("useAuth must be used inside <AuthProvider>");
  return c;
}
