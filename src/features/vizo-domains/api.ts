import axios from "axios";
import { z } from "zod";

import { api } from "@/lib/api";
import { domainResponse, type DomainResult } from "./contracts";

import {
  domainOperations,
  type DomainOperation,
} from "./operations";

import {
  DomainValidationError,
  validateDomainRequest,
  validateDomainResponse,
  validateDomainFailure,
} from "./validation";

import registry from "./validation-registry.json";

type PathValue = string | number;

type QueryValue =
  | string
  | number
  | boolean
  | null
  | undefined;

export type DomainRequestOptions = {
  path?: Record<string, PathValue>;
  query?: Record<string, QueryValue>;
  body?: unknown;
  headers?: Record<string, string>;
  signal?: AbortSignal;
};

export function resolveDomainPath(
  operation: DomainOperation,
  values: Record<string, PathValue> = {},
): string {
  if (!Object.prototype.hasOwnProperty.call(
    domainOperations,
    operation,
  )) {
    throw new DomainValidationError("request");
  }

  const entry = domainOperations[operation];
  const used = new Set<string>();

  const path = entry.path.replace(
    /\{([^}]+)\}/g,
    (_, key: string) => {
      if (!Object.prototype.hasOwnProperty.call(
        values,
        key,
      )) {
        throw new DomainValidationError("parameter");
      }

      const value = values[key];

      if (
        typeof value !== "string" &&
        typeof value !== "number"
      ) {
        throw new DomainValidationError("parameter");
      }

      const normalized = String(value);

      if (!/^[A-Za-z0-9_-]+$/.test(normalized)) {
        throw new DomainValidationError("parameter");
      }

      used.add(key);

      return encodeURIComponent(normalized);
    },
  );

  if (
    Object.keys(values).some(
      (key) => !used.has(key),
    )
  ) {
    throw new DomainValidationError("parameter");
  }

  return path;
}

export function resolveDomainHeaders(
  operation: DomainOperation,
  supplied: Record<string, string> = {},
): Record<string, string> {
  if (!Object.prototype.hasOwnProperty.call(
    registry,
    operation,
  )) {
    throw new DomainValidationError("request");
  }

  const contract = registry[operation];

  const allowed = new Set(
    contract.parameters
      .filter(
        (parameter) => parameter.in === "header",
      )
      .map(
        (parameter) =>
          parameter.name.toLowerCase(),
      ),
  );

  const headers: Record<string, string> = {
    "x-domains-version": "1",
  };

  const seen = new Set<string>();

  for (const [key, value] of Object.entries(supplied)) {
    const name = key.toLowerCase();

    if (
      seen.has(name) ||
      name === "x-domains-version" ||
      !allowed.has(name) ||
      [
        "authorization",
        "cookie",
        "host",
        "content-length",
        "content-type",
        "accept",
        "connection",
        "origin",
        "referer",
        "proxy-authorization",
      ].includes(name) ||
      !/^[a-z0-9-]+$/.test(name) ||
      typeof value !== "string" ||
      /[\r\n\0]/.test(value)
    ) {
      throw new DomainValidationError("parameter");
    }

    seen.add(name);
    headers[name] = value;
  }

  return headers;
}

export async function domainRequest<T extends z.ZodType>(
  operation: DomainOperation,
  schema: T,
  options: DomainRequestOptions = {},
): Promise<DomainResult<z.infer<T>>> {
  const url = resolveDomainPath(
    operation,
    options.path,
  );

  const entry = domainOperations[operation];

  const headers = resolveDomainHeaders(
    operation,
    options.headers,
  );

  if (
    entry.method === "GET" &&
    options.body !== undefined
  ) {
    throw new DomainValidationError("request");
  }

  validateDomainRequest(operation, {
    path: options.path,
    query: options.query,
    body: options.body,
    headers,
  });

  let response;

  try {
    response = await api.request<unknown>({
      method: entry.method,
      url,
      params: options.query,
      data: options.body,
      signal: options.signal,
      headers: {
        Accept: "application/json",
        ...headers,
      },
    });
  } catch (error) {
    if (
      axios.isAxiosError(error) &&
      error.response
    ) {
      const status = error.response.status;

      const contract = registry[operation];

      if (
        Object.prototype.hasOwnProperty.call(
          contract.failures,
          String(status),
        )
      ) {
        validateDomainFailure(
          operation,
          status,
          error.response.data,
        );
      }
    }

    throw error;
  }

  validateDomainResponse(
    operation,
    response.status,
    response.data,
  );

  return domainResponse(schema).parse(
    response.data,
  ) as DomainResult<z.infer<T>>;
}
