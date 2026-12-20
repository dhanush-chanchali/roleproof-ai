"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { useAuth, type SessionUser } from "./auth-provider";

/** Creates a guest account (real JWT session) and opens the app. */
export function useDemoLogin() {
  const [busy, setBusy] = useState(false);
  const { setUser } = useAuth();
  const router = useRouter();
  async function start(next = "/dashboard?welcome=demo") {
    setBusy(true);
    const r = await api<{ user: SessionUser }>("/api/auth/demo", { method: "POST" });
    setBusy(false);
    if (!r.ok) return toast.error(r.error);
    setUser(r.data.user);
    router.push(next);
  }
  return { busy, start };
}
