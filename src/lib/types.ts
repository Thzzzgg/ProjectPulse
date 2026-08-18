import type { Project, Phase, Task, TaskDependency, ProjectHistory } from "@prisma/client";

export type ProjectListItem = Project & { phases: Phase[] };
export type TaskWithLinks = Task & { predecessorLinks: TaskDependency[]; successorLinks: TaskDependency[] };
export type PhaseWithTasks = Phase & { tasks: TaskWithLinks[] };
export type ProjectDetail = Project & { phases: PhaseWithTasks[] };
export type HistoryEntry = ProjectHistory;
