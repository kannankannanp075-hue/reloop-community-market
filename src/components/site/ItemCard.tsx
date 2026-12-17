import { Link } from "@tanstack/react-router";
import { MapPin } from "lucide-react";
import { cn } from "@/lib/utils";
import { LISTING_TYPES, categoryIcon, formatPrice, timeAgo } from "@/lib/constants";
import { useImageUrl } from "@/lib/images";
import type { Item } from "@/lib/data";

export function ItemImage({ path, slug, alt, className, eager }: { path: string | null | undefined; slug?: string | null | undefined; alt: string; className?: string; eager?: boolean }) {
  const url = useImageUrl(path);
  const Icon = categoryIcon(slug);
  if (!url) {
    return (
      <div className={cn("grid place-items-center bg-linear-to-br from-accent to-secondary text-primary/50", className)} role="img" aria-label={alt}>
        <Icon className="size-12" />
      </div>
    );
  }
  return <img src={url} alt={alt} loading={eager ? "eager" : "lazy"} className={cn("object-cover", className)} />;
}

export function TypeBadge({ type, price, className }: { type: Item["listing_type"]; price: number | null; className?: string }) {
  const tone = type === "donation" ? "bg-emerald text-emerald-foreground" : type === "exchange" ? "bg-sun text-sun-foreground" : "bg-charcoal text-charcoal-foreground";
  return (
    <span className={cn("inline-flex items-center rounded-full px-2.5 py-1 text-xs font-bold shadow-sm", tone, className)}>
      {type === "donation" ? "Free" : type === "exchange" ? "Exchange" : formatPrice(price)}
    </span>
  );
}

export function ItemCard({ item }: { item: Item }) {
  return (
    <Link to="/items/$itemId" params={{ itemId: item.id }}
      className="group flex flex-col overflow-hidden rounded-2xl border bg-card shadow-xs transition-all duration-300 hover:-translate-y-1 hover:shadow-soft focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring">
      <div className="relative aspect-4/3 overflow-hidden">
        <ItemImage path={item.images[0]} slug={item.category?.slug} alt={item.title} className="size-full transition-transform duration-500 group-hover:scale-105" />
        <TypeBadge type={item.listing_type} price={item.price} className="absolute left-3 top-3" />
        {item.is_sample && <span className="absolute right-3 top-3 rounded-full bg-background/90 px-2.5 py-1 text-xs font-semibold text-muted-foreground">Sample</span>}
      </div>
      <div className="flex flex-1 flex-col gap-1.5 p-4">
        <p className="text-xs font-medium uppercase tracking-wide text-emerald">{item.category?.name ?? LISTING_TYPES[item.listing_type].label}</p>
        <h3 className="line-clamp-2 font-sans text-base font-semibold leading-snug">{item.title}</h3>
        <div className="mt-auto flex items-center justify-between gap-2 pt-2 text-xs text-muted-foreground">
          <span className="flex min-w-0 items-center gap-1"><MapPin className="size-3.5 shrink-0" /><span className="truncate">{item.area ? `${item.area}, ${item.city}` : item.city}</span></span>
          <span className="shrink-0">{timeAgo(item.created_at)}</span>
        </div>
      </div>
    </Link>
  );
}

export function ItemGrid({ items }: { items: Item[] }) {
  return <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">{items.map((i) => <ItemCard key={i.id} item={i} />)}</div>;
}

export function ItemGridSkeleton({ count = 8 }: { count?: number }) {
  return (
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4" aria-busy="true">
      {Array.from({ length: count }, (_, i) => <div key={i} className="h-72 animate-pulse rounded-2xl bg-muted" />)}
    </div>
  );
}
