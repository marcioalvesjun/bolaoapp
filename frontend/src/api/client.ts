import { getToken } from "./token";

export const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:3333/api";

/** Base URL without /api prefix — used for static uploads. */
export const SERVER_URL = API_URL.replace(/\/api\/?$/, "");

type RequestOptions = Omit<RequestInit, "body"> & {
  body?: unknown;
};

let unauthorizedHandler: (() => void) | null = null;

export function setUnauthorizedHandler(handler: (() => void) | null): void {
  unauthorizedHandler = handler;
}

const SESSION_AUTH_CODES = new Set(["AUTH_TOKEN_MISSING", "AUTH_TOKEN_INVALID", "AUTH_REQUIRED"]);

export class UnauthorizedError extends Error {
  readonly code?: string;
  readonly sessionExpired: boolean;

  constructor(message: string, options?: { code?: string; sessionExpired?: boolean }) {
    super(message);
    this.name = "UnauthorizedError";
    this.code = options?.code;
    this.sessionExpired = options?.sessionExpired ?? true;
  }
}

export class ForbiddenError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ForbiddenError";
  }
}

export function isUnauthorizedError(error: unknown): error is UnauthorizedError {
  return error instanceof UnauthorizedError;
}

export function isSessionExpiredError(error: unknown): boolean {
  return isUnauthorizedError(error) && error.sessionExpired;
}

function isSessionAuthFailure(status: number, code: string | undefined, hasToken: boolean): boolean {
  if (status !== 401 || !hasToken) {
    return false;
  }

  if (!code) {
    return true;
  }

  return SESSION_AUTH_CODES.has(code);
}

export function isForbiddenError(error: unknown): error is ForbiddenError {
  return error instanceof ForbiddenError;
}

export function isNotFoundError(error: unknown): boolean {
  return isApiError(error) && error.status === 404;
}

export type ZodFlattenedDetails = {
  formErrors: string[];
  fieldErrors: Record<string, string[]>;
};

export class ApiError extends Error {
  readonly status: number;
  readonly details?: unknown;

  constructor(message: string, status: number, details?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.details = details;
  }
}

export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError;
}

export function getValidationFieldErrors(error: unknown): Record<string, string> {
  if (!(error instanceof ApiError) || !error.details) return {};

  const details = error.details as ZodFlattenedDetails;
  const fieldErrors = details.fieldErrors ?? {};

  return Object.fromEntries(
    Object.entries(fieldErrors)
      .filter(([, messages]) => messages.length > 0)
      .map(([field, messages]) => [field, messages[0]]),
  );
}

export function getValidationFormErrors(error: unknown): string[] {
  if (!(error instanceof ApiError) || !error.details) return [];

  const details = error.details as ZodFlattenedDetails;
  return details.formErrors ?? [];
}

function handleUnauthorizedResponse(token: string | null): void {
  if (token) {
    unauthorizedHandler?.();
  }
}

/**
 * Cliente HTTP simples baseado em fetch. Injeta o token JWT quando disponível.
 */
export async function apiFetch<T = unknown>(
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  const { body, headers, ...rest } = options;

  const isFormData = body instanceof FormData;
  const token = getToken();

  const response = await fetch(`${API_URL}${path}`, {
    ...rest,
    headers: {
      ...(isFormData ? {} : { "Content-Type": "application/json" }),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
    body: body === undefined ? undefined : isFormData ? (body as FormData) : JSON.stringify(body),
  });

  if (response.status === 204) {
    return undefined as T;
  }

  const isJson = response.headers.get("content-type")?.includes("application/json");
  const data = isJson ? await response.json() : await response.text();

  if (!response.ok) {
    const payload = isJson
      ? (data as { message?: string; details?: unknown; code?: string })
      : undefined;
    const message = payload?.message || `Erro ${response.status}`;
    const details = payload?.details;
    const code = payload?.code;

    if (response.status === 401) {
      const sessionExpired = isSessionAuthFailure(response.status, code, !!token);
      if (sessionExpired) {
        handleUnauthorizedResponse(token);
      }
      throw new UnauthorizedError(message, { code, sessionExpired });
    }

    if (response.status === 403) {
      throw new ForbiddenError(message);
    }

    throw new ApiError(message, response.status, details);
  }

  return data as T;
}

export async function fetchWithAuth(path: string, options: RequestInit = {}): Promise<Response> {
  const token = getToken();
  const response = await fetch(`${SERVER_URL}${path}`, {
    ...options,
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });

  if (response.status === 401) {
    const isJson = response.headers.get("content-type")?.includes("application/json");
    const data = isJson ? await response.json() : undefined;
    const payload = data as { message?: string; code?: string } | undefined;
    const message = payload?.message || "Sessão expirada";
    const code = payload?.code;
    const sessionExpired = isSessionAuthFailure(response.status, code, !!token);

    if (sessionExpired) {
      handleUnauthorizedResponse(token);
    }

    throw new UnauthorizedError(message, { code, sessionExpired });
  }

  return response;
}
