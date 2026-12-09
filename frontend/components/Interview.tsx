"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { ApiError, api } from "@/lib/api";
import { useI18n } from "@/lib/i18n";
import { speak, stopSpeaking, useDictation, useSpeechSupport } from "@/lib/speech";
import type { Session, Turn } from "@/lib/types";
import { PanelDots } from "./Logo";
import {
  Card,
  Chip,
  CriterionBars,
  ErrorBox,
  GhostButton,
  PrimaryButton,
  ScoreRing,
  Spinner,
  scoreTone,
} from "./ui";

const TTS_KEY = "banca.tts";

function useTtsPreference(): [boolean, (v: boolean) => void] {
  const [on, setOn] = useState(false);
  useEffect(() => {
    try {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- hydrate persisted preference
      setOn(window.localStorage.getItem(TTS_KEY) === "1");
    } catch {
      /* ignore */
    }
  }, []);
  const set = (v: boolean) => {
    setOn(v);
    try {
      window.localStorage.setItem(TTS_KEY, v ? "1" : "0");
    } catch {
      /* ignore */
    }
  };
  return [on, set];
}

function Feedback({ turn }: { turn: Turn }) {
  const { t } = useI18n();
  const g = turn.grade;
  if (!g || turn.percent === null) return null;
  return (
    <Card className="rise space-y-6 border-amber/30">
      <div className="flex flex-wrap items-center gap-6">
        <ScoreRing percent={turn.percent} />
        <div className="min-w-0 flex-1">
          <h2 className="font-display text-2xl">{t("iv.fb.title")}</h2>
          <p className="mt-2 leading-relaxed text-muted">{g.justification}</p>
        </div>
      </div>
      <CriterionBars scores={g.scores} />
      <div>
        <h3 className="mb-2 text-sm font-medium">{t("iv.fb.missing")}</h3>
        {g.missing.length === 0 ? (
          <p className="text-sm text-muted">{t("iv.fb.none")}</p>
        ) : (
          <ul className="list-inside list-disc space-y-1 text-sm text-muted marker:text-rose">
            {g.missing.map((m) => (
              <li key={m}>{m}</li>
            ))}
          </ul>
        )}
      </div>
      <details className="group rounded-xl border border-line bg-panel2 p-4">
        <summary className="cursor-pointer text-sm font-medium">{t("iv.fb.model")}</summary>
        <p className="mt-3 text-sm leading-relaxed text-muted">{g.model_answer}</p>
      </details>
    </Card>
  );
}

export function Interview({ id }: { id: string }) {
  const { t } = useI18n();
  const router = useRouter();
  const [session, setSession] = useState<Session | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [text, setText] = useState("");
  const [usedVoice, setUsedVoice] = useState(false);
  const [sending, setSending] = useState(false);
  const [feedback, setFeedback] = useState<Turn | null>(null);
  const [tts, setTts] = useTtsPreference();
  const support = useSpeechSupport();
  const lastSpoken = useRef<number | null>(null);
  const answerRef = useRef<HTMLTextAreaElement>(null);

  const errorText = useCallback(
    (e: unknown) => {
      const err = e as ApiError;
      if (err.message === "NETWORK") return t("iv.error.network");
      if (err.status === 404) return t("iv.error.notfound");
      return t("iv.error.generic", { e: err.message });
    },
    [t],
  );

  const load = useCallback(async () => {
    setLoadError(null);
    try {
      const s = await api.getSession(id);
      setSession(s);
      if (s.status === "completed") router.replace(`/report/${id}`);
    } catch (e) {
      setLoadError(errorText(e));
    }
  }, [id, router, errorText]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initial data fetch
    void load();
  }, [load]);

  const voiceLang = session?.language ?? "pt-BR";
  const onDictation = useCallback((v: string) => {
    setText(v);
    setUsedVoice(true);
  }, []);
  const dictation = useDictation(voiceLang, onDictation);

  const current = session?.current ?? null;
  const questionIndex = current?.index ?? null;
  const questionText = current?.question ?? null;

  // Read each new question aloud when the toggle is on.
  useEffect(() => {
    if (!tts || feedback || questionIndex === null || !questionText) return;
    if (lastSpoken.current === questionIndex) return;
    lastSpoken.current = questionIndex;
    speak(questionText, voiceLang);
  }, [tts, feedback, questionIndex, questionText, voiceLang]);

  useEffect(() => () => stopSpeaking(), []);

  async function submit() {
    if (!current || !text.trim() || sending) return;
    dictation.stop();
    stopSpeaking();
    setSending(true);
    setError(null);
    try {
      const res = await api.answer(id, text.trim(), usedVoice ? "voice" : "text");
      setFeedback(res.graded);
      setSession(res.session);
      setText("");
      setUsedVoice(false);
    } catch (e) {
      setError(errorText(e));
    } finally {
      setSending(false);
    }
  }

  async function finish() {
    if (!window.confirm(t("iv.confirm.finish"))) return;
    setError(null);
    try {
      await api.finish(id);
      router.push(`/report/${id}`);
    } catch (e) {
      setError(errorText(e));
    }
  }

  function next() {
    setFeedback(null);
    setTimeout(() => answerRef.current?.focus(), 50);
  }

  if (loadError) return <ErrorBox message={loadError} onRetry={() => void load()} />;
  if (!session) {
    return (
      <div className="py-20 text-center">
        <Spinner label={t("iv.loading")} />
      </div>
    );
  }

  const finished = session.status === "completed";
  const done = session.turns.filter((x) => x.grade);

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_280px]">
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="font-mono text-xs uppercase tracking-[0.16em] text-muted" aria-live="polite">
            {t("iv.progress", {
              n: feedback ? feedback.index + 1 : (current?.index ?? 0) + 1,
              total: session.num_questions,
            })}
          </p>
          <label className="flex cursor-pointer items-center gap-2 text-sm text-muted">
            <input
              type="checkbox"
              checked={tts}
              disabled={!support.synthesis}
              onChange={(e) => {
                setTts(e.target.checked);
                if (!e.target.checked) stopSpeaking();
              }}
              className="accent-amber"
            />
            {t("iv.read")}
          </label>
        </div>

        {feedback ? (
          <>
            <Card>
              <p className="text-sm text-muted">{feedback.question}</p>
              <p className="mt-3 border-l-2 border-line pl-3 text-sm italic">{feedback.answer}</p>
            </Card>
            <Feedback turn={feedback} />
            <div className="flex flex-wrap gap-3">
              {finished ? (
                <PrimaryButton onClick={() => router.push(`/report/${id}`)}>
                  {t("iv.report")}
                </PrimaryButton>
              ) : (
                <PrimaryButton onClick={next} autoFocus>
                  {t("iv.next")}
                </PrimaryButton>
              )}
            </div>
          </>
        ) : (
          current && (
            <>
              <Card className="rise">
                <div className="mb-4 flex flex-wrap items-center gap-3">
                  <PanelDots active={sending} />
                  <span className="text-sm text-muted">{t("iv.panel")}</span>
                  <Chip tone="amber">{t(`topic.${current.topic}`)}</Chip>
                  {current.kind === "probe" && <Chip tone="rose">{t("kind.probe")}</Chip>}
                  {current.kind === "deepen" && <Chip tone="teal">{t("kind.deepen")}</Chip>}
                </div>
                <h1 className="font-display text-2xl leading-snug sm:text-3xl" aria-live="polite">
                  {current.question}
                </h1>
                {support.synthesis && (
                  <button
                    type="button"
                    onClick={() => speak(current.question, voiceLang)}
                    className="mt-4 text-sm text-muted underline-offset-4 hover:text-amber hover:underline"
                  >
                    ▶ {t("iv.replay")}
                  </button>
                )}
              </Card>

              <Card className="space-y-4">
                <label htmlFor="answer" className="text-sm font-medium">
                  {t("iv.answer")}
                </label>
                <textarea
                  id="answer"
                  ref={answerRef}
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) void submit();
                  }}
                  rows={8}
                  disabled={sending}
                  placeholder={t("iv.answer.placeholder")}
                  className="w-full resize-y rounded-xl border border-line bg-ink/60 p-4 leading-relaxed placeholder:text-muted/60"
                />
                <div className="flex flex-wrap items-center gap-3">
                  {support.recognition ? (
                    <button
                      type="button"
                      disabled={sending}
                      aria-pressed={dictation.listening}
                      onPointerDown={(e) => {
                        e.currentTarget.setPointerCapture(e.pointerId);
                        stopSpeaking();
                        dictation.start(text);
                      }}
                      onPointerUp={() => dictation.stop()}
                      onPointerCancel={() => dictation.stop()}
                      onKeyDown={(e) => {
                        if ((e.key === " " || e.key === "Enter") && !e.repeat) {
                          e.preventDefault();
                          stopSpeaking();
                          dictation.start(text);
                        }
                      }}
                      onKeyUp={(e) => {
                        if (e.key === " " || e.key === "Enter") dictation.stop();
                      }}
                      onBlur={() => dictation.stop()}
                      className={`inline-flex select-none items-center gap-2 rounded-xl border px-4 py-2.5 text-sm transition ${
                        dictation.listening
                          ? "border-rose bg-rose/15 text-rose"
                          : "border-line hover:border-amber/60"
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className={`h-2.5 w-2.5 rounded-full ${dictation.listening ? "pulse-dot bg-rose" : "bg-muted"}`}
                      />
                      {dictation.listening ? t("iv.listening") : t("iv.hold")}
                    </button>
                  ) : (
                    <span className="text-xs text-muted">{t("iv.voice.unsupported")}</span>
                  )}
                  <PrimaryButton onClick={() => void submit()} disabled={!text.trim() || sending}>
                    {sending ? <Spinner label={t("iv.sending")} className="text-ink" /> : t("iv.send")}
                  </PrimaryButton>
                </div>
                {support.recognition && (
                  <p className="text-xs text-muted">{t("iv.voice.hint")}</p>
                )}
                {dictation.error && (
                  <p role="alert" className="text-xs text-rose">
                    {dictation.error === "not-allowed"
                      ? t("iv.voice.denied")
                      : t("iv.voice.error", { e: dictation.error })}
                  </p>
                )}
              </Card>
            </>
          )
        )}

        {error && <ErrorBox message={error} onRetry={current && !feedback ? () => void submit() : undefined} />}
      </div>

      <aside className="space-y-4" aria-label={t("iv.transcript")}>
        <Card className="p-5">
          <h2 className="mb-3 font-mono text-[11px] uppercase tracking-[0.16em] text-muted">
            {t("iv.transcript")}
          </h2>
          {done.length === 0 ? (
            <p className="text-sm text-muted">-</p>
          ) : (
            <ol className="space-y-3">
              {done.map((x) => (
                <li key={x.index} className="flex items-start justify-between gap-3 text-sm">
                  <span className="text-muted">
                    {x.index + 1}. {t(`topic.${x.topic}`)}
                  </span>
                  <span className={`font-mono ${scoreTone(x.percent ?? 0)}`}>
                    {Math.round(x.percent ?? 0)}%
                  </span>
                </li>
              ))}
            </ol>
          )}
        </Card>
        {session.answered > 0 && !finished && (
          <GhostButton onClick={() => void finish()} className="w-full">
            {t("iv.finish")}
          </GhostButton>
        )}
        <Link href="/history" className="block text-center text-xs text-muted hover:text-amber">
          {t("nav.history")}
        </Link>
      </aside>
    </div>
  );
}
