"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { ApiError, api } from "@/lib/api";
import { useI18n } from "@/lib/i18n";
import type { Session } from "@/lib/types";
import { Bar, Card, Chip, CriterionBars, ErrorBox, Eyebrow, ScoreRing, Spinner } from "./ui";

export function ReportView({ id }: { id: string }) {
  const { t } = useI18n();
  const [session, setSession] = useState<Session | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      setSession(await api.getSession(id));
    } catch (e) {
      const err = e as ApiError;
      setError(
        err.message === "NETWORK"
          ? t("iv.error.network")
          : err.status === 404
            ? t("iv.error.notfound")
            : t("iv.error.generic", { e: err.message }),
      );
    }
  }, [id, t]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initial data fetch
    void load();
  }, [load]);

  if (error) return <ErrorBox message={error} onRetry={() => void load()} />;
  if (!session) {
    return (
      <div className="py-20 text-center">
        <Spinner label={t("iv.loading")} />
      </div>
    );
  }
  const report = session.report;
  if (!report) {
    return (
      <Card className="space-y-4">
        <p>{t("rep.inprogress")}</p>
        <Link href={`/interview/${id}`} className="text-amber underline underline-offset-4">
          {t("rep.continue")}
        </Link>
      </Card>
    );
  }

  const criteriaScores = Object.fromEntries(
    report.by_criterion.map((c) => [c.criterion, c.average]),
  ) as Record<"correctness" | "depth" | "clarity" | "communication", number>;

  return (
    <div className="rise space-y-6">
      <Card className="flex flex-wrap items-center gap-8">
        <ScoreRing percent={report.overall_percent} size={148} />
        <div className="min-w-0 flex-1">
          <Eyebrow>{t("rep.title")}</Eyebrow>
          <h1 className="mt-2 font-display text-4xl">{t(`verdict.${report.verdict}`)}</h1>
          <p className="mt-2 text-muted">
            {t(`role.${session.role}`)} · {t(`level.${session.level}`)} ·{" "}
            {t("rep.answered", { n: report.answered })}
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            {session.topics.map((tp) => (
              <Chip key={tp}>{t(`topic.${tp}`)}</Chip>
            ))}
          </div>
        </div>
      </Card>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <h2 className="mb-4 font-display text-2xl">{t("rep.criteria")}</h2>
          <CriterionBars scores={criteriaScores} />
        </Card>
        <Card>
          <h2 className="mb-4 font-display text-2xl">{t("rep.topics")}</h2>
          <div className="space-y-3">
            {report.by_topic.map((tp) => (
              <Bar
                key={tp.topic}
                label={t(`topic.${tp.topic}`)}
                percent={tp.percent}
                valueText={`${Math.round(tp.percent)}%`}
              />
            ))}
          </div>
        </Card>
      </div>

      <Card>
        <h2 className="mb-4 font-display text-2xl">{t("rep.weak")}</h2>
        {report.weak_topics.length === 0 ? (
          <p className="text-muted">{t("rep.weak.none")}</p>
        ) : (
          <ol className="space-y-4">
            {report.weak_topics.map((w, i) => (
              <li key={w.topic} className="rounded-xl border border-line bg-panel2 p-4">
                <div className="flex items-center justify-between gap-3">
                  <h3 className="font-medium">
                    <span className="mr-2 font-mono text-amber">{i + 1}.</span>
                    {t(`topic.${w.topic}`)}
                  </h3>
                  <Chip tone={w.percent >= 45 ? "amber" : "rose"}>{Math.round(w.percent)}%</Chip>
                </div>
                {w.missing.length > 0 && (
                  <div className="mt-3">
                    <p className="text-xs uppercase tracking-wider text-muted">{t("rep.missing")}</p>
                    <ul className="mt-1 list-inside list-disc text-sm text-muted marker:text-rose">
                      {w.missing.map((m) => (
                        <li key={m}>{m}</li>
                      ))}
                    </ul>
                  </div>
                )}
                {w.study && (
                  <div className="mt-3">
                    <p className="text-xs uppercase tracking-wider text-muted">{t("rep.study")}</p>
                    <p className="mt-1 text-sm leading-relaxed">{w.study}</p>
                  </div>
                )}
              </li>
            ))}
          </ol>
        )}
      </Card>

      <Card>
        <h2 className="mb-4 font-display text-2xl">{t("rep.transcript")}</h2>
        <ol className="space-y-3">
          {session.turns
            .filter((x) => x.grade)
            .map((x) => (
              <li key={x.index}>
                <details className="rounded-xl border border-line bg-panel2 p-4">
                  <summary className="flex cursor-pointer flex-wrap items-center justify-between gap-2 text-sm">
                    <span>
                      <span className="mr-2 font-mono text-muted">{x.index + 1}.</span>
                      {x.question}
                    </span>
                    <Chip tone={(x.percent ?? 0) >= 70 ? "teal" : (x.percent ?? 0) >= 45 ? "amber" : "rose"}>
                      {Math.round(x.percent ?? 0)}%
                    </Chip>
                  </summary>
                  <div className="mt-4 space-y-3 text-sm">
                    <p>
                      <span className="font-medium text-amber">
                        {t("rep.panel")}:
                      </span>{" "}
                      <span className="text-muted">{x.question}</span>
                    </p>
                    <p>
                      <span className="font-medium text-amber">{t("rep.you")}</span>
                      {x.answer_mode === "voice" && (
                        <span className="ml-1 text-xs text-muted">({t("rep.voice")})</span>
                      )}
                      <span className="font-medium text-amber">:</span>{" "}
                      <span className="whitespace-pre-wrap text-muted">{x.answer}</span>
                    </p>
                    <p className="text-muted">{x.grade?.justification}</p>
                    <p>
                      <span className="font-medium">{t("iv.fb.model")}:</span>{" "}
                      <span className="text-muted">{x.grade?.model_answer}</span>
                    </p>
                  </div>
                </details>
              </li>
            ))}
        </ol>
      </Card>

      <div className="flex flex-wrap gap-3">
        <Link
          href="/"
          className="rounded-xl bg-amber px-5 py-3 text-sm font-semibold text-ink hover:brightness-110"
        >
          {t("rep.again")}
        </Link>
        <Link
          href="/history"
          className="rounded-xl border border-line px-5 py-3 text-sm hover:border-amber/60"
        >
          {t("rep.history")}
        </Link>
      </div>
    </div>
  );
}
