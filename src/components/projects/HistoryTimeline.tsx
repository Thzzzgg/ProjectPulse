"use client";

import { useProjectHistory } from "@/hooks/useProjectHistory";
import { useSurface } from "@/components/theme/useSurface";
import type { HistoryEntry } from "@/lib/types";

const ENTITY_LABEL: Record<string, string> = {
  PROJECT: "專案",
  PHASE: "階段",
  TASK: "任務",
  DEPENDENCY: "依賴關係",
};

const ACTION_LABEL: Record<string, string> = {
  CREATE: "新增",
  UPDATE: "更新",
  DELETE: "刪除",
};

const ACTION_COLOR: Record<string, string> = {
  CREATE: "bg-emerald-100 text-emerald-800",
  UPDATE: "bg-blue-100 text-blue-800",
  DELETE: "bg-red-100 text-red-800",
};

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/;

function formatValue(value: unknown): string {
  if (value === null || value === undefined) return "—";
  if (typeof value === "boolean") return value ? "是" : "否";
  if (typeof value === "string" && ISO_DATE_RE.test(value)) {
    const d = new Date(value);
    return `${d.getFullYear()}/${d.getMonth() + 1}/${d.getDate()}`;
  }
  return String(value);
}

function formatTimestamp(value: string | Date): string {
  const d = new Date(value);
  return `${d.getFullYear()}/${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, "0")}:${String(
    d.getMinutes()
  ).padStart(2, "0")}`;
}

function FieldChanges({ entry }: { entry: HistoryEntry }) {
  const changes = entry.fieldChanges as Record<string, { before: unknown; after: unknown }> | null;
  if (!changes || Object.keys(changes).length === 0) return null;

  return (
    <ul className="mt-1 flex flex-col gap-0.5 text-xs text-slate-500">
      {Object.entries(changes).map(([field, change]) => (
        <li key={field}>
          <span className="font-medium">{field}</span>: {formatValue(change.before)} → {formatValue(change.after)}
        </li>
      ))}
    </ul>
  );
}

export function HistoryTimeline({ projectId }: { projectId: string }) {
  const s = useSurface();
  const { data, isLoading, isError, fetchNextPage, hasNextPage, isFetchingNextPage } =
    useProjectHistory(projectId);

  const entries = data?.pages.flatMap((page) => page.entries) ?? [];

  return (
    <section className={s.panel}>
      <h2 className={s.heading}>歷史紀錄</h2>

      {isLoading && <p className={s.muted}>載入中…</p>}
      {isError && <p className={s.danger}>讀取歷史紀錄失敗</p>}
      {!isLoading && entries.length === 0 && <p className={s.muted}>尚無歷史紀錄</p>}

      <ul className="flex flex-col gap-3">
        {entries.map((entry) => (
          <li key={entry.id} className="flex gap-3 border-l-2 border-slate-100 pl-3">
            <div className="flex-1">
              <div className="flex items-center gap-2 text-sm">
                <span className={`rounded px-1.5 py-0.5 text-xs font-medium ${ACTION_COLOR[entry.action]}`}>
                  {ACTION_LABEL[entry.action] ?? entry.action}
                </span>
                <span className="text-slate-600">{ENTITY_LABEL[entry.entityType] ?? entry.entityType}</span>
                {entry.changedBy && <span className="text-slate-400">· {entry.changedBy}</span>}
                <span className="ml-auto text-xs text-slate-400">{formatTimestamp(entry.changedAt)}</span>
              </div>
              <FieldChanges entry={entry} />
            </div>
          </li>
        ))}
      </ul>

      {hasNextPage && (
        <button
          type="button"
          onClick={() => fetchNextPage()}
          disabled={isFetchingNextPage}
          className={`mt-4 ${s.isEditorial ? "ed-eyebrow ed-eyebrow--ink underline" : "text-sm text-slate-500 hover:text-slate-900"} disabled:opacity-50`}
        >
          {isFetchingNextPage ? "載入中…" : "載入更多"}
        </button>
      )}
    </section>
  );
}
