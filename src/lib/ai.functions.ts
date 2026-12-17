import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { aiErrorMessage, askJson, embed } from "./ai.server";

const CATEGORY_SLUGS = ["books", "electronics", "clothing", "furniture", "toys", "home-appliances", "kitchen-items", "sports-equipment", "others"];
const CONDITIONS = ["new", "like_new", "good", "fair"];

type Recognised = { is_item: boolean; title: string; category_slug: string; condition: string; description: string };

export const recognizeItem = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ image: z.string().startsWith("data:image/").max(2_000_000) }).parse(d))
  .handler(async ({ data }): Promise<{ result: Recognised | null; error: string | null }> => {
    try {
      const result = await askJson<Recognised>(
        "You help people list unused household items on a reuse marketplace. Look at the photo and describe the main item honestly. If the photo does not show a physical item that could be reused, set is_item to false. Keep the title under 60 characters and the description to 2-3 plain sentences without inventing details you cannot see.",
        [{ type: "input_text", text: "Identify this item for a listing." }, { type: "input_image", image_url: data.image, detail: "low" }],
        "item_recognition",
        {
          type: "object",
          properties: {
            is_item: { type: "boolean" },
            title: { type: "string" },
            category_slug: { type: "string", enum: CATEGORY_SLUGS },
            condition: { type: "string", enum: CONDITIONS },
            description: { type: "string" },
          },
          required: ["is_item", "title", "category_slug", "condition", "description"],
          additionalProperties: false,
        },
      );
      return { result, error: null };
    } catch (e) {
      return { result: null, error: aiErrorMessage(e) };
    }
  });

export const generateDescription = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z.object({
      title: z.string().trim().min(3).max(120), category: z.string().max(60), condition: z.string().max(30),
      listingType: z.string().max(30), notes: z.string().max(600),
    }).parse(d),
  )
  .handler(async ({ data }): Promise<{ description: string | null; error: string | null }> => {
    try {
      const r = await askJson<{ description: string }>(
        "Write a short, friendly and honest listing description (60-110 words) for a community reuse marketplace. Use only the facts given; never invent brand names, sizes, ages or defects. Plain sentences, no emojis, no headings.",
        [{ type: "input_text", text: `Item: ${data.title}\nCategory: ${data.category}\nCondition: ${data.condition}\nListing type: ${data.listingType}\nSeller notes: ${data.notes || "none"}` }],
        "listing_description",
        { type: "object", properties: { description: { type: "string" } }, required: ["description"], additionalProperties: false },
      );
      return { description: r.description, error: null };
    } catch (e) {
      return { description: null, error: aiErrorMessage(e) };
    }
  });

/** Stores the meaning of a listing so AI search and recommendations can find it. */
export const indexItem = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ itemId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }): Promise<{ ok: boolean }> => {
    const { data: item } = await context.supabase.from("items")
      .select("id, owner_id, title, description, condition, listing_type, city, exchange_wants, category:categories(name)")
      .eq("id", data.itemId).maybeSingle();
    if (!item || item.owner_id !== context.userId) return { ok: false };
    try {
      const vector = await embed(`${item.title}. Category: ${item.category?.name ?? ""}. ${item.description} Condition: ${item.condition}. ${item.listing_type}. ${item.exchange_wants}`);
      const { error } = await context.supabase.from("items").update({ embedding: vector }).eq("id", item.id);
      return { ok: !error };
    } catch (e) {
      aiErrorMessage(e);
      return { ok: false };
    }
  });

export const searchItems = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ query: z.string().trim().min(2).max(200) }).parse(d))
  .handler(async ({ data, context }): Promise<{ ids: string[]; error: string | null }> => {
    try {
      const vector = await embed(data.query);
      const { data: rows, error } = await context.supabase.rpc("match_items", { _embedding: vector, _limit: 12 });
      if (error) return { ids: [], error: "Search is unavailable right now." };
      const top = rows[0]?.similarity ?? 0;
      // Keep only results close to the best match so unrelated items are not presented as matches.
      return { ids: rows.filter((r) => r.similarity >= top - 0.08).map((r) => r.id), error: null };
    } catch (e) {
      return { ids: [], error: aiErrorMessage(e) };
    }
  });

export type DonationMatch = { item_id: string; need_id: string; reason: string };

export const suggestDonations = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<{ matches: DonationMatch[]; note: string | null; error: string | null }> => {
    const [items, needs] = await Promise.all([
      context.supabase.from("items").select("id, title, description, city, listing_type, category:categories(name)")
        .eq("owner_id", context.userId).eq("status", "available").limit(25),
      context.supabase.from("ngo_needs").select("id, title, description, quantity, category:categories(name), ngo:ngo_profiles(org_name, city)")
        .eq("is_open", true).limit(40),
    ]);
    const myItems = items.data ?? [];
    const openNeeds = needs.data ?? [];
    if (myItems.length === 0) return { matches: [], note: "List an item first, then AI can match it with NGO needs.", error: null };
    if (openNeeds.length === 0) return { matches: [], note: "No verified NGO has posted a need yet, so there is nothing to match.", error: null };
    try {
      const r = await askJson<{ matches: DonationMatch[] }>(
        "Match a member's unused items with needs posted by verified NGOs. Only return a match when the item genuinely fits the need. Use the exact ids given. Give one short reason per match (max 25 words). Return an empty list when nothing fits.",
        [{
          type: "input_text",
          text: `ITEMS:\n${myItems.map((i) => `${i.id} | ${i.title} | ${i.category?.name ?? ""} | ${i.city} | ${i.description.slice(0, 160)}`).join("\n")}\n\nNGO NEEDS:\n${openNeeds.map((n) => `${n.id} | ${n.title} | ${n.category?.name ?? "any"} | ${n.ngo?.org_name ?? ""}, ${n.ngo?.city ?? ""} | qty ${n.quantity} | ${n.description.slice(0, 160)}`).join("\n")}`,
        }],
        "donation_matches",
        {
          type: "object",
          properties: {
            matches: {
              type: "array",
              items: {
                type: "object",
                properties: { item_id: { type: "string" }, need_id: { type: "string" }, reason: { type: "string" } },
                required: ["item_id", "need_id", "reason"], additionalProperties: false,
              },
            },
          },
          required: ["matches"], additionalProperties: false,
        },
      );
      const itemIds = new Set(myItems.map((i) => i.id));
      const needIds = new Set(openNeeds.map((n) => n.id));
      return { matches: r.matches.filter((m) => itemIds.has(m.item_id) && needIds.has(m.need_id)).slice(0, 10), note: null, error: null };
    } catch (e) {
      return { matches: [], note: null, error: aiErrorMessage(e) };
    }
  });
