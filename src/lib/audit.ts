import type { Prisma, AuditAction, AuditEntity } from "@prisma/client";

export type TransactionClient = Prisma.TransactionClient;

export function diffFields<T extends Record<string, unknown>>(
  before: T | null,
  after: T,
  fields: (keyof T & string)[]
): Record<string, { before: unknown; after: unknown }> {
  const changes: Record<string, { before: unknown; after: unknown }> = {};
  for (const field of fields) {
    const beforeValue = before ? before[field] : undefined;
    const afterValue = after[field];
    const beforeSerialized = beforeValue instanceof Date ? beforeValue.toISOString() : beforeValue;
    const afterSerialized = afterValue instanceof Date ? afterValue.toISOString() : afterValue;
    if (JSON.stringify(beforeSerialized) !== JSON.stringify(afterSerialized)) {
      changes[field] = { before: beforeSerialized ?? null, after: afterSerialized ?? null };
    }
  }
  return changes;
}

export async function recordHistory(
  tx: TransactionClient,
  params: {
    projectId: string;
    entityType: AuditEntity;
    entityId: string;
    action: AuditAction;
    fieldChanges: Record<string, unknown>;
    changedBy?: string | null;
  }
): Promise<void> {
  if (params.action === "UPDATE" && Object.keys(params.fieldChanges).length === 0) {
    return;
  }
  await tx.projectHistory.create({
    data: {
      projectId: params.projectId,
      entityType: params.entityType,
      entityId: params.entityId,
      action: params.action,
      fieldChanges: params.fieldChanges as Prisma.InputJsonValue,
      changedBy: params.changedBy ?? null,
    },
  });
}
