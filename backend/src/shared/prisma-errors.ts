import { Prisma } from "@prisma/client";
import { ConflictError } from "./errors";

function normalizeFieldName(field: string): string {
  return field.replace(/_([a-z0-9])/g, (_, char: string) => char.toUpperCase());
}

function compositeKeyFromFields(fields: string[]): string {
  return fields.map(normalizeFieldName).join("_");
}

function lookupMessage(
  messages: Record<string, string>,
  keys: string[],
): string | undefined {
  for (const key of keys) {
    const message = messages[key];
    if (message) {
      return message;
    }
  }

  return undefined;
}

function resolveUniqueConflictMessage(
  target: unknown,
  messages: Record<string, string>,
): string | undefined {
  if (typeof target === "string") {
    return lookupMessage(messages, [target, normalizeFieldName(target)]);
  }

  if (!Array.isArray(target)) {
    return undefined;
  }

  const fields = target.filter((field): field is string => typeof field === "string");
  if (fields.length === 0) {
    return undefined;
  }

  if (fields.length === 1) {
    const field = fields[0];
    return lookupMessage(messages, [field, normalizeFieldName(field)]);
  }

  const compositeKey = compositeKeyFromFields(fields);
  const sortedCompositeKey = [...fields].map(normalizeFieldName).sort().join("_");

  return lookupMessage(messages, [
    compositeKey,
    sortedCompositeKey,
    ...fields.flatMap((field) => [field, normalizeFieldName(field)]),
  ]);
}

export function rethrowUniqueAsConflict(
  error: unknown,
  messages: Record<string, string>,
): never {
  if (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === "P2002"
  ) {
    const message = resolveUniqueConflictMessage(error.meta?.target, messages);
    if (message) {
      throw new ConflictError(message);
    }

    throw new ConflictError();
  }

  throw error;
}

export function isPrismaUniqueViolation(error: unknown): error is Prisma.PrismaClientKnownRequestError {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === "P2002"
  );
}
