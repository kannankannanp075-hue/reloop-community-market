import { supabase } from "@/integrations/supabase/client";
import type { ListingType } from "@/lib/constants";

export const ITEM_SELECT =
  "id, owner_id, title, description, category_id, condition, listing_type, price, city, area, images, exchange_wants, status, is_sample, created_at, completed_at, category:categories(name, slug), owner:profiles(full_name, city, user_type)" as const;

const must = <T,>(r: { data: T; error: { message: string } | null }): T => {
  if (r.error) throw new Error(r.error.message);
  return r.data;
};

const list = <T,>(r: { data: T[] | null; error: { message: string } | null }): T[] => {
  if (r.error) throw new Error(r.error.message);
  return r.data ?? [];
};

export async function fetchCategories() {
  return list(await supabase.from("categories").select("id, slug, name").order("sort"));
}
export type Category = Awaited<ReturnType<typeof fetchCategories>>[number];

export type BrowseFilters = {
  q?: string | undefined; categoryId?: string | undefined; city?: string | undefined; type?: ListingType | undefined;
  maxPrice?: number | undefined; sort?: string | undefined; limit: number;
};

export async function fetchBrowse(f: BrowseFilters) {
  let q = supabase.from("items").select(ITEM_SELECT, { count: "exact" }).eq("status", "available");
  const text = (f.q ?? "").replace(/[%,()*\\]/g, " ").trim();
  if (text) q = q.or(`title.ilike.%${text}%,description.ilike.%${text}%`);
  if (f.categoryId) q = q.eq("category_id", f.categoryId);
  if (f.city) q = q.eq("city", f.city);
  if (f.type) q = q.eq("listing_type", f.type);
  if (f.maxPrice != null) q = q.or(`price.is.null,price.lte.${f.maxPrice}`);
  if (f.sort === "price_asc") q = q.order("price", { ascending: true, nullsFirst: true });
  else if (f.sort === "price_desc") q = q.order("price", { ascending: false, nullsFirst: false });
  else q = q.order("created_at", { ascending: false });
  const r = await q.order("id").range(0, f.limit - 1);
  if (r.error) throw new Error(r.error.message);
  return { items: r.data, total: r.count ?? r.data.length };
}
export type Item = Awaited<ReturnType<typeof fetchBrowse>>["items"][number];

export async function fetchRecentItems(limit = 8) {
  return list(await supabase.from("items").select(ITEM_SELECT).eq("status", "available").order("created_at", { ascending: false }).limit(limit));
}
export async function fetchItemsByIds(ids: string[]) {
  if (ids.length === 0) return [];
  const rows = list(await supabase.from("items").select(ITEM_SELECT).in("id", ids).eq("status", "available"));
  const order = new Map(ids.map((id, i) => [id, i]));
  return rows.sort((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0));
}
export async function fetchItem(id: string) {
  return must(await supabase.from("items").select(ITEM_SELECT).eq("id", id).maybeSingle());
}
export async function fetchMyItems(userId: string, type?: ListingType) {
  let q = supabase.from("items").select(ITEM_SELECT).eq("owner_id", userId);
  if (type) q = q.eq("listing_type", type);
  return list(await q.order("created_at", { ascending: false }).limit(200));
}
export async function fetchCities() {
  return must(await supabase.rpc("available_cities"));
}

export type PlatformStats = {
  total_reused: number; donations: number; exchanges: number; sales: number; members: number; contributors: number;
  active_listings: number; verified_ngos: number; by_category: { name: string; count: number }[];
};
export async function fetchPlatformStats() {
  return must(await supabase.rpc("platform_stats")) as unknown as PlatformStats;
}

export type DashboardStats = {
  total_items: number; active_listings: number; donations: number; sales: number; exchanges: number; received: number;
  pending_incoming: number; pending_outgoing: number; unread_notifications: number;
};
export async function fetchDashboardStats() {
  return must(await supabase.rpc("dashboard_stats")) as unknown as DashboardStats;
}

const REQUEST_SELECT =
  "id, item_id, requester_id, owner_id, message, offer, status, owner_confirmed, requester_confirmed, created_at, updated_at, item:items(id, title, listing_type, price, images, city, status), requester:profiles!requests_requester_id_fkey(full_name, city), owner:profiles!requests_owner_id_fkey(full_name, city)" as const;

export async function fetchRequests(userId: string, role: "owner" | "requester") {
  return list(
    await supabase.from("requests").select(REQUEST_SELECT).eq(role === "owner" ? "owner_id" : "requester_id", userId)
      .order("created_at", { ascending: false }).limit(200),
  );
}
export type RequestRow = Awaited<ReturnType<typeof fetchRequests>>[number];

export async function fetchMyOpenRequestForItem(itemId: string, userId: string) {
  return must(
    await supabase.from("requests").select("id, status").eq("item_id", itemId).eq("requester_id", userId)
      .in("status", ["pending", "accepted"]).maybeSingle(),
  );
}

const TX_SELECT =
  "id, item_id, item_title, listing_type, category_name, price, city, giver_id, receiver_id, completed_at, giver:profiles!transactions_giver_id_fkey(full_name), receiver:profiles!transactions_receiver_id_fkey(full_name)" as const;
export async function fetchTransactions(opts: { userId?: string; type?: ListingType } = {}) {
  let q = supabase.from("transactions").select(TX_SELECT);
  if (opts.userId) q = q.or(`giver_id.eq.${opts.userId},receiver_id.eq.${opts.userId}`);
  if (opts.type) q = q.eq("listing_type", opts.type);
  return list(await q.order("completed_at", { ascending: false }).limit(300));
}
export type TransactionRow = Awaited<ReturnType<typeof fetchTransactions>>[number];

export async function fetchNotifications(userId: string, limit = 100) {
  return list(await supabase.from("notifications").select("*").eq("user_id", userId).order("created_at", { ascending: false }).limit(limit));
}
export async function fetchUnreadCount(userId: string) {
  const r = await supabase.from("notifications").select("id", { count: "exact", head: true }).eq("user_id", userId).eq("is_read", false);
  if (r.error) throw new Error(r.error.message);
  return r.count ?? 0;
}

export async function fetchConversations(userId: string) {
  return list(
    await supabase.from("conversations")
      .select("id, user_a, user_b, last_message_preview, last_message_at, a:profiles!conversations_user_a_fkey(full_name), b:profiles!conversations_user_b_fkey(full_name), item:items(id, title)")
      .or(`user_a.eq.${userId},user_b.eq.${userId}`).order("last_message_at", { ascending: false }).limit(100),
  );
}
export type ConversationRow = Awaited<ReturnType<typeof fetchConversations>>[number];
export async function fetchMessages(conversationId: string) {
  return list(await supabase.from("messages").select("id, sender_id, body, created_at, read_at").eq("conversation_id", conversationId).order("created_at").limit(500));
}
export async function fetchUnreadByConversation(userId: string) {
  const rows = list(await supabase.from("messages").select("conversation_id").is("read_at", null).neq("sender_id", userId).limit(500));
  const map: Record<string, number> = {};
  for (const r of rows) map[r.conversation_id] = (map[r.conversation_id] ?? 0) + 1;
  return map;
}

const NGO_SELECT = "id, user_id, org_name, registration_number, description, focus_areas, city, contact_email, contact_phone, website, verification_status, admin_note, verified_at, created_at" as const;
export async function fetchVerifiedNgos() {
  return list(await supabase.from("ngo_profiles").select(NGO_SELECT).eq("verification_status", "verified").order("org_name").limit(200));
}
export async function fetchNgo(id: string) {
  return must(await supabase.from("ngo_profiles").select(NGO_SELECT).eq("id", id).maybeSingle());
}
export async function fetchMyNgo(userId: string) {
  return must(await supabase.from("ngo_profiles").select(NGO_SELECT).eq("user_id", userId).maybeSingle());
}
export async function fetchAllNgos() {
  return list(await supabase.from("ngo_profiles").select(NGO_SELECT).order("created_at", { ascending: false }).limit(300));
}
export type Ngo = Awaited<ReturnType<typeof fetchVerifiedNgos>>[number];

const NEED_SELECT = "id, ngo_id, title, description, quantity, is_open, created_at, category:categories(name, slug), ngo:ngo_profiles(id, org_name, city, verification_status)" as const;
export async function fetchOpenNeeds(limit = 60) {
  return list(await supabase.from("ngo_needs").select(NEED_SELECT).eq("is_open", true).order("created_at", { ascending: false }).limit(limit));
}
export async function fetchNeedsForNgo(ngoId: string, onlyOpen = false) {
  let q = supabase.from("ngo_needs").select(NEED_SELECT).eq("ngo_id", ngoId);
  if (onlyOpen) q = q.eq("is_open", true);
  return list(await q.order("created_at", { ascending: false }).limit(200));
}
export type Need = Awaited<ReturnType<typeof fetchOpenNeeds>>[number];
