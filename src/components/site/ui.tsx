import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { ITEM_STATUS, REQUEST_STATUS, type ItemStatus, type RequestStatus } from "@/lib/constants";

export function PageHeader({ title, description, action }: { title: string; description?: string; action?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0">
        <h1 className="text-2xl font-bold sm:text-3xl">{title}</h1>
        {description && <p className="mt-1 text-muted-foreground">{description}</p>}
      </div>
      {action}
    </div>
  );
}

export function EmptyState({ icon: Icon, title, text, action }: { icon: LucideIcon; title: string; text?: string; action?: ReactNode }) {
  return (
    <div className="rounded-2xl border border-dashed bg-muted/40 px-6 py-12 text-center">
      <div className="mx-auto grid size-14 place-items-center rounded-full bg-accent text-accent-foreground"><Icon className="size-6" /></div>
      <h2 className="mt-4 text-lg font-semibold">{title}</h2>
      {text && <p className="mx-auto mt-1 max-w-md text-sm text-muted-foreground">{text}</p>}
      {action && <div className="mt-5 flex justify-center gap-2">{action}</div>}
    </div>
  );
}

export function StatCard({ icon: Icon, label, value, hint, tone = "plain" }: { icon: LucideIcon; label: string; value: ReactNode; hint?: string; tone?: "plain" | "forest" | "sun" }) {
  return (
    <div className={cn("rounded-2xl border p-5 shadow-xs", tone === "forest" && "border-transparent bg-forest-gradient text-primary-foreground", tone === "sun" && "border-transparent bg-sun text-sun-foreground", tone === "plain" && "bg-card")}>
      <div className="flex items-center justify-between gap-2">
        <p className={cn("text-sm font-medium", tone === "plain" ? "text-muted-foreground" : "opacity-85")}>{label}</p>
        <Icon className="size-5 opacity-70" />
      </div>
      <p className="mt-2 font-display text-3xl font-bold">{value}</p>
      {hint && <p className={cn("mt-1 text-xs", tone === "plain" ? "text-muted-foreground" : "opacity-80")}>{hint}</p>}
    </div>
  );
}

export function Loading({ label = "Loading" }: { label?: string }) {
  return (
    <div className="flex items-center justify-center gap-2 py-16 text-muted-foreground" role="status">
      <Loader2 className="size-5 animate-spin" /> {label}…
    </div>
  );
}

export function ErrorNote({ error }: { error: unknown }) {
  return <p className="rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">{error instanceof Error ? error.message : "Something went wrong. Please try again."}</p>;
}

const REQUEST_TONE: Record<RequestStatus, string> = {
  pending: "bg-sun text-sun-foreground", accepted: "bg-accent text-accent-foreground", completed: "bg-primary text-primary-foreground",
  rejected: "bg-destructive/10 text-destructive", cancelled: "bg-muted text-muted-foreground",
};
export function RequestStatusBadge({ status }: { status: RequestStatus }) {
  return <span className={cn("inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold", REQUEST_TONE[status])}>{REQUEST_STATUS[status]}</span>;
}
const ITEM_TONE: Record<ItemStatus, string> = {
  available: "bg-accent text-accent-foreground", reserved: "bg-sun text-sun-foreground", completed: "bg-primary text-primary-foreground", removed: "bg-muted text-muted-foreground",
};
export function ItemStatusBadge({ status }: { status: ItemStatus }) {
  return <span className={cn("inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold", ITEM_TONE[status])}>{ITEM_STATUS[status]}</span>;
}
