"use client";

import { useState, type FormEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { apiFetch, ApiError } from "@/lib/api-client";
import { projectDetailQueryKey } from "@/hooks/useProjectDetail";
import { projectsQueryKey } from "@/hooks/useProjects";
import { projectHistoryQueryKey } from "@/hooks/useProjectHistory";
import { computeSupportStats } from "@/lib/support";
import { useSurface } from "@/components/theme/useSurface";
import type { ProjectDetail, PhaseWithTasks, TaskWithLinks } from "@/lib/types";

const DAY_MS = 24 * 60 * 60 * 1000;

export function SupportIssuesPanel({
  project,
  supportPhase,
  onConflict,
}: {
  project: ProjectDetail;
  supportPhase: PhaseWithTasks;
  onConflict: (message: string) => void;
}) {
  const queryClient = useQueryClient();
  const s = useSurface();
  const [name, setName] = useState("");
  const [submittingNew, setSubmittingNew] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  const stats = computeSupportStats(supportPhase.tasks);

  async function refreshAll() {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: projectDetailQueryKey(project.id) }),
      queryClient.invalidateQueries({ queryKey: projectsQueryKey() }),
      queryClient.invalidateQueries({ queryKey: projectHistoryQueryKey(project.id) }),
    ]);
  }

  async function handleAddIssue(event: FormEvent) {
    event.preventDefault();
    if (!name.trim()) return;
    setSubmittingNew(true);
    try {
      const now = new Date();
      await apiFetch("/api/tasks", {
        method: "POST",
        body: JSON.stringify({
          phaseId: supportPhase.id,
          name,
          startDate: now.toISOString(),
          endDate: new Date(now.getTime() + DAY_MS).toISOString(),
          isMilestone: true,
        }),
      });
      // Recording an issue implicitly means the project has entered support —
      // otherwise the phase would stay NOT_STARTED and the health check
      // (which only evaluates pending issues once support has started) would
      // never see it.
      if (supportPhase.status === "NOT_STARTED") {
        await apiFetch(`/api/projects/${project.id}/phases/${supportPhase.id}`, {
          method: "PATCH",
          body: JSON.stringify({ status: "IN_PROGRESS", version: supportPhase.version }),
        });
      }
      await refreshAll();
      setName("");
    } catch (err) {
      onConflict(err instanceof Error ? err.message : "新增事項失敗，請稍後再試");
    } finally {
      setSubmittingNew(false);
    }
  }

  async function handleToggle(task: TaskWithLinks) {
    setTogglingId(task.id);
    const resolving = task.status !== "DONE";
    try {
      await apiFetch(`/api/tasks/${task.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          status: resolving ? "DONE" : "TODO",
          progress: resolving ? 100 : 0,
          version: task.version,
        }),
      });
      await refreshAll();
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        onConflict("此事項已被其他使用者更新，已顯示最新資料");
        await queryClient.invalidateQueries({ queryKey: projectDetailQueryKey(project.id) });
      } else {
        onConflict(err instanceof Error ? err.message : "更新失敗，請稍後再試");
      }
    } finally {
      setTogglingId(null);
    }
  }

  return (
    <section className={s.panel}>
      <div className={s.isEditorial ? "mb-6 flex items-baseline justify-between gap-4" : "mb-3 flex items-center justify-between"}>
        <h2 className={s.isEditorial ? "ed-title text-[1.5rem]" : "font-medium"}>售後事項</h2>
        <span className={s.subtle}>
          {stats.total === 0 ? "尚無紀錄" : `${stats.pending} 個待處理 / 共 ${stats.total} 筆`}
        </span>
      </div>

      <form onSubmit={handleAddIssue} className="mb-4 flex gap-2">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder={s.isEditorial ? "記錄新的售後事項" : "記錄新的售後事項…"}
          className={`flex-1 ${s.input}`}
        />
        <button type="submit" disabled={submittingNew} className={s.btn}>
          <span>新增</span>
        </button>
      </form>

      {supportPhase.tasks.length === 0 ? (
        <p className={s.muted}>尚無售後事項紀錄</p>
      ) : (
        <ul className="flex flex-col gap-1.5">
          {supportPhase.tasks.map((task) => (
            <li key={task.id} className={s.row}>
              <span
                className={
                  s.isEditorial
                    ? task.status === "DONE"
                      ? "text-[var(--ink-3)] line-through"
                      : "text-[var(--ink)]"
                    : task.status === "DONE"
                      ? "text-slate-400 line-through"
                      : "text-slate-700"
                }
              >
                {task.name}
              </span>
              <button
                type="button"
                onClick={() => handleToggle(task)}
                disabled={togglingId === task.id}
                className={
                  s.isEditorial
                    ? "ed-tag disabled:opacity-50"
                    : `rounded px-2 py-0.5 text-xs font-medium disabled:opacity-50 ${
                        task.status === "DONE"
                          ? "bg-emerald-100 text-emerald-700"
                          : "bg-amber-100 text-amber-700"
                      }`
                }
                data-tone={s.isEditorial && task.status !== "DONE" ? "alarm" : undefined}
              >
                {task.status === "DONE" ? "已處理" : "待處理"}
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
