import { useRef, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { ImagePlus, Loader2, Sparkles, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { CONDITIONS, CONDITION_KEYS, LISTING_TYPES, LISTING_TYPE_KEYS, errorMessage, type ItemCondition, type ListingType } from "@/lib/constants";
import { fetchCategories, type Item } from "@/lib/data";
import { fileToSmallDataUrl, removeImages, uploadItemImage } from "@/lib/images";
import { MAX_IMAGES, itemSchema } from "@/lib/item-schema";
import { generateDescription, indexItem, recognizeItem } from "@/lib/ai.functions";
import { ItemImage } from "./ItemCard";
import { cn } from "@/lib/utils";

export function ItemForm({ initial, defaultType }: { initial?: Item; defaultType?: ListingType }) {
  const { user, profile } = useAuth();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const categories = useQuery({ queryKey: ["categories"], queryFn: fetchCategories, staleTime: Infinity });
  const recognise = useServerFn(recognizeItem);
  const describe = useServerFn(generateDescription);
  const index = useServerFn(indexItem);

  const [title, setTitle] = useState(initial?.title ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [categoryId, setCategoryId] = useState(initial?.category_id ?? "");
  const [condition, setCondition] = useState<ItemCondition>(initial?.condition ?? "good");
  const [listingType, setListingType] = useState<ListingType>(initial?.listing_type ?? defaultType ?? "donation");
  const [price, setPrice] = useState(initial?.price != null ? String(initial.price) : "");
  const [city, setCity] = useState(initial?.city ?? profile?.city ?? "");
  const [area, setArea] = useState(initial?.area ?? "");
  const [wants, setWants] = useState(initial?.exchange_wants ?? "");
  const [images, setImages] = useState<string[]>(initial?.images ?? []);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState<"" | "upload" | "recognise" | "describe" | "save">("");
  const lastFile = useRef<File | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  if (!user) return null;

  const onFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const room = MAX_IMAGES - images.length;
    const picked = Array.from(files).slice(0, room);
    if (files.length > room) toast.info(`You can add up to ${MAX_IMAGES} photos.`);
    setBusy("upload");
    try {
      const added: string[] = [];
      for (const f of picked) {
        added.push(await uploadItemImage(user.id, f));
        lastFile.current = f;
      }
      setImages((prev) => [...prev, ...added]);
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy("");
      if (fileInput.current) fileInput.current.value = "";
    }
  };

  const removeImage = async (path: string) => {
    setImages((prev) => prev.filter((p) => p !== path));
    // Photos already saved on the listing are deleted when the changes are saved.
    if (!initial?.images.includes(path)) await removeImages([path]).catch(() => undefined);
  };

  const runRecognise = async () => {
    const file = lastFile.current;
    if (!file) { toast.info("Add a photo first, then AI can recognise the item."); return; }
    setBusy("recognise");
    try {
      const { result, error } = await recognise({ data: { image: await fileToSmallDataUrl(file) } });
      if (error || !result) { toast.error(error ?? "AI could not read this photo."); return; }
      if (!result.is_item) { toast.info("AI could not find a reusable item in this photo."); return; }
      const cat = categories.data?.find((c) => c.slug === result.category_slug);
      if (cat) setCategoryId(cat.id);
      if (!title.trim()) setTitle(result.title);
      if (!description.trim()) setDescription(result.description);
      if (CONDITION_KEYS.includes(result.condition as ItemCondition)) setCondition(result.condition as ItemCondition);
      toast.success(`AI suggestion: ${cat?.name ?? "category"} — please check the details before posting.`);
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy("");
    }
  };

  const runDescribe = async () => {
    if (title.trim().length < 3) { toast.info("Enter the item name first."); return; }
    setBusy("describe");
    try {
      const { description: text, error } = await describe({
        data: {
          title, category: categories.data?.find((c) => c.id === categoryId)?.name ?? "", condition: CONDITIONS[condition],
          listingType: LISTING_TYPES[listingType].label, notes: description.slice(0, 600),
        },
      });
      if (error || !text) toast.error(error ?? "AI could not write a description.");
      else setDescription(text);
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy("");
    }
  };

  const submit = async () => {
    const parsed = itemSchema.safeParse({
      title, description, category_id: categoryId, condition, listing_type: listingType,
      price: price.trim() === "" ? null : Number(price), city, area, exchange_wants: wants,
    });
    if (!parsed.success) {
      const next: Record<string, string> = {};
      for (const issue of parsed.error.issues) next[String(issue.path[0] ?? "form")] ??= issue.message;
      setErrors(next);
      toast.error("Please fix the highlighted fields.");
      return;
    }
    setErrors({});
    setBusy("save");
    try {
      let id = initial?.id;
      if (initial) {
        const { error } = await supabase.from("items").update({ ...parsed.data, images }).eq("id", initial.id);
        if (error) throw new Error(error.message);
        await removeImages(initial.images.filter((p) => !images.includes(p))).catch(() => undefined);
      } else {
        const { data, error } = await supabase.from("items").insert({ ...parsed.data, images, owner_id: user.id }).select("id").single();
        if (error) throw new Error(error.message);
        id = data.id;
      }
      if (id) await index({ data: { itemId: id } }).catch(() => undefined);
      await qc.invalidateQueries();
      toast.success(initial ? "Listing updated." : "Your item is now listed.");
      void navigate({ to: "/my-listings" });
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy("");
    }
  };

  const err = (k: string) => errors[k] && <p className="text-sm text-destructive">{errors[k]}</p>;

  return (
    <form className="grid gap-8 lg:grid-cols-[1fr_20rem]" onSubmit={(e) => { e.preventDefault(); void submit(); }} noValidate>
      <div className="space-y-6 rounded-2xl border bg-card p-5 sm:p-7">
        <fieldset className="space-y-2">
          <legend className="mb-2 text-sm font-medium">How do you want to list it?</legend>
          <div className="grid gap-3 sm:grid-cols-3">
            {LISTING_TYPE_KEYS.map((k) => {
              const t = LISTING_TYPES[k];
              return (
                <button key={k} type="button" onClick={() => setListingType(k)} aria-pressed={listingType === k}
                  className={cn("rounded-xl border p-4 text-left transition-colors", listingType === k ? "border-primary bg-accent ring-2 ring-primary/20" : "hover:bg-muted")}>
                  <t.icon className="mb-2 size-5 text-primary" />
                  <p className="font-semibold">{t.label}</p>
                  <p className="text-xs text-muted-foreground">{t.blurb}</p>
                </button>
              );
            })}
          </div>
        </fieldset>

        <div className="space-y-1.5">
          <Label htmlFor="title">Item name</Label>
          <Input id="title" value={title} maxLength={120} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Wooden study table" />
          {err("title")}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label>Category</Label>
            <Select value={categoryId} onValueChange={setCategoryId}>
              <SelectTrigger aria-label="Category"><SelectValue placeholder="Choose a category" /></SelectTrigger>
              <SelectContent>{categories.data?.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectContent>
            </Select>
            {err("category_id")}
          </div>
          <div className="space-y-1.5">
            <Label>Condition</Label>
            <Select value={condition} onValueChange={(v) => setCondition(v as ItemCondition)}>
              <SelectTrigger aria-label="Condition"><SelectValue /></SelectTrigger>
              <SelectContent>{CONDITION_KEYS.map((c) => <SelectItem key={c} value={c}>{CONDITIONS[c]}</SelectItem>)}</SelectContent>
            </Select>
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Label htmlFor="description">Description</Label>
            <Button type="button" variant="outline" size="sm" onClick={() => void runDescribe()} disabled={busy !== ""}>
              {busy === "describe" ? <Loader2 className="animate-spin" /> : <Sparkles />} Write with AI
            </Button>
          </div>
          <Textarea id="description" rows={6} maxLength={2000} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Size, age, any marks or defects, and anything a new owner should know." />
          {err("description")}
        </div>

        {listingType === "sale" && (
          <div className="space-y-1.5">
            <Label htmlFor="price">Price (₹)</Label>
            <Input id="price" type="number" inputMode="numeric" min={1} value={price} onChange={(e) => setPrice(e.target.value)} placeholder="e.g. 500" />
            {err("price")}
          </div>
        )}
        {listingType === "exchange" && (
          <div className="space-y-1.5">
            <Label htmlFor="wants">What would you like in return?</Label>
            <Input id="wants" maxLength={300} value={wants} onChange={(e) => setWants(e.target.value)} placeholder="e.g. A bookshelf or kitchen items" />
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="city">City</Label>
            <Input id="city" value={city} maxLength={80} onChange={(e) => setCity(e.target.value)} placeholder="e.g. Chennai" />
            {err("city")}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="area">Area (optional)</Label>
            <Input id="area" value={area} maxLength={80} onChange={(e) => setArea(e.target.value)} placeholder="e.g. Adyar" />
          </div>
        </div>
        <p className="text-xs text-muted-foreground">Only your city and area are shown. Never put your home address in a listing.</p>
      </div>

      <aside className="space-y-4">
        <div className="rounded-2xl border bg-card p-5">
          <h2 className="font-sans text-base font-semibold">Photos</h2>
          <p className="mb-3 text-xs text-muted-foreground">Up to {MAX_IMAGES} photos, JPG, PNG or WebP, 5 MB each.</p>
          <div className="grid grid-cols-3 gap-2">
            {images.map((p) => (
              <div key={p} className="relative aspect-square overflow-hidden rounded-xl border">
                <ItemImage path={p} alt="Listing photo" className="size-full" />
                <button type="button" onClick={() => void removeImage(p)} aria-label="Remove photo" className="absolute right-1 top-1 grid size-6 place-items-center rounded-full bg-charcoal/80 text-charcoal-foreground"><X className="size-3.5" /></button>
              </div>
            ))}
            {images.length < MAX_IMAGES && (
              <button type="button" onClick={() => fileInput.current?.click()} disabled={busy !== ""}
                className="grid aspect-square place-items-center rounded-xl border-2 border-dashed text-muted-foreground hover:bg-muted">
                {busy === "upload" ? <Loader2 className="size-5 animate-spin" /> : <ImagePlus className="size-5" />}
                <span className="sr-only">Add photos</span>
              </button>
            )}
          </div>
          <input ref={fileInput} type="file" accept="image/jpeg,image/png,image/webp" multiple hidden aria-label="Add photos" onChange={(e) => void onFiles(e.target.files)} />
          <Button type="button" variant="outline" className="mt-4 w-full" onClick={() => void runRecognise()} disabled={busy !== ""}>
            {busy === "recognise" ? <Loader2 className="animate-spin" /> : <Sparkles />} Recognise item with AI
          </Button>
          <p className="mt-2 text-xs text-muted-foreground">AI reads your newest photo and suggests a category, name and description. Always check its suggestions.</p>
        </div>
        <Button type="submit" size="lg" className="w-full" disabled={busy !== ""}>
          {busy === "save" && <Loader2 className="animate-spin" />} {initial ? "Save changes" : "Post listing"}
        </Button>
      </aside>
    </form>
  );
}
