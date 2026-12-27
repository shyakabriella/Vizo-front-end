import { z } from "zod";
import type { CommerceCatalog } from "./contract.ts";

const identifier = z.string().regex(/^[A-Za-z0-9-]{1,100}$/);
const lineSchema = z.object({
  product: identifier,
  variant: identifier,
  modifiers: z.array(identifier).max(1000),
  quantity: z.number().int().min(1).max(100),
}).strict();
const storedCart = z.object({ version: z.literal(1), lines: z.array(lineSchema).max(50) }).strict();
export type RestaurantLine = z.infer<typeof lineSchema>;
export type Fulfillment = "dine_in" | "pickup" | "delivery";

export const cartLimits = { maximum_cart_lines: 50, maximum_line_quantity: 100, maximum_order_quantity: 500 };

export function restaurantCartKey(business: string, preview: boolean) {
  return `vizo:restaurant:${business}:${preview ? "preview" : "public"}:cart`;
}

export function lineKey(line: RestaurantLine) {
  return [line.product, line.variant, ...line.modifiers.toSorted()].join(":");
}

export function countUnits(lines: RestaurantLine[]) {
  return lines.reduce((total, line) => total + line.quantity, 0);
}

export function describeLine(catalog: CommerceCatalog, line: RestaurantLine) {
  const product = catalog.items.find((item) => item.public_id === line.product);
  const variant = product?.variants.find((item) => item.public_id === line.variant);
  if (!product || !variant || new Set(line.modifiers).size !== line.modifiers.length) return null;
  const options = product.modifiers.flatMap((group) => group.options.filter((option) => line.modifiers.includes(option.public_id)));
  if (options.length !== line.modifiers.length || product.modifiers.some((group) => {
    const count = group.options.filter((option) => line.modifiers.includes(option.public_id)).length;
    return count < group.minimum_selections || count > group.maximum_selections;
  })) return null;
  return { product, variant, options, unit: variant.price_minor + options.reduce((total, option) => total + option.price_minor, 0) };
}

export function canFulfill(catalog: CommerceCatalog, lines: RestaurantLine[], location: string, method: Fulfillment) {
  return lines.every((line) => {
    const details = describeLine(catalog, line);
    if (!details?.product.locations.some((assignment) => assignment.id === location && assignment[method])) return false;
    const stock = details.variant.stock;
    return !stock || (stock[location] ?? 0) >= countUnits(lines.filter((row) => row.variant === line.variant));
  });
}

export function updateLine(catalog: CommerceCatalog, lines: RestaurantLine[], line: RestaurantLine, quantity: number) {
  const key = lineKey(line);
  const previous = lines.find((row) => lineKey(row) === key);
  const other = lines.filter((row) => lineKey(row) !== key);
  if (quantity === 0) return { lines: other };
  const details = describeLine(catalog, line);
  const limits = catalog.limits ?? cartLimits;
  const currentProduct = countUnits(other.filter((row) => row.product === line.product));
  if (!details || !Number.isInteger(quantity) || quantity < 1 || quantity > limits.maximum_line_quantity
    || currentProduct + quantity > details.product.maximum_quantity || countUnits(other) + quantity > limits.maximum_order_quantity
    || other.length >= limits.maximum_cart_lines) return { error: "This selection exceeds the available quantity or cart limit." };
  if (currentProduct + quantity < details.product.minimum_quantity) return { error: `Order at least ${details.product.minimum_quantity} of this product.` };
  const next = { ...line, quantity };
  const updated = previous ? lines.map((row) => lineKey(row) === key ? next : row) : [...lines, next];
  if (!catalog.locations.some((branch) => (["pickup", "dine_in", "delivery"] as const)
    .some((method) => branch[method] && canFulfill(catalog, updated, branch.id, method)))) {
    return { error: "No branch can fulfill the selected items and quantities together." };
  }
  return { lines: updated };
}

export function readRestaurantCart(value: string, catalog: CommerceCatalog) {
  try {
    const data = storedCart.parse(JSON.parse(value));
    const seen = new Set<string>();
    return data.lines.filter((line) => {
      const key = lineKey(line);
      if (seen.has(key) || !describeLine(catalog, line)) return false;
      seen.add(key);
      return true;
    });
  } catch {
    return [];
  }
}
