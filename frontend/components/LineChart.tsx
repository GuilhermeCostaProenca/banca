"use client";

import { useI18n } from "@/lib/i18n";

export interface Series {
  key: string;
  label: string;
  color: string;
  /** y values (0-100) indexed by x position; null = no data for that session */
  values: (number | null)[];
}

const W = 720;
const H = 280;
const PAD = { l: 40, r: 16, t: 14, b: 34 };

export function LineChart({ series, xLabels }: { series: Series[]; xLabels: string[] }) {
  const { t } = useI18n();
  const n = xLabels.length;
  const x = (i: number) =>
    n <= 1 ? (PAD.l + W - PAD.r) / 2 : PAD.l + (i * (W - PAD.l - PAD.r)) / (n - 1);
  const y = (v: number) => PAD.t + ((100 - v) * (H - PAD.t - PAD.b)) / 100;
  const description = series
    .map(
      (s) =>
        `${s.label}: ${s.values.map((v) => (v === null ? "-" : `${Math.round(v)}%`)).join(", ")}`,
    )
    .join(". ");

  return (
    <figure>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="h-auto w-full"
        role="img"
        aria-label={`${t("hist.chart")}. ${description}`}
      >
        {[0, 25, 50, 75, 100].map((g) => (
          <g key={g}>
            <line x1={PAD.l} x2={W - PAD.r} y1={y(g)} y2={y(g)} stroke="var(--line)" strokeDasharray={g === 0 ? undefined : "3 5"} />
            <text x={PAD.l - 8} y={y(g) + 4} textAnchor="end" fontSize="11" fill="var(--muted)" fontFamily="var(--font-mono)">
              {g}
            </text>
          </g>
        ))}
        {xLabels.map((l, i) => (
          <text key={`${l}-${i}`} x={x(i)} y={H - 10} textAnchor="middle" fontSize="11" fill="var(--muted)" fontFamily="var(--font-mono)">
            {l}
          </text>
        ))}
        {series.map((s) => {
          const pts = s.values
            .map((v, i) => (v === null ? null : ([x(i), y(v)] as const)))
            .filter((p): p is readonly [number, number] => p !== null);
          return (
            <g key={s.key}>
              {pts.length > 1 && (
                <polyline
                  points={pts.map((p) => p.join(",")).join(" ")}
                  fill="none"
                  stroke={s.color}
                  strokeWidth="2.5"
                  strokeLinejoin="round"
                  strokeLinecap="round"
                />
              )}
              {pts.map((p, i) => (
                <circle key={i} cx={p[0]} cy={p[1]} r="4.5" fill="var(--ink)" stroke={s.color} strokeWidth="2.5" />
              ))}
            </g>
          );
        })}
      </svg>
      <figcaption className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm">
        {series.map((s) => (
          <span key={s.key} className="inline-flex items-center gap-2 text-muted">
            <span aria-hidden="true" className="h-2.5 w-2.5 rounded-full" style={{ background: s.color }} />
            {s.label}
          </span>
        ))}
      </figcaption>
    </figure>
  );
}
