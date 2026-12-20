import Link from "next/link";
import { Compass } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="container grid min-h-[60vh] place-items-center py-16">
      <div className="max-w-md text-center">
        <div className="mx-auto grid size-14 place-items-center rounded-2xl bg-surface-2 text-muted ring-1 ring-inset ring-border"><Compass className="size-6" /></div>
        <h1 className="mt-5 text-h1">Nothing here</h1>
        <p className="mt-2 text-[14px] leading-relaxed text-muted">This page doesn&apos;t exist — or, if it was a shared dossier link, it has expired or the candidate revoked it.</p>
        <div className="mt-6 flex justify-center gap-2">
          <Button asChild><Link href="/">Go home</Link></Button>
          <Button variant="secondary" asChild><Link href="/dashboard">Dashboard</Link></Button>
        </div>
      </div>
    </div>
  );
}
