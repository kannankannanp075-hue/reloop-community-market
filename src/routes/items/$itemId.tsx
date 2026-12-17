import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Flag, MapPin, PackageX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth";
import { CONDITIONS, LISTING_TYPES, USER_TYPES, timeAgo } from "@/lib/constants";
import { fetchItem, fetchMyOpenRequestForItem } from "@/lib/data";
import { ItemImage, TypeBadge } from "@/components/site/ItemCard";
import { ReportDialog, RequestDialog } from "@/components/site/dialogs";
import { EmptyState, ErrorNote, ItemStatusBadge, Loading } from "@/components/site/ui";

export const Route = createFileRoute("/items/$itemId")({
  head: () => ({ meta: [{ title: "Item details | ReUse Connect" }, { name: "description", content: "Item details on ReUse Connect." }] }),
  component: ItemDetails,
});

function ItemDetails() {
  const { itemId } = Route.useParams();
  const { user } = useAuth();
  const item = useQuery({ queryKey: ["item", itemId], queryFn: () => fetchItem(itemId) });
  const mine = useQuery({
    queryKey: ["my-open-request", itemId, user?.id], enabled: !!user,
    queryFn: () => fetchMyOpenRequestForItem(itemId, user?.id ?? ""),
  });

  if (item.isLoading) return <Loading />;
  if (item.isError) return <div className="container-page py-10"><ErrorNote error={item.error} /></div>;
  const it = item.data;
  if (!it) {
    return (
      <div className="container-page py-12">
        <EmptyState icon={PackageX} title="This item is no longer listed" text="It may have been donated, exchanged, sold or taken down."
          action={<Button asChild><Link to="/browse">Browse other items</Link></Button>} />
      </div>
    );
  }
  const isOwner = user?.id === it.owner_id;

  return (
    <div className="container-page grid gap-8 py-10 lg:grid-cols-2">
      <div className="space-y-3">
        <ItemImage path={it.images[0]} slug={it.category?.slug} alt={it.title} eager className="aspect-4/3 w-full rounded-3xl" />
        {it.images.length > 1 && (
          <div className="grid grid-cols-4 gap-3">
            {it.images.slice(1).map((p) => <ItemImage key={p} path={p} alt={it.title} className="aspect-square w-full rounded-xl" />)}
          </div>
        )}
      </div>
      <div className="space-y-5">
        <div className="flex flex-wrap items-center gap-2">
          <TypeBadge type={it.listing_type} price={it.price} />
          <ItemStatusBadge status={it.status} />
          {it.is_sample && <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-semibold text-muted-foreground">Sample listing</span>}
        </div>
        <h1 className="text-3xl font-bold">{it.title}</h1>
        <p className="flex items-center gap-1.5 text-sm text-muted-foreground"><MapPin className="size-4" /> {it.area ? `${it.area}, ${it.city}` : it.city} · listed {timeAgo(it.created_at)}</p>
        <dl className="grid grid-cols-2 gap-3 rounded-2xl border bg-card p-4 text-sm">
          <div><dt className="text-muted-foreground">Category</dt><dd className="font-medium">{it.category?.name}</dd></div>
          <div><dt className="text-muted-foreground">Condition</dt><dd className="font-medium">{CONDITIONS[it.condition]}</dd></div>
          <div><dt className="text-muted-foreground">Listing type</dt><dd className="font-medium">{LISTING_TYPES[it.listing_type].label}</dd></div>
          <div><dt className="text-muted-foreground">Listed by</dt><dd className="font-medium">{it.owner ? `${it.owner.full_name} (${USER_TYPES[it.owner.user_type]})` : "Sample"}</dd></div>
        </dl>
        {it.description && <p className="whitespace-pre-line leading-relaxed">{it.description}</p>}
        {it.exchange_wants && <p className="rounded-xl bg-sun/40 p-3 text-sm"><strong>Wants in return:</strong> {it.exchange_wants}</p>}

        <div className="flex flex-wrap gap-3 pt-2">
          {it.is_sample ? (
            <p className="text-sm text-muted-foreground">This is a sample listing and cannot be requested.</p>
          ) : isOwner ? (
            <Button asChild variant="outline"><Link to="/my-listings">Manage in My Listings</Link></Button>
          ) : !user ? (
            <Button asChild size="lg"><Link to="/login">Log in to request this item</Link></Button>
          ) : mine.data ? (
            <p className="rounded-xl bg-accent p-3 text-sm font-medium">You already have an open request for this item ({mine.data.status}).</p>
          ) : it.status === "available" ? (
            <RequestDialog itemId={it.id} type={it.listing_type} trigger={<Button size="lg">Request this item</Button>} />
          ) : (
            <p className="text-sm text-muted-foreground">This item is not accepting new requests.</p>
          )}
          {user && !isOwner && !it.is_sample && (
            <ReportDialog itemId={it.id} reporterId={user.id} trigger={<Button variant="ghost"><Flag /> Report</Button>} />
          )}
        </div>
      </div>
    </div>
  );
}
