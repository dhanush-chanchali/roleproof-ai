import { LogoMark } from "./logo";
export function Footer() {
  return (
    <footer className="mt-24 border-t">
      <div className="container flex flex-col items-center justify-between gap-3 py-8 text-[13px] text-subtle sm:flex-row">
        <span className="flex items-center gap-2">
          <LogoMark className="size-5" /> RoleProof AI — Don&apos;t just claim your skills. Prove them.
        </span>
        <span>
          Built for <span className="font-medium text-muted">Techsnap</span> × <span className="font-medium text-muted">Student Tribe</span>
        </span>
      </div>
    </footer>
  );
}
