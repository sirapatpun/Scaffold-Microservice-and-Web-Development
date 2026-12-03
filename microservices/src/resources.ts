
import { asc, eq } from "drizzle-orm";
import { db } from "./db/client";
import { resources } from "./db/schema";

export class ServiceError extends Error {
  constructor(
    public status: 404 | 409 | 422,
    public code: string,
    message: string,
  ) {
    super(message);
    this.name = "ServiceError";
  }
}

export type Resource = {
  id: string;
  code: string;
  name: string;
  isActive: boolean;
  createdAt: string;
};

function toResource(row: typeof resources.$inferSelect): Resource {
  return {
    id: row.id,
    code: row.code,
    name: row.name,
    isActive: row.isActive,
    createdAt: row.createdAt.toISOString(),
  };
}

function validateText(code: string, name: string): void {
  if (!code.trim() || !name.trim()) {
    throw new ServiceError(
      422,
      "VALIDATION_ERROR",
      "code and name must not be empty",
    );
  }
}

function isDuplicateCode(error: unknown): boolean {
  return (
    error instanceof Error &&
    error.message.includes("UNIQUE constraint failed: resources.code")
  );
}

export function listResources(): Resource[] {
  return db
    .select()
    .from(resources)
    .orderBy(asc(resources.code))
    .all()
    .map(toResource);
}

export function getResourceById(id: string): Resource {
  const row = db
    .select()
    .from(resources)
    .where(eq(resources.id, id))
    .get();

  if (!row) {
    throw new ServiceError(404, "NOT_FOUND", "Resource not found");
  }

  return toResource(row);
}

export function createResource(input: {
  code: string;
  name: string;
}): Resource {
  validateText(input.code, input.name);

  const id = crypto.randomUUID();

  try {
    const [row] = db
      .insert(resources)
      .values({
        id,
        code: input.code.trim(),
        name: input.name.trim(),
        isActive: true,
        createdAt: new Date(),
      })
      .returning()
      .all();

    if (!row) {
        throw new Error("Failed to create resource");
    }

    return toResource(row);
  } catch (error) {
    if (isDuplicateCode(error)) {
      throw new ServiceError(
        409,
        "CODE_ALREADY_EXISTS",
        "Resource code already exists",
      );
    }

    throw error;
  }
}

export function updateResource(
  id: string,
  input: {
    code: string;
    name: string;
    isActive: boolean;
  },
): Resource {
  validateText(input.code, input.name);

  const existing = db
    .select()
    .from(resources)
    .where(eq(resources.id, id))
    .get();

  if (!existing) {
    throw new ServiceError(404, "NOT_FOUND", "Resource not found");
  }

  try {
    const [row] = db
      .update(resources)
      .set({
        code: input.code.trim(),
        name: input.name.trim(),
        isActive: input.isActive,
      })
      .where(eq(resources.id, id))
      .returning()
      .all();

    if (!row) {
        throw new Error("Failed to update resource");
    }

    return toResource(row);
  } catch (error) {
    if (isDuplicateCode(error)) {
      throw new ServiceError(
        409,
        "CODE_ALREADY_EXISTS",
        "Resource code already exists",
      );
    }

    throw error;
  }
}

export function deleteResource(
  id: string,
): { id: string; deleted: true } {
  const [row] = db
    .delete(resources)
    .where(eq(resources.id, id))
    .returning({ id: resources.id })
    .all();

  if (!row) {
    throw new ServiceError(404, "NOT_FOUND", "Resource not found");
  }

  return {
    id: row.id,
    deleted: true,
  };
}
