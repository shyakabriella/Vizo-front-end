/* eslint-disable @typescript-eslint/no-require-imports -- CommonJS build script. */
/*
 * Deterministic generator for every Vizo Domains contract artifact.
 *
 *   node scripts/sync-domain-contract.cjs            regenerate from contracts/domains.openapi.json
 *   node scripts/sync-domain-contract.cjs --check    fail when a generated file is out of date
 *
 * Optional: --contract <file> and --out <directory>.
 */
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const crypto = require("node:crypto");
const { execFileSync } = require("node:child_process");

const args = process.argv.slice(2);
const option = (name, fallback) => {
  const index = args.indexOf(name);
  return index === -1 ? fallback : path.resolve(args[index + 1]);
};

const check = args.includes("--check");
const contractFile = option("--contract", path.resolve(__dirname, "../contracts/domains.openapi.json"));
const target = option("--out", path.resolve(__dirname, "../src/features/vizo-domains"));
const output = check ? fs.mkdtempSync(path.join(os.tmpdir(), "vizo-domain-contract-")) : target;

const methods = ["get", "post", "put", "patch", "delete"];
// Provider callback. It is signed by the payment provider and never called by a browser.
const excluded = new Set(["post_api_domains_webhook"]);

const spec = JSON.parse(fs.readFileSync(contractFile, "utf8"));

function fail(message) {
  throw new Error(`Domain contract: ${message}`);
}

function resolve(value, trail = []) {
  if (Array.isArray(value)) return value.map((entry) => resolve(entry, trail));
  if (!value || typeof value !== "object") return value;
  if (typeof value.$ref === "string") {
    const reference = value.$ref;
    if (!reference.startsWith("#/") || trail.includes(reference)) fail(`unsupported reference ${reference}`);
    const resolved = reference.slice(2).split("/").reduce((node, key) => node?.[key], spec);
    if (!resolved) fail(`missing reference ${reference}`);
    return resolve(resolved, [...trail, reference]);
  }
  return Object.fromEntries(Object.entries(value).map(([key, entry]) => [key, resolve(entry, trail)]));
}

function sorted(value) {
  if (Array.isArray(value)) return value.map(sorted);
  if (!value || typeof value !== "object") return value;
  return Object.fromEntries(Object.keys(value).sort().map((key) => [key, sorted(value[key])]));
}

const schemas = {};
function schemaKey(schema) {
  const canonical = sorted(resolve(schema));
  const key = `v_${crypto.createHash("sha256").update(JSON.stringify(canonical)).digest("hex")}`;
  schemas[key] = canonical;
  return key;
}

const operations = {};
const contracts = {};
const registry = {};
const identifiers = new Set();
let total = 0;

for (const [route, entry] of Object.entries(spec.paths)) {
  for (const [method, operation] of Object.entries(entry)) {
    if (!methods.includes(method)) continue;
    total++;
    const id = operation.operationId;
    if (!/^[a-z][A-Za-z0-9_]+$/.test(id ?? "")) fail(`invalid operation identifier for ${method} ${route}`);
    if (identifiers.has(id)) fail(`duplicate operation identifier ${id}`);
    identifiers.add(id);
    if (!route.startsWith("/api/")) fail(`unexpected path ${route}`);
    if (excluded.has(id)) continue;

    const parameters = operation.parameters ?? [];
    const placeholders = [...route.matchAll(/\{([^}]+)\}/g)].map((match) => match[1]).sort();
    const declared = parameters.filter((item) => item.in === "path").map((item) => item.name).sort();
    if (JSON.stringify(placeholders) !== JSON.stringify(declared)) fail(`path parameters differ for ${id}`);
    if (!parameters.some((item) => item.in === "header" && item.name === "X-Domains-Version" && item.required)) {
      fail(`missing version header for ${id}`);
    }

    operations[id] = {
      method: method.toUpperCase(),
      path: route.slice(4),
      group: route.startsWith("/api/admin/") ? "admin" : route.startsWith("/api/my/") ? "customer" : "marketplace",
    };
    const responses = {};
    const failures = {};
    for (const [status, response] of Object.entries(operation.responses)) {
      const schema = response.content?.["application/json"]?.schema;
      if (!schema) fail(`missing ${status} schema for ${id}`);
      (Number(status) < 400 ? responses : failures)[status] = schema;
    }
    if (!Object.keys(responses).length) fail(`missing success response for ${id}`);

    const outcome = (group) => Object.fromEntries(
      Object.keys(group).map((status) => [status, resolve(operation.responses[status])]),
    );
    contracts[id] = {
      parameters: resolve(parameters),
      requestBody: operation.requestBody ? resolve(operation.requestBody) : null,
      successResponses: outcome(responses),
      failureResponses: outcome(failures),
      security: operation.security ?? null,
    };

    registry[id] = {
      parameters: parameters.map((item) => ({
        name: item.name,
        in: item.in,
        required: Boolean(item.required),
        schema: schemaKey(item.schema),
      })),
      body: operation.requestBody
        ? {
            required: Boolean(operation.requestBody.required),
            schema: schemaKey(operation.requestBody.content["application/json"].schema),
          }
        : null,
      responses: Object.fromEntries(Object.entries(responses).map(([status, schema]) => [status, schemaKey(schema)])),
      failures: Object.fromEntries(Object.entries(failures).map(([status, schema]) => [status, schemaKey(schema)])),
    };
  }
}

const pretty = (value) => JSON.stringify(value, null, 2);
const write = (name, content) => fs.writeFileSync(path.join(output, name), content);

write("operations.ts", `// Generated from the verified Domains OpenAPI contract.
// Do not edit manually.

export const domainOperations = ${pretty(operations)} as const;

export type DomainOperation = keyof typeof domainOperations;
`);
write("endpoint-contracts.ts", `// Generated from verified Domains OpenAPI v1.
// Do not edit manually.

import type { DomainOperation } from "./operations";

export const endpointContracts = ${pretty(contracts)} as const satisfies Record<DomainOperation, unknown>;

export type EndpointContracts = typeof endpointContracts;
`);
write("validation-registry.json", `${JSON.stringify(registry)}\n`);
write("runtime-schemas.json", `${JSON.stringify(schemas)}\n`);

execFileSync(process.execPath, [path.join(__dirname, "generate-domain-validators.cjs"), output], { stdio: "pipe" });

const files = ["operations.ts", "endpoint-contracts.ts", "validation-registry.json", "runtime-schemas.json", "generated-validators.cjs"];

if (check) {
  const stale = files.filter((name) => {
    const current = path.join(target, name);
    return !fs.existsSync(current) || !fs.readFileSync(current).equals(fs.readFileSync(path.join(output, name)));
  });
  for (const name of files) fs.unlinkSync(path.join(output, name));
  fs.rmdirSync(output);
  if (stale.length) {
    console.error(`Out of date: ${stale.join(", ")}`);
    process.exit(1);
  }
}

console.log(JSON.stringify({
  contract: total,
  frontend: Object.keys(operations).length,
  excluded: [...excluded],
  schemas: Object.keys(schemas).length,
  mode: check ? "check" : "write",
}));
