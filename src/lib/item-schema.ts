import { z } from "zod";

export const MAX_IMAGES = 5;
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
export const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];

export const itemSchema = z
  .object({
    title: z.string().trim().min(3, "Give the item a name (at least 3 characters)").max(120),
    description: z.string().trim().max(2000),
    category_id: z.string().uuid("Choose a category"),
    condition: z.enum(["new", "like_new", "good", "fair"]),
    listing_type: z.enum(["donation", "exchange", "sale"]),
    price: z.number().nullable(),
    city: z.string().trim().min(2, "Enter your city").max(80),
    area: z.string().trim().max(80),
    exchange_wants: z.string().trim().max(300),
  })
  .superRefine((v, ctx) => {
    if (v.listing_type === "sale") {
      if (v.price == null || !(v.price > 0)) ctx.addIssue({ code: "custom", path: ["price"], message: "Enter a price above zero" });
      else if (v.price > 1_000_000) ctx.addIssue({ code: "custom", path: ["price"], message: "Price is too high" });
    }
  })
  // Donations and exchanges never carry a price.
  .transform((v) => ({ ...v, price: v.listing_type === "sale" ? v.price : null, exchange_wants: v.listing_type === "exchange" ? v.exchange_wants : "" }));

export type ItemInput = z.infer<typeof itemSchema>;

export function validateImageFile(file: { type: string; size: number }): string | null {
  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) return "Only JPG, PNG or WebP photos are allowed";
  if (file.size > MAX_IMAGE_BYTES) return "Each photo must be smaller than 5 MB";
  return null;
}
