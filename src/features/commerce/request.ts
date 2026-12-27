import { z } from "zod";
import { envelope } from "./contract";

export class CommerceRequestError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

export async function commerceRequest<T extends z.ZodType>(schema: T, action: string, data: object, key?: string): Promise<z.output<T>> {
  const response = await fetch("/_vizo-commerce-api", {
    method: "POST", headers: { "Content-Type": "application/json", ...(key && { "Idempotency-Key": key }) },
    body: JSON.stringify({ action, data }), cache: "no-store", credentials: "omit", referrerPolicy: "no-referrer",
  });
  const result: unknown = await response.json();
  if (!response.ok) {
    const error = z.object({ message: z.string() }).safeParse(result);
    throw new CommerceRequestError(response.status, error.success ? error.data.message : "The request could not be completed.");
  }
  return envelope(schema, result);
}

