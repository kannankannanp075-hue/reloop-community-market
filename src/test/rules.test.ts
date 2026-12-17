import { describe, expect, it } from "vitest";
import { estimateWasteKg } from "@/lib/impact";
import { itemSchema, validateImageFile } from "@/lib/item-schema";

const base = {
  title: "Study table", description: "", category_id: "7d2f3b9e-1c1a-4f6e-9a57-1f0a0c9a1b11", condition: "good" as const,
  city: "Chennai", area: "", exchange_wants: "A bookshelf",
};

describe("listing rules", () => {
  it("a sale needs a price above zero", () => {
    expect(itemSchema.safeParse({ ...base, listing_type: "sale", price: null }).success).toBe(false);
    expect(itemSchema.safeParse({ ...base, listing_type: "sale", price: 0 }).success).toBe(false);
    expect(itemSchema.parse({ ...base, listing_type: "sale", price: 450 }).price).toBe(450);
  });
  it("a donation is always free", () => {
    expect(itemSchema.parse({ ...base, listing_type: "donation", price: 300 }).price).toBeNull();
  });
  it("only exchanges keep the wanted-in-return text", () => {
    expect(itemSchema.parse({ ...base, listing_type: "exchange", price: null }).exchange_wants).toBe("A bookshelf");
    expect(itemSchema.parse({ ...base, listing_type: "donation", price: null }).exchange_wants).toBe("");
  });
  it("photos must be JPG, PNG or WebP under 5 MB", () => {
    expect(validateImageFile({ type: "image/jpeg", size: 1000 })).toBeNull();
    expect(validateImageFile({ type: "application/pdf", size: 1000 })).not.toBeNull();
    expect(validateImageFile({ type: "image/png", size: 6 * 1024 * 1024 })).not.toBeNull();
  });
});

describe("estimated waste reduction", () => {
  it("adds the per-category estimate for each completed item", () => {
    expect(estimateWasteKg([{ name: "Furniture", count: 2 }, { name: "Books", count: 3 }])).toBe(37.5);
  });
  it("is zero with no completed transactions", () => {
    expect(estimateWasteKg([])).toBe(0);
  });
});
