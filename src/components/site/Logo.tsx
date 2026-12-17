import { Link } from "@tanstack/react-router";
import { cn } from "@/lib/utils";

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={cn("size-9", className)} aria-hidden="true">
      <rect width="64" height="64" rx="18" fill="oklch(0.36 0.085 155)" />
      <path d="M20 36c0-9 6-16 16-17l-3-4m3 4-4 3" fill="none" stroke="oklch(0.93 0.115 98)" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M44 28c0 9-6 16-16 17l3 4m-3-4 4-3" fill="none" stroke="oklch(0.99 0.01 120)" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Logo({ className, light }: { className?: string; light?: boolean }) {
  return (
    <Link to="/" className={cn("flex items-center gap-2.5", className)} aria-label="ReUse Connect home">
      <LogoMark />
      <span className={cn("font-display text-xl font-bold tracking-tight", light ? "text-charcoal-foreground" : "text-foreground")}>
        ReUse <span className={light ? "text-sun" : "text-emerald"}>Connect</span>
      </span>
    </Link>
  );
}
