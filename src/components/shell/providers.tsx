"use client";
import { ThemeProvider } from "next-themes";
import { Toaster } from "sonner";
import { TooltipProvider } from "@/components/ui/tooltip";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider attribute="class" defaultTheme="dark" enableSystem={false} disableTransitionOnChange>
      <TooltipProvider>
        {children}
        <Toaster position="top-center" theme="system" toastOptions={{ classNames: { toast: "!rounded-xl !border !border-border !bg-surface !text-fg !shadow-lift", description: "!text-muted" } }} />
      </TooltipProvider>
    </ThemeProvider>
  );
}
