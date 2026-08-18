import { z } from "zod";

export const createProjectSchema = z.object({
  name: z.string().min(1, "專案名稱為必填"),
  clientName: z.string().optional(),
  address: z.string().min(1, "地址為必填"),
  changedBy: z.string().optional(),
});
export type CreateProjectInput = z.infer<typeof createProjectSchema>;

export const updateProjectSchema = z.object({
  name: z.string().min(1).optional(),
  clientName: z.string().nullable().optional(),
  address: z.string().min(1).optional(),
  healthOverride: z.enum(["NORMAL", "WARNING", "DELAYED"]).nullable().optional(),
  isArchived: z.boolean().optional(),
  changedBy: z.string().optional(),
  version: z.number().int(),
});
export type UpdateProjectInput = z.infer<typeof updateProjectSchema>;

export const updatePhaseSchema = z.object({
  plannedStart: z.string().datetime().nullable().optional(),
  plannedEnd: z.string().datetime().nullable().optional(),
  actualStart: z.string().datetime().nullable().optional(),
  actualEnd: z.string().datetime().nullable().optional(),
  status: z.enum(["NOT_STARTED", "IN_PROGRESS", "COMPLETED", "ON_HOLD"]).optional(),
  changedBy: z.string().optional(),
  version: z.number().int(),
});
export type UpdatePhaseInput = z.infer<typeof updatePhaseSchema>;
