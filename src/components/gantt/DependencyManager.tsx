"use client";

import { useState, type FormEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { apiFetch } from "@/lib/api-client";
import { projectDetailQueryKey } from "@/hooks/useProjectDetail";
import { projectHistoryQueryKey } from "@/hooks/useProjectHistory";
import { PHASE_LABEL, PHASE_ORDER } from "@/lib/phases";
import { useSurface } from "@/components/theme/useSurface";
import type { ProjectDetail } from "@/lib/types";

export function DependencyManager({
  project,
  onConflict,
}: {
  project: ProjectDetail;
  onConflict: (message: string) => void;
}) {
  const queryClient = useQueryClient();
  const s = useSurface();
  const [predecessorId, setPredecessorId] = useState("");
  const [successorId, setSuccessorId] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const orderedPhases = [...project.phases].sort(
    (a, b) => PHASE_ORDER.indexOf(a.type) - PHASE_ORDER.indexOf(b.type)
  );
  // SUPPORT tasks are pending/resolved issues (see SupportIssuesPanel), not
  // schedulable work, so they're not valid dependency endpoints.
  const taskOptions = orderedPhases
    .filter((phase) => phase.type !== "SUPPORT")
    .flatMap((phase) =>
      phase.tasks.map((task) => ({ id: task.id, label: `${PHASE_LABEL[phase.type]} · ${task.name}` }))
    );
  const taskLabelById = new Map(taskOptions.map((t) => [t.id, t.label]));

  const dependencyRows = orderedPhases.flatMap((phase) =>
    phase.tasks.flatMap((task) =>
      task.predecessorLinks.map((link) => ({
        id: link.id,
        predecessorId: link.predecessorId,
        successorLabel: `${PHASE_LABEL[phase.type]} · ${task.name}`,
      }))
    )
  );

  async function handleCreate(event: FormEvent) {
    event.preventDefault();
    if (!predecessorId || !successorId) return;
    setSubmitting(true);
    try {
      await apiFetch("/api/task-dependencies", {
        method: "POST",
        body: JSON.stringify({ predecessorId, successorId }),
      });
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: projectDetailQueryKey(project.id) }),
        queryClient.invalidateQueries({ queryKey: projectHistoryQueryKey(project.id) }),
      ]);
      setPredecessorId("");
      setSuccessorId("");
    } catch (err) {
      onConflict(err instanceof Error ? err.message : "建立依賴關係失敗");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(dependencyId: string) {
    try {
      await apiFetch(`/api/task-dependencies/${dependencyId}`, {
        method: "DELETE",
        body: JSON.stringify({}),
      });
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: projectDetailQueryKey(project.id) }),
        queryClient.invalidateQueries({ queryKey: projectHistoryQueryKey(project.id) }),
      ]);
    } catch (err) {
      onConflict(err instanceof Error ? err.message : "刪除依賴關係失敗");
    }
  }

  return (
    <section className={s.panel}>
      <h2 className={s.heading}>任務依賴關係</h2>
      <form onSubmit={handleCreate} className="mb-6 flex flex-wrap items-end gap-3">
        <label className={`flex flex-col gap-1 ${s.label}`}>
          前置任務
          <select
            value={predecessorId}
            onChange={(e) => setPredecessorId(e.target.value)}
            className={`mt-1 ${s.input}`}
            required
          >
            <option value="">選擇任務</option>
            {taskOptions.map((t) => (
              <option key={t.id} value={t.id}>
                {t.label}
              </option>
            ))}
          </select>
        </label>
        <span className={s.isEditorial ? "pb-3 text-[var(--ink-3)]" : "pb-2 text-slate-400"}>→</span>
        <label className={`flex flex-col gap-1 ${s.label}`}>
          後續任務
          <select
            value={successorId}
            onChange={(e) => setSuccessorId(e.target.value)}
            className={`mt-1 ${s.input}`}
            required
          >
            <option value="">選擇任務</option>
            {taskOptions.map((t) => (
              <option key={t.id} value={t.id}>
                {t.label}
              </option>
            ))}
          </select>
        </label>
        <button type="submit" disabled={submitting} className={s.btn}>
          <span>新增依賴</span>
        </button>
      </form>

      {dependencyRows.length === 0 ? (
        <p className={s.muted}>尚未設定任務依賴關係</p>
      ) : (
        <ul className="flex flex-col gap-1.5 text-sm">
          {dependencyRows.map((row) => (
            <li key={row.id} className={s.row}>
              <span>
                {taskLabelById.get(row.predecessorId) ?? "?"} → {row.successorLabel}
              </span>
              <button
                type="button"
                onClick={() => handleDelete(row.id)}
                className={
                  s.isEditorial
                    ? "ed-eyebrow text-[var(--alarm-ink)] hover:underline"
                    : "text-xs text-red-600 hover:underline"
                }
              >
                刪除
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
