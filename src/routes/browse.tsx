import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { PackageSearch } from "lucide-react";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { LISTING_TYPES, LISTING_TYPE_KEYS, type ListingType } from "@/lib/constants";
import { fetchBrowse, fetchCategories, fetchCities } from "@/lib/data";
import { ItemGrid, ItemGridSkeleton } from "@/components/site/ItemCard";
import { EmptyState, ErrorNote, PageHeader } from "@/components/site/ui";

const searchSchema = z.object({
  q: z.string().optional(), category: z.string().optional(), city: z.string().optional(),
  type: z.string().optional(), maxPrice: z.number().optional(), sort: z.string().optional(),
});

export const Route = createFileRoute("/browse")({
  validateSearch: searchSchema,
  head: () => ({
    meta: [
      { title: "Browse Items | ReUse Connect" },
      { name: "description", content: "Browse free donations, exchanges and second-hand items near you." },
      { property: "og:title", content: "Browse Items | ReUse Connect" },
      { property: "og:description", content: "Browse free donations, exchanges and second-hand items near you." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Browse,
});

const ALL = "all";

function Browse() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const categories = useQuery({ queryKey: ["categories"], queryFn: fetchCategories, staleTime: Infinity });
  const cities = useQuery({ queryKey: ["cities"], queryFn: fetchCities });
  const type = LISTING_TYPE_KEYS.find((k) => k === search.type);
  const categoryId = categories.data?.find((c) => c.slug === search.category)?.id;
  const ready = !search.category || categories.isSuccess;
  const items = useQuery({
    queryKey: ["browse", search, categoryId], enabled: ready,
    queryFn: () => fetchBrowse({ q: search.q, categoryId, city: search.city, type, maxPrice: search.maxPrice, sort: search.sort, limit: 48 }),
  });
  const set = (patch: Partial<z.infer<typeof searchSchema>>) =>
    void navigate({ to: ".", search: (prev) => Object.fromEntries(Object.entries({ ...prev, ...patch }).filter(([, v]) => v !== undefined && v !== "")), replace: true });

  return (
    <div className="container-page py-10">
      <PageHeader title="Browse Items" description="Completed and hidden listings never appear here." />
      <div className="mb-6 grid gap-3 rounded-2xl border bg-card p-4 sm:grid-cols-2 lg:grid-cols-6">
        <Input aria-label="Search" className="lg:col-span-2" placeholder="Search items…" defaultValue={search.q ?? ""} onChange={(e) => set({ q: e.target.value || undefined })} />
        <Select value={search.category ?? ALL} onValueChange={(v) => set({ category: v === ALL ? undefined : v })}>
          <SelectTrigger aria-label="Category"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>All categories</SelectItem>
            {categories.data?.map((c) => <SelectItem key={c.id} value={c.slug}>{c.name}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={search.city ?? ALL} onValueChange={(v) => set({ city: v === ALL ? undefined : v })}>
          <SelectTrigger aria-label="City"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>All cities</SelectItem>
            {cities.data?.map((c) => <SelectItem key={c.city} value={c.city}>{c.city} ({c.item_count})</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={type ?? ALL} onValueChange={(v) => set({ type: v === ALL ? undefined : (v as ListingType) })}>
          <SelectTrigger aria-label="Listing type"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>All types</SelectItem>
            {LISTING_TYPE_KEYS.map((k) => <SelectItem key={k} value={k}>{LISTING_TYPES[k].label}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={search.sort ?? "recent"} onValueChange={(v) => set({ sort: v === "recent" ? undefined : v })}>
          <SelectTrigger aria-label="Sort"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="recent">Recently added</SelectItem>
            <SelectItem value="price_asc">Price: low to high</SelectItem>
            <SelectItem value="price_desc">Price: high to low</SelectItem>
          </SelectContent>
        </Select>
        <Input aria-label="Maximum price" type="number" min={0} placeholder="Max price (₹)" defaultValue={search.maxPrice ?? ""}
          onChange={(e) => set({ maxPrice: e.target.value === "" ? undefined : Math.max(0, Number(e.target.value)) })} />
      </div>
      {items.isError ? <ErrorNote error={items.error} /> : items.isLoading || !ready ? <ItemGridSkeleton /> : (items.data?.items.length ?? 0) === 0 ? (
        <EmptyState icon={PackageSearch} title="No items match" text="Try another category, city or search word."
          action={<Button asChild variant="outline"><Link to="/browse">Clear filters</Link></Button>} />
      ) : (
        <>
          <p className="mb-4 text-sm text-muted-foreground">{items.data?.total} item{items.data?.total === 1 ? "" : "s"} available</p>
          <ItemGrid items={items.data?.items ?? []} />
        </>
      )}
    </div>
  );
}
