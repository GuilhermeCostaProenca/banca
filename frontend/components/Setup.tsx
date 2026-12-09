"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ApiError, api } from "@/lib/api";
import { useI18n } from "@/lib/i18n";
import {
  type InterviewLanguage,
  type Level,
  type Role,
  SELECTABLE_TOPICS,
  type TopicId,
} from "@/lib/types";
import { Card, Eyebrow, ErrorBox, GhostButton, PrimaryButton, Spinner } from "./ui";

const ROLES: Role[] = ["ai_engineer", "backend", "fullstack", "software_engineer"];
const LEVELS: Level[] = ["junior", "mid", "senior"];
const LANGS: InterviewLanguage[] = ["pt-BR", "en"];
const MIN_CV = 40;

function Segmented<T extends string>({
  legend,
  value,
  options,
  onChange,
  render,
}: {
  legend: string;
  value: T;
  options: T[];
  onChange: (v: T) => void;
  render: (v: T) => string;
}) {
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-medium text-text">{legend}</legend>
      <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={legend}>
        {options.map((o) => (
          <label
            key={o}
            className={`cursor-pointer rounded-xl border px-4 py-2.5 text-sm transition has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-amber ${
              value === o
                ? "border-amber bg-amber/10 text-amber"
                : "border-line text-muted hover:border-amber/50 hover:text-text"
            }`}
          >
            <input
              type="radio"
              name={legend}
              value={o}
              checked={value === o}
              onChange={() => onChange(o)}
              className="sr-only"
            />
            {render(o)}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function Setup() {
  const { t, lang } = useI18n();
  const router = useRouter();
  const [role, setRole] = useState<Role>("ai_engineer");
  const [level, setLevel] = useState<Level>("mid");
  const [topics, setTopics] = useState<TopicId[]>(["python", "llm"]);
  const [language, setLanguage] = useState<InterviewLanguage>(lang);
  const [langTouched, setLangTouched] = useState(false);
  const [count, setCount] = useState(6);
  const [cvOn, setCvOn] = useState(false);
  const [cv, setCv] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const cvText = cvOn ? cv.trim() : "";
  const cvValid = !cvOn || cvText.length >= MIN_CV;
  const hasInput = topics.length > 0 || cvText.length >= MIN_CV;
  const canStart = hasInput && cvValid && !busy;
  const interviewLang = langTouched ? language : lang;

  const toggleTopic = (id: TopicId) =>
    setTopics((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]));

  async function loadSample() {
    const res = await fetch("/cv-sample.md");
    setCv(await res.text());
  }

  async function start() {
    setBusy(true);
    setError(null);
    try {
      const session = await api.createSession({
        role,
        level,
        topics,
        language: interviewLang,
        num_questions: count,
        cv_text: cvText || null,
      });
      router.push(`/interview/${session.id}`);
    } catch (e) {
      const err = e as ApiError;
      setError(err.message === "NETWORK" ? t("iv.error.network") : t("iv.error.generic", { e: err.message }));
      setBusy(false);
    }
  }

  return (
    <div className="rise">
      <div className="max-w-2xl pb-10 pt-6">
        <Eyebrow>{t("home.eyebrow")}</Eyebrow>
        <h1 className="mt-3 font-display text-5xl leading-[1.05] tracking-tight sm:text-6xl">
          {t("home.title")}
        </h1>
        <p className="mt-5 text-lg leading-relaxed text-muted">{t("home.subtitle")}</p>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (canStart) void start();
        }}
        className="space-y-6"
      >
        <Card className="space-y-7">
          <Segmented legend={t("setup.role")} value={role} options={ROLES} onChange={setRole} render={(v) => t(`role.${v}`)} />
          <Segmented legend={t("setup.level")} value={level} options={LEVELS} onChange={setLevel} render={(v) => t(`level.${v}`)} />

          <fieldset>
            <legend className="mb-1 text-sm font-medium">{t("setup.topics")}</legend>
            <p className="mb-2 text-xs text-muted">{t("setup.topics.hint")}</p>
            <div className="flex flex-wrap gap-2">
              {SELECTABLE_TOPICS.map((id) => {
                const on = topics.includes(id);
                return (
                  <label
                    key={id}
                    className={`cursor-pointer rounded-full border px-4 py-2 text-sm transition has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-amber ${
                      on
                        ? "border-amber bg-amber/10 text-amber"
                        : "border-line text-muted hover:border-amber/50 hover:text-text"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={on}
                      onChange={() => toggleTopic(id)}
                      className="sr-only"
                    />
                    {on ? "✓ " : ""}
                    {t(`topic.${id}`)}
                  </label>
                );
              })}
            </div>
          </fieldset>

          <div className="grid gap-7 sm:grid-cols-2">
            <Segmented
              legend={t("setup.language")}
              value={interviewLang}
              options={LANGS}
              onChange={(v) => {
                setLanguage(v);
                setLangTouched(true);
              }}
              render={(v) => t(`ilang.${v}`)}
            />
            <div>
              <label htmlFor="count" className="mb-2 flex justify-between text-sm font-medium">
                <span>{t("setup.questions")}</span>
                <span className="font-mono text-amber">{count}</span>
              </label>
              <input
                id="count"
                type="range"
                min={3}
                max={15}
                value={count}
                onChange={(e) => setCount(Number(e.target.value))}
                className="w-full accent-amber"
              />
            </div>
          </div>
        </Card>

        <Card className={cvOn ? "border-amber/50" : ""}>
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-display text-2xl">{t("setup.cv.title")}</h2>
              </div>
              <p className="mt-1 max-w-xl text-sm text-muted">{t("setup.cv.desc")}</p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={cvOn}
              aria-label={t("setup.cv.title")}
              onClick={() => setCvOn((v) => !v)}
              className={`relative mt-1 h-7 w-12 shrink-0 rounded-full transition ${cvOn ? "bg-amber" : "bg-line"}`}
            >
              <span
                className={`absolute top-1 h-5 w-5 rounded-full bg-ink transition-all ${cvOn ? "left-6" : "left-1"}`}
              />
            </button>
          </div>
          {cvOn && (
            <div className="mt-5 space-y-3">
              <label htmlFor="cv" className="text-sm font-medium">
                {t("setup.cv.label")}
              </label>
              <textarea
                id="cv"
                value={cv}
                onChange={(e) => setCv(e.target.value)}
                rows={9}
                placeholder={t("setup.cv.placeholder")}
                className="w-full resize-y rounded-xl border border-line bg-ink/60 p-3 font-mono text-sm leading-relaxed placeholder:text-muted/60"
              />
              <div className="flex flex-wrap items-center gap-3">
                <GhostButton type="button" onClick={() => void loadSample()}>
                  {t("setup.cv.sample")}
                </GhostButton>
                {cv && (
                  <GhostButton type="button" onClick={() => setCv("")}>
                    {t("setup.cv.clear")}
                  </GhostButton>
                )}
                {!cvValid && (
                  <span className="text-xs text-rose">{t("setup.cv.short", { n: MIN_CV })}</span>
                )}
              </div>
              <p className="text-xs text-muted">{t("setup.cv.privacy")}</p>
            </div>
          )}
        </Card>

        {error && <ErrorBox message={error} />}

        <div className="flex flex-wrap items-center gap-4">
          <PrimaryButton type="submit" disabled={!canStart} className="min-w-52">
            {busy ? <Spinner label={t("setup.starting")} className="text-ink" /> : t("setup.start")}
          </PrimaryButton>
          {!hasInput && <span className="text-sm text-muted">{t("setup.invalid")}</span>}
        </div>
      </form>
    </div>
  );
}
