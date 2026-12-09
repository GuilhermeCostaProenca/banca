"use client";

import type { ReactNode } from "react";
import { useI18n } from "@/lib/i18n";
import type { Criterion } from "@/lib/types";

export function scoreTone(percent: number): string {
  if (percent >= 70) return "text-teal";
  if (percent >= 45) return "text-amber";
  return "text-rose";
}
export function scoreBg(percent: number): string {
  if (percent >= 70) return "bg-teal";
  if (percent >= 45) return "bg-amber";
  return "bg-rose";
}

export function Card({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={`rounded-2xl border border-line bg-panel p-6 ${className}`}>
      {children}
    </section>
  );
}

export function Eyebrow({ children }: { children: ReactNode }) {
  return (
    <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-amber">{children}</p>
  );
}

export function Spinner({ label, className = "text-muted" }: { label: string; className?: string }) {
  return (
    <span role="status" className={`inline-flex items-center gap-2 text-sm ${className}`}>
      <span
        aria-hidden="true"
        className="h-4 w-4 animate-spin rounded-full border-2 border-line border-t-amber"
      />
      {label}
    </span>
  );
}

export function ErrorBox({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  const { t } = useI18n();
  return (
    <div
      role="alert"
      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose/40 bg-rose/10 px-4 py-3 text-sm text-rose"
    >
      <span>{message}</span>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="rounded-lg border border-rose/50 px-3 py-1.5 text-xs font-medium hover:bg-rose/20"
        >
          {t("iv.retry")}
        </button>
      )}
    </div>
  );
}

export function PrimaryButton({
  children,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      {...props}
      className={`inline-flex items-center justify-center gap-2 rounded-xl bg-amber px-5 py-3 text-sm font-semibold text-ink transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40 ${props.className ?? ""}`}
    >
      {children}
    </button>
  );
}

export function GhostButton({
  children,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      {...props}
      className={`inline-flex items-center justify-center gap-2 rounded-xl border border-line px-4 py-2.5 text-sm text-text transition hover:border-amber/60 disabled:cursor-not-allowed disabled:opacity-40 ${props.className ?? ""}`}
    >
      {children}
    </button>
  );
}

export function ScoreRing({ percent, size = 112 }: { percent: number; size?: number }) {
  const r = size / 2 - 8;
  const c = 2 * Math.PI * r;
  const color = percent >= 70 ? "var(--teal)" : percent >= 45 ? "var(--amber)" : "var(--rose)";
  return (
    <div
      className="relative shrink-0"
      style={{ width: size, height: size }}
      role="img"
      aria-label={`${Math.round(percent)}%`}
    >
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--line)" strokeWidth="7" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth="7"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - Math.min(percent, 100) / 100)}
        />
      </svg>
      <span
        className="absolute inset-0 grid place-items-center font-display text-3xl"
        style={{ color }}
      >
        {Math.round(percent)}
        <span className="-ml-4 mt-1 self-start text-xs text-muted">%</span>
      </span>
    </div>
  );
}

export function Bar({
  label,
  percent,
  valueText,
}: {
  label: string;
  percent: number;
  valueText: string;
}) {
  return (
    <div>
      <div className="mb-1 flex items-baseline justify-between text-sm">
        <span>{label}</span>
        <span className={`font-mono text-xs ${scoreTone(percent)}`}>{valueText}</span>
      </div>
      <div
        className="h-2 overflow-hidden rounded-full bg-line"
        role="progressbar"
        aria-label={label}
        aria-valuenow={Math.round(percent)}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div
          className={`h-full rounded-full ${scoreBg(percent)} transition-all duration-700`}
          style={{ width: `${Math.max(percent, 2)}%` }}
        />
      </div>
    </div>
  );
}

export function CriterionBars({ scores }: { scores: Record<Criterion, number> }) {
  const { t } = useI18n();
  return (
    <div className="space-y-3">
      {(Object.keys(scores) as Criterion[]).map((c) => (
        <Bar
          key={c}
          label={t(`criterion.${c}`)}
          percent={(scores[c] / 4) * 100}
          valueText={`${scores[c]}/4`}
        />
      ))}
    </div>
  );
}

export function Chip({ children, tone = "muted" }: { children: ReactNode; tone?: "muted" | "amber" | "rose" | "teal" }) {
  const tones = {
    muted: "border-line text-muted",
    amber: "border-amber/40 text-amber",
    rose: "border-rose/40 text-rose",
    teal: "border-teal/40 text-teal",
  };
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 font-mono text-[11px] ${tones[tone]}`}>
      {children}
    </span>
  );
}
