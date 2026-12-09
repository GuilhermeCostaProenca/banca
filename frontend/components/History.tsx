"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { ApiError, api } from "@/lib/api";
import { useI18n } from "@/lib/i18n";
import type { History as HistoryData } from "@/lib/types";
import { LineChart, type Series } from "./LineChart";
import { Card, Chip, ErrorBox, Eyebrow, PrimaryButton, Spinner, scoreTone } from "./ui";

const COLORS: Record<string, string> = {
  python: "#f5b544",
  apis: "#5fd7c4",
  sql: "#8ab4ff",
  system_design: "#f2788c",
  llm: "#c39bff",
  behavioral: "#9be37f",
  cv: "#ffffff",
};

export function HistoryView() {
  const { t, lang } = useI18n();
  const [data, setData] = useState<HistoryData | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      setData(await api.history());
    } catch (e) {
      const err = e as ApiError;
      setError(
        err.message === "NETWORK" ? t("iv.error.network") : t("iv.error.generic", { e: err.message }),
      );
    }
  }, [t]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initial data fetch
    void load();
  }, [load]);

  const chart = useMemo(() => {
    if (!data) return null;
    const completed = data.sessions
      .filter((s) => s.status === "completed")
      .sort((a, b) => a.created_at.localeCompare(b.created_at));
    const xIndex = new Map(completed.map((s, i) => [s.id, i]));
    const series: Series[] = Object.entries(data.topic_series).map(([topic, pts]) => {
      const values: (number | null)[] = completed.map(() => null);
      for (const p of pts) {
        const i = xIndex.get(p.session_id);
        if (i !== undefined) values[i] = p.percent;
      }
      return { key: topic, label: t(`topic.${topic}`), color: COLORS[topic] ?? "#ccc", values };
    });
    return { series, labels: completed.map((_, i) => `#${i + 1}`) };
  }, [data, t]);

  if (error) return <ErrorBox message={error} onRetry={() => void load()} />;
  if (!data || !chart) {
    return (
      <div className="py-20 text-center">
        <Spinner label={t("hist.loading")} />
      </div>
    );
  }

  const fmt = new Intl.DateTimeFormat(lang, { dateStyle: "medium", timeStyle: "short" });

  if (data.sessions.length === 0) {
    return (
      <Card className="mx-auto mt-10 max-w-xl space-y-4 py-12 text-center">
        <h1 className="font-display text-3xl">{t("hist.empty.title")}</h1>
        <p className="text-muted">{t("hist.empty.body")}</p>
        <Link href="/" className="inline-block">
          <PrimaryButton type="button" tabIndex={-1}>
            {t("nav.new")}
          </PrimaryButton>
        </Link>
      </Card>
    );
  }

  const completedCount = data.sessions.filter((s) => s.status === "completed").length;

  return (
    <div className="rise space-y-6">
      <div>
        <Eyebrow>{t("nav.history")}</Eyebrow>
        <h1 className="mt-2 font-display text-4xl">{t("hist.title")}</h1>
        <p className="mt-2 text-muted">{t("hist.subtitle")}</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Card className="p-5">
          <p className="text-sm text-muted">{t("hist.sessions")}</p>
          <p className="mt-1 font-display text-4xl">{data.sessions.length}</p>
        </Card>
        <Card className="p-5">
          <p className="text-sm text-muted">{t("hist.avg")}</p>
          <p className={`mt-1 font-display text-4xl ${scoreTone(data.average_percent ?? 0)}`}>
            {data.average_percent === null ? "-" : `${Math.round(data.average_percent)}%`}
          </p>
        </Card>
      </div>

      <Card>
        <h2 className="mb-4 font-display text-2xl">{t("hist.chart")}</h2>
        {completedCount === 0 ? (
          <p className="text-muted">{t("hist.chart.empty")}</p>
        ) : (
          <LineChart series={chart.series} xLabels={chart.labels} />
        )}
      </Card>

      <Card>
        <h2 className="mb-4 font-display text-2xl">{t("hist.list")}</h2>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] text-left text-sm">
            <thead className="text-xs uppercase tracking-wider text-muted">
              <tr>
                <th className="pb-3 font-medium">{t("hist.col.date")}</th>
                <th className="pb-3 font-medium">{t("hist.col.role")}</th>
                <th className="pb-3 font-medium">{t("hist.col.topics")}</th>
                <th className="pb-3 font-medium">{t("hist.col.score")}</th>
                <th className="pb-3" />
              </tr>
            </thead>
            <tbody>
              {data.sessions.map((s) => (
                <tr key={s.id} className="border-t border-line">
                  <td className="py-3 pr-3 text-muted">{fmt.format(new Date(s.created_at))}</td>
                  <td className="py-3 pr-3">
                    {t(`role.${s.role}`)} · {t(`level.${s.level}`)}
                  </td>
                  <td className="py-3 pr-3">
                    <div className="flex flex-wrap gap-1.5">
                      {s.topics.map((tp) => (
                        <Chip key={tp}>{t(`topic.${tp}`)}</Chip>
                      ))}
                    </div>
                  </td>
                  <td className="py-3 pr-3">
                    {s.overall_percent === null ? (
                      <Chip tone="amber">{t("hist.inprogress")}</Chip>
                    ) : (
                      <span className={`font-mono ${scoreTone(s.overall_percent)}`}>
                        {Math.round(s.overall_percent)}%
                      </span>
                    )}
                  </td>
                  <td className="py-3 text-right">
                    <Link
                      href={s.status === "completed" ? `/report/${s.id}` : `/interview/${s.id}`}
                      className="text-amber underline-offset-4 hover:underline"
                    >
                      {s.status === "completed" ? t("hist.open") : t("hist.resume")}
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
