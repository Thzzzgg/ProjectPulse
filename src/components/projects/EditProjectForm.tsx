"use client";

import { useState, type FormEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { apiFetch, ApiError } from "@/lib/api-client";
import { projectDetailQueryKey } from "@/hooks/useProjectDetail";
import { projectsQueryKey } from "@/hooks/useProjects";
import { useSurface } from "@/components/theme/useSurface";
import type { ProjectDetail } from "@/lib/types";

const HEALTH_OVERRIDE_OPTIONS: { value: string; label: string }[] = [
  { value: "", label: "自動計算" },
  { value: "NORMAL", label: "正常" },
  { value: "WARNING", label: "警告" },
  { value: "DELAYED", label: "延遲" },
];

export function EditProjectForm({
  project,
  onConflict,
  onDone,
}: {
  project: ProjectDetail;
  onConflict: (message: string) => void;
  onDone: () => void;
}) {
  const queryClient = useQueryClient();
  const s = useSurface();
  const [name, setName] = useState(project.name);
  const [clientName, setClientName] = useState(project.clientName ?? "");
  const [address, setAddress] = useState(project.address);
  const [healthOverride, setHealthOverride] = useState(project.healthOverride ?? "");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setSubmitting(true);
    try {
      await apiFetch(`/api/projects/${project.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          name,
          clientName: clientName || null,
          address,
          healthOverride: healthOverride || null,
          version: project.version,
        }),
      });
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: projectDetailQueryKey(project.id) }),
        queryClient.invalidateQueries({ queryKey: projectsQueryKey() }),
      ]);
      onDone();
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        onConflict("此專案已被其他使用者更新，已顯示最新資料");
        await queryClient.invalidateQueries({ queryKey: projectDetailQueryKey(project.id) });
        onDone();
      } else {
        onConflict(err instanceof Error ? err.message : "更新失敗，請稍後再試");
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className={`mb-6 flex flex-col gap-4 ${s.panel}`}>
      <label className={`flex flex-col gap-1 ${s.label}`}>
        專案名稱
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
          className={s.input}
        />
      </label>
      <label className={`flex flex-col gap-1 ${s.label}`}>
        客戶名稱
        <input
          value={clientName}
          onChange={(e) => setClientName(e.target.value)}
          className={s.input}
        />
      </label>
      <label className={`flex flex-col gap-1 ${s.label}`}>
        日本地址
        <input
          value={address}
          onChange={(e) => setAddress(e.target.value)}
          required
          className={s.input}
        />
        <span className={s.muted}>變更地址會自動重新定位地圖座標。</span>
      </label>
      <label className={`flex flex-col gap-1 ${s.label}`}>
        健康狀況覆寫
        <select
          value={healthOverride}
          onChange={(e) => setHealthOverride(e.target.value)}
          className={s.input}
        >
          {HEALTH_OVERRIDE_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </label>
      <div className="flex gap-3">
        <button type="submit" disabled={submitting} className={s.btn}>
          <span>{submitting ? "儲存中…" : "儲存"}</span>
        </button>
        <button type="button" onClick={onDone} className={s.btnGhost}>
          <span>取消</span>
        </button>
      </div>
    </form>
  );
}
