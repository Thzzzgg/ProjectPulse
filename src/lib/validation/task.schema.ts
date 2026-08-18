import { z } from "zod";

export const createTaskSchema = z.object({
  phaseId: z.string().min(1),
  name: z.string().min(1, "任務名稱為必填"),
  description: z.string().optional(),
  assignee: z.string().optional(),
  startDate: z.string().datetime(),
  endDate: z.string().datetime(),
  progress: z.number().int().min(0).max(100).optional(),
  status: z.enum(["TODO", "IN_PROGRESS", "DONE", "BLOCKED"]).optional(),
  isMilestone: z.boolean().optional(),
  order: z.number().int().optional(),
  changedBy: z.string().optional(),
});
export type CreateTaskInput = z.infer<typeof createTaskSchema>;

export const updateTaskSchema = z.object({
  name: z.string().min(1).optional(),
  description: z.string().nullable().optional(),
  assignee: z.string().nullable().optional(),
  startDate: z.string().datetime().optional(),
  endDate: z.string().datetime().optional(),
  progress: z.number().int().min(0).max(100).optional(),
  status: z.enum(["TODO", "IN_PROGRESS", "DONE", "BLOCKED"]).optional(),
  isMilestone: z.boolean().optional(),
  order: z.number().int().optional(),
  changedBy: z.string().optional(),
  version: z.number().int(),
});
export type UpdateTaskInput = z.infer<typeof updateTaskSchema>;
