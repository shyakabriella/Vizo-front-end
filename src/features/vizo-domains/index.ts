export {
  domainRequest,
  resolveDomainPath,
  resolveDomainHeaders,
  type DomainRequestOptions,
} from "./api";

export {
  domainOperations,
  type DomainOperation,
} from "./operations";

export {
  domainPagination,
  domainMeta,
  domainResponse,
  type DomainMeta,
  type DomainResult,
} from "./contracts";

export { domainErrorMessage } from "./errors";

export {
  DomainValidationError,
  validateDomainRequest,
  validateDomainResponse,
  validateDomainFailure,
} from "./validation";
