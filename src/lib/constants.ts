import {
  BookOpen, Laptop, Shirt, Armchair, ToyBrick, WashingMachine, CookingPot, Dumbbell, Package,
  Gift, Repeat2, Tag, type LucideIcon,
} from "lucide-react";
import { formatDistanceToNow, format } from "date-fns";

export type ListingType = "donation" | "exchange" | "sale";
export type ItemCondition = "new" | "like_new" | "good" | "fair";
export type ItemStatus = "available" | "reserved" | "completed" | "removed";
export type RequestStatus = "pending" | "accepted" | "rejected" | "cancelled" | "completed";
export type UserType = "individual" | "student" | "ngo";

export const LISTING_TYPES: Record<ListingType, { label: string; verb: string; done: string; icon: LucideIcon; blurb: string }> = {
  donation: { label: "Free donation", verb: "Donate", done: "Donated", icon: Gift, blurb: "Give it away for free to someone who needs it." },
  exchange: { label: "Exchange", verb: "Exchange", done: "Exchanged", icon: Repeat2, blurb: "Swap it for something you actually need." },
  sale: { label: "For sale", verb: "Sell", done: "Sold", icon: Tag, blurb: "Sell it second-hand at a fair price." },
};
export const LISTING_TYPE_KEYS: ListingType[] = ["donation", "exchange", "sale"];

export const CONDITIONS: Record<ItemCondition, string> = { new: "Brand new", like_new: "Like new", good: "Good", fair: "Fair" };
export const CONDITION_KEYS: ItemCondition[] = ["new", "like_new", "good", "fair"];

export const ITEM_STATUS: Record<ItemStatus, string> = { available: "Available", reserved: "Reserved", completed: "Completed", removed: "Hidden" };
export const REQUEST_STATUS: Record<RequestStatus, string> = {
  pending: "Pending", accepted: "Accepted", rejected: "Rejected", cancelled: "Cancelled", completed: "Completed",
};
export const USER_TYPES: Record<UserType, string> = { individual: "Individual", student: "Student", ngo: "NGO" };

export const CATEGORY_ICONS: Record<string, LucideIcon> = {
  books: BookOpen, electronics: Laptop, clothing: Shirt, furniture: Armchair, toys: ToyBrick,
  "home-appliances": WashingMachine, "kitchen-items": CookingPot, "sports-equipment": Dumbbell, others: Package,
};
export const categoryIcon = (slug: string | null | undefined): LucideIcon => (slug ? CATEGORY_ICONS[slug] : undefined) ?? Package;

const inr = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });
export const formatPrice = (n: number | null | undefined) => (n == null ? "" : inr.format(n));
export const timeAgo = (iso: string) => formatDistanceToNow(new Date(iso), { addSuffix: true });
export const formatDate = (iso: string) => format(new Date(iso), "d MMM yyyy");
export const formatBytes = (b: number) =>
  b < 1024 ? `${b} B` : b < 1024 * 1024 ? `${(b / 1024).toFixed(1)} KB` : `${(b / 1024 / 1024).toFixed(1)} MB`;
export const errorMessage = (e: unknown) => (e instanceof Error ? e.message : typeof e === "object" && e && "message" in e ? String(e.message) : "Something went wrong");
