import validators from "./generated-validators.cjs";
import registry from "./validation-registry.json";

import type { DomainOperation } from "./operations";

type ValidationPhase =
  | "parameter"
  | "request"
  | "response";

type ParameterContract = {
  name: string;
  in: string;
  required: boolean;
  schema: string;
};

type OperationContract = {
  parameters: ParameterContract[];
  body: {
    required: boolean;
    schema: string;
  } | null;
  responses: Record<string, string>;
  failures: Record<string, string>;
};

const operations = registry as Record<
  DomainOperation,
  OperationContract
>;

export class DomainValidationError extends Error {
  constructor(
    public readonly phase: ValidationPhase,
  ) {
    super(
      phase === "response"
        ? "Invalid domain service response."
        : "Invalid domain request.",
    );

    this.name = "DomainValidationError";
  }
}

function check(
  key: string,
  value: unknown,
  phase: ValidationPhase,
): void {
  if (
    !Object.prototype.hasOwnProperty.call(
      validators,
      key,
    )
  ) {
    throw new DomainValidationError(phase);
  }

  const validate = validators[key];

  if (
    typeof validate !== "function" ||
    !validate(value)
  ) {
    throw new DomainValidationError(phase);
  }
}

export function validateDomainRequest(
  operation: DomainOperation,
  input: {
    path?: Record<string, unknown>;
    query?: Record<string, unknown>;
    body?: unknown;
    headers?: Record<string, string>;
  },
): void {
  const contract = operations[operation];

  if (!contract) {
    throw new DomainValidationError("request");
  }

  const headers = Object.fromEntries(
    Object.entries(input.headers ?? {}).map(
      ([key, value]) => [
        key.toLowerCase(),
        value,
      ],
    ),
  );

  for (const parameter of contract.parameters) {
    let value: unknown;

    switch (parameter.in) {
      case "path":
        value = input.path?.[parameter.name];
        break;

      case "query":
        value = input.query?.[parameter.name];
        break;

      case "header":
        value =
          headers[parameter.name.toLowerCase()];
        break;

      default:
        throw new DomainValidationError("parameter");
    }

    if (value === undefined) {
      if (parameter.required) {
        throw new DomainValidationError("parameter");
      }

      continue;
    }

    check(
      parameter.schema,
      value,
      "parameter",
    );
  }

  for (const location of ["path", "query"] as const) {
    for (const key of Object.keys(input[location] ?? {})) {
      const allowed = contract.parameters.some(
        (parameter) =>
          parameter.in === location &&
          parameter.name === key,
      );

      if (!allowed) {
        throw new DomainValidationError("parameter");
      }
    }
  }

  if (contract.body) {
    if (input.body === undefined) {
      if (contract.body.required) {
        throw new DomainValidationError("request");
      }
    } else {
      check(
        contract.body.schema,
        input.body,
        "request",
      );
    }
  } else if (input.body !== undefined) {
    throw new DomainValidationError("request");
  }
}

export function validateDomainResponse(
  operation: DomainOperation,
  status: number,
  value: unknown,
): void {
  const key =
    operations[operation]?.responses[String(status)];

  if (!key) {
    throw new DomainValidationError("response");
  }

  check(key, value, "response");
}

export function validateDomainFailure(
  operation: DomainOperation,
  status: number,
  value: unknown,
): void {
  const key =
    operations[operation]?.failures[String(status)];

  if (!key) {
    throw new DomainValidationError("response");
  }

  check(key, value, "response");
}
