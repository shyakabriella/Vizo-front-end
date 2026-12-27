import { z } from "zod";

export const domainPagination = z.object({
  total: z.number().int().nonnegative(),
  current_page: z.number().int().positive(),
  per_page: z.number().int().positive(),
  last_page: z.number().int().nonnegative(),
});

export const domainMeta = z.object({
  version: z.literal(1),
  request_id: z.uuid(),
  pagination: domainPagination.nullable(),
});

export function domainResponse<T extends z.ZodType>(
  schema: T,
) {
  return z.object({
    data: schema,
    error: z.null(),
    meta: domainMeta,
  });
}

export type DomainMeta = z.infer<typeof domainMeta>;

export type DomainResult<T> = {
  data: T;
  error: null;
  meta: DomainMeta;
};
