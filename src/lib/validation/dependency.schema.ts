import { z } from "zod";

export const createDependencySchema = z
  .object({
    predecessorId: z.string().min(1),
    successorId: z.string().min(1),
    type: z.enum(["FS", "SS", "FF", "SF"]).optional(),
    lagDays: z.number().int().optional(),
    changedBy: z.string().optional(),
  })
  .refine((data) => data.predecessorId !== data.successorId, {
    message: "前置任務與後續任務不可相同",
    path: ["successorId"],
  });
export type CreateDependencyInput = z.infer<typeof createDependencySchema>;
