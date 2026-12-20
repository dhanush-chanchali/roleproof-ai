"use client";
import * as S from "@radix-ui/react-switch";
import { cn } from "@/lib/utils";
export function Switch({ className, ...p }: S.SwitchProps) {
  return (
    <S.Root className={cn("peer inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full bg-border p-0.5 transition-colors data-[state=checked]:bg-accent", className)} {...p}>
      <S.Thumb className="block size-4 rounded-full bg-white shadow-sm transition-transform data-[state=checked]:translate-x-4 data-[state=checked]:bg-accent-fg" />
    </S.Root>
  );
}
