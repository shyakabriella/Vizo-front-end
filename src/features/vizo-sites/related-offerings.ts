import type { Offering } from "./content";

export function relatedOfferings(
  items: Offering[],
  current: Offering,
  limit = 6,
): Offering[] {
  const seen = new Set<string>([current.public_id]);

  const eligible = items.filter(item => {
    if (!item.is_available || seen.has(item.public_id)) {
      return false;
    }

    seen.add(item.public_id);
    return true;
  });

  const score = (item: Offering) => {
    const sameCategory = Boolean(
      current.category_public_id &&
      item.category_public_id === current.category_public_id
    );

    return (sameCategory ? 100 : 0)
      + (item.type === current.type ? 10 : 0);
  };

  return eligible
    .sort((a, b) => score(b) - score(a))
    .slice(0, Math.max(0, Math.min(12, limit)));
}
