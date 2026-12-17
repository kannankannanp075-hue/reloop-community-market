// Rough average weights (kg) of one reused item per category. These are estimates for
// illustration only, not measured values.
export const ESTIMATED_KG_PER_ITEM: Record<string, number> = {
  Books: 0.5, Electronics: 2, Clothing: 0.4, Furniture: 18, Toys: 0.6,
  "Home Appliances": 12, "Kitchen Items": 1.5, "Sports Equipment": 2, Others: 1,
};
const DEFAULT_KG = 1;

export type CategoryCount = { name: string; count: number };

/** Estimated kilograms kept out of the waste stream, from completed transactions per category. */
export function estimateWasteKg(byCategory: CategoryCount[]): number {
  const total = byCategory.reduce((sum, c) => sum + Math.max(0, c.count) * (ESTIMATED_KG_PER_ITEM[c.name] ?? DEFAULT_KG), 0);
  return Math.round(total * 10) / 10;
}
