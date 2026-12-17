import { useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Gift, HandHeart, Leaf, Search, Upload, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import heroAsset from "@/assets/hero.jpg.asset.json";
import { categoryIcon } from "@/lib/constants";
import { fetchCategories, fetchRecentItems } from "@/lib/data";
import { ItemGrid, ItemGridSkeleton } from "@/components/site/ItemCard";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "ReUse Connect — Give what you don't need. Get what you really need." },
      { name: "description", content: "Donate, exchange and buy second-hand items in your community with ReUse Connect." },
      { property: "og:title", content: "ReUse Connect" },
      { property: "og:description", content: "Donate, exchange and buy second-hand items in your community." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Home,
});

const STEPS = [
  { icon: Upload, title: "List what you don't use", text: "Add a photo, a short description and choose donate, exchange or sell." },
  { icon: Users, title: "Get requests", text: "People nearby request your item. You accept the one that suits you." },
  { icon: HandHeart, title: "Hand it over", text: "Confirm when it's done and the listing is removed automatically." },
];

function Home() {
  const navigate = useNavigate();
  const [q, setQ] = useState("");
  const categories = useQuery({ queryKey: ["categories"], queryFn: fetchCategories, staleTime: Infinity });
  const recent = useQuery({ queryKey: ["recent-items"], queryFn: () => fetchRecentItems(8) });

  return (
    <>
      <section className="bg-forest-gradient text-primary-foreground">
        <div className="container-page grid items-center gap-10 py-14 lg:grid-cols-2 lg:py-20">
          <div className="animate-rise space-y-6">
            <span className="inline-flex items-center gap-2 rounded-full bg-sun px-3 py-1 text-xs font-bold text-sun-foreground"><Leaf className="size-3.5" /> Reuse more, waste less</span>
            <h1 className="text-4xl font-extrabold leading-tight sm:text-5xl">Give what you don't need. <span className="text-sun">Get what you really need.</span></h1>
            <p className="max-w-lg text-lg opacity-90">Donate, exchange or sell unused items to people and NGOs in your community.</p>
            <form className="flex max-w-lg gap-2 rounded-full bg-background p-1.5" onSubmit={(e) => { e.preventDefault(); void navigate({ to: "/browse", search: q.trim() ? { q: q.trim() } : {} }); }}>
              <Input aria-label="Search items" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search books, furniture, toys…" className="border-0 bg-transparent text-foreground shadow-none focus-visible:ring-0" />
              <Button type="submit" variant="emerald"><Search /> Search</Button>
            </form>
            <div className="flex flex-wrap gap-3">
              <Button asChild size="lg" variant="sun"><Link to="/browse">Browse Items</Link></Button>
              <Button asChild size="lg" variant="outline" className="border-primary-foreground/40 bg-transparent text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground"><Link to="/upload"><Gift /> Donate Now</Link></Button>
            </div>
          </div>
          <img src={heroAsset.url} alt="Two neighbours handing over a box of books, a lamp and clothes" width={1472} height={1104} fetchPriority="high" className="aspect-4/3 w-full rounded-3xl object-cover shadow-soft" />
        </div>
      </section>

      <section className="container-page py-14">
        <h2 className="mb-6 text-2xl font-bold sm:text-3xl">Featured categories</h2>
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-5 lg:grid-cols-9">
          {categories.data?.map((c) => {
            const Icon = categoryIcon(c.slug);
            return (
              <Link key={c.id} to="/browse" search={{ category: c.slug }} className="flex flex-col items-center gap-2 rounded-2xl border bg-card p-4 text-center text-sm font-medium transition-all hover:-translate-y-1 hover:shadow-soft">
                <span className="grid size-11 place-items-center rounded-full bg-accent text-primary"><Icon className="size-5" /></span>
                {c.name}
              </Link>
            );
          })}
        </div>
      </section>

      <section className="container-page pb-14">
        <div className="mb-6 flex items-end justify-between gap-3">
          <h2 className="text-2xl font-bold sm:text-3xl">Recently added items</h2>
          <Button asChild variant="link"><Link to="/browse">See all</Link></Button>
        </div>
        {recent.isLoading ? <ItemGridSkeleton /> : <ItemGrid items={recent.data ?? []} />}
        <p className="mt-4 text-xs text-muted-foreground">Listings marked "Sample" are examples, not real members' items.</p>
      </section>

      <section className="bg-secondary py-14">
        <div className="container-page">
          <h2 className="mb-8 text-center text-2xl font-bold sm:text-3xl">How it works</h2>
          <div className="grid gap-5 md:grid-cols-3">
            {STEPS.map((s, i) => (
              <div key={s.title} className="rounded-2xl bg-card p-6 shadow-xs">
                <div className="mb-4 flex items-center gap-3">
                  <span className="grid size-11 place-items-center rounded-full bg-primary text-primary-foreground"><s.icon className="size-5" /></span>
                  <span className="font-display text-sm font-bold text-emerald">Step {i + 1}</span>
                </div>
                <h3 className="text-lg font-semibold">{s.title}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{s.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="container-page pt-14">
        <div className="rounded-3xl bg-charcoal px-6 py-12 text-center text-charcoal-foreground">
          <h2 className="text-2xl font-bold sm:text-3xl">Have something you no longer use?</h2>
          <p className="mx-auto mt-2 max-w-xl opacity-80">Join ReUse Connect and pass it on to someone who needs it.</p>
          <Button asChild size="lg" variant="sun" className="mt-6"><Link to="/register">Create a free account</Link></Button>
        </div>
      </section>
    </>
  );
}
