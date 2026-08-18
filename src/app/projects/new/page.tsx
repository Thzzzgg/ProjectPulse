"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { apiFetch } from "@/lib/api-client";
import { projectsQueryKey } from "@/hooks/useProjects";
import { useSkin } from "@/components/theme/SkinProvider";

export default function NewProjectPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { isEditorial } = useSkin();
  const [name, setName] = useState("");
  const [clientName, setClientName] = useState("");
  const [address, setAddress] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const project = await apiFetch<{ id: string }>("/api/projects", {
        method: "POST",
        body: JSON.stringify({
          name,
          clientName: clientName || undefined,
          address,
        }),
      });
      await queryClient.invalidateQueries({ queryKey: projectsQueryKey() });
      router.push(`/projects/${project.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "建立專案失敗，請稍後再試");
      setSubmitting(false);
    }
  }

  if (isEditorial) {
    return (
      <div className="ed-container ed-enter pb-24 pt-10">
        <div className="border-t border-[var(--ink)] pt-4">
          <p className="ed-eyebrow ed-eyebrow--ink">新增專案 / New site</p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-12 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <h1 className="ed-display" style={{ fontSize: "clamp(2.25rem, 5vw, 4.5rem)" }}>
              登錄一個
              <br />
              新現場
            </h1>
            <p className="ed-lede mt-6">
              填地址就好。系統會轉成地圖座標，並自動建立銷售、交付、調試、售後四個階段。
            </p>
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col gap-6 lg:col-span-6 lg:col-start-7">
            {error && (
              <div className="border border-[var(--alarm)] px-4 py-3">
                <p className="ed-mono text-[var(--alarm-ink)]">{error}</p>
              </div>
            )}

            <label className="flex flex-col gap-2">
              <span className="ed-eyebrow">專案名稱</span>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                className="ed-input"
                placeholder="東京本社ビル 空調設備更新"
              />
            </label>

            <label className="flex flex-col gap-2">
              <span className="ed-eyebrow">客戶名稱（選填）</span>
              <input
                value={clientName}
                onChange={(e) => setClientName(e.target.value)}
                className="ed-input"
              />
            </label>

            <label className="flex flex-col gap-2">
              <span className="ed-eyebrow">日本地址</span>
              <input
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                required
                className="ed-input"
                placeholder="東京都千代田区丸の内1-1-1"
              />
            </label>

            <div className="mt-2 flex flex-wrap gap-3">
              <button type="submit" disabled={submitting} className="ed-btn">
                <span>{submitting ? "建立中" : "建立專案"}</span>
              </button>
              <button
                type="button"
                onClick={() => router.back()}
                className="ed-btn ed-btn--ghost"
              >
                <span>取消</span>
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-lg px-6 py-8">
      <h1 className="mb-6 text-2xl font-semibold">新增專案</h1>

      {error && (
        <div className="mb-4 rounded-lg border border-red-300 bg-red-50 px-4 py-2 text-sm text-red-800">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <label className="flex flex-col gap-1 text-sm">
          專案名稱
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            className="rounded border border-slate-300 px-3 py-2 text-sm"
            placeholder="例：東京本社ビル 空調設備更新"
          />
        </label>

        <label className="flex flex-col gap-1 text-sm">
          客戶名稱（選填）
          <input
            value={clientName}
            onChange={(e) => setClientName(e.target.value)}
            className="rounded border border-slate-300 px-3 py-2 text-sm"
          />
        </label>

        <label className="flex flex-col gap-1 text-sm">
          日本地址
          <input
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            required
            className="rounded border border-slate-300 px-3 py-2 text-sm"
            placeholder="例：東京都千代田区丸の内1-1-1"
          />
          <span className="text-xs text-slate-400">
            系統會自動將地址轉換為地圖座標；建立後會自動產生「銷售/交付/調試/售後」四個階段。
          </span>
        </label>

        <div className="mt-2 flex gap-2">
          <button
            type="submit"
            disabled={submitting}
            className="rounded bg-slate-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
          >
            {submitting ? "建立中…" : "建立專案"}
          </button>
          <button
            type="button"
            onClick={() => router.back()}
            className="rounded border border-slate-300 px-4 py-2 text-sm text-slate-600 hover:bg-slate-50"
          >
            取消
          </button>
        </div>
      </form>
    </div>
  );
}
