"use client";

import { createContext, useCallback, useContext, useMemo, useSyncExternalStore } from "react";
import type { ReactNode } from "react";

export type Lang = "pt-BR" | "en";

const dict: Record<Lang, Record<string, string>> = {
  "pt-BR": {
    "nav.new": "Nova entrevista",
    "nav.history": "Histórico",
    "nav.skip": "Pular para o conteúdo",
    "lang.toggle": "Mudar idioma da interface",
    "provider.fake": "Modo demo offline",
    "provider.claude": "Claude conectado",
    "provider.fake.hint": "Perguntas e notas determinísticas, sem chamar um LLM. Defina LLM_PROVIDER=claude para usar o modelo real.",

    "home.eyebrow": "Treino de entrevista técnica com IA",
    "home.title": "Encare a banca antes da banca de verdade.",
    "home.subtitle":
      "Uma banca de IA faz perguntas que se adaptam às suas respostas, avalia por voz ou texto com uma rubrica fixa e mostra exatamente o que estudar.",
    "setup.role": "Vaga",
    "setup.level": "Nível",
    "setup.topics": "Tópicos",
    "setup.topics.hint": "Escolha ao menos um, ou use o modo currículo.",
    "setup.language": "Idioma da entrevista",
    "setup.questions": "Número de perguntas",
    "setup.cv.title": "Modo meu currículo",
    "setup.cv.desc":
      "Cole seu currículo ou LinkedIn. A banca aprofunda na sua experiência real: arquitetura, decisões e como você mediu cada ganho.",
    "setup.cv.label": "Texto do currículo",
    "setup.cv.placeholder": "Cole aqui o texto do seu currículo ou perfil do LinkedIn…",
    "setup.cv.sample": "Usar currículo de exemplo (fictício)",
    "setup.cv.clear": "Limpar",
    "setup.cv.privacy": "O texto é enviado ao provedor de LLM configurado apenas para gerar as perguntas.",
    "setup.cv.short": "Mínimo de {n} caracteres.",
    "setup.start": "Começar entrevista",
    "setup.starting": "Preparando a banca…",
    "setup.invalid": "Escolha ao menos um tópico ou cole seu currículo.",

    "role.ai_engineer": "Engenheiro(a) de IA",
    "role.backend": "Backend",
    "role.fullstack": "Full-stack",
    "role.software_engineer": "Engenheiro(a) de Software",
    "level.junior": "Júnior",
    "level.mid": "Pleno",
    "level.senior": "Sênior",
    "ilang.pt-BR": "Português (BR)",
    "ilang.en": "English",
    "topic.python": "Python",
    "topic.apis": "APIs / FastAPI",
    "topic.sql": "SQL e bancos",
    "topic.system_design": "System design",
    "topic.llm": "LLMs / RAG / agentes",
    "topic.behavioral": "Comportamental",
    "topic.cv": "Meu currículo",
    "kind.opening": "Nova pergunta",
    "kind.new_topic": "Novo tópico",
    "kind.probe": "Ponto fraco",
    "kind.deepen": "Aprofundando",
    "criterion.correctness": "Correção técnica",
    "criterion.depth": "Profundidade",
    "criterion.clarity": "Clareza e estrutura",
    "criterion.communication": "Comunicação",
    "verdict.strong": "Desempenho forte",
    "verdict.solid": "Desempenho sólido",
    "verdict.developing": "Em desenvolvimento",
    "verdict.needs_work": "Precisa de mais prática",

    "iv.progress": "Pergunta {n} de {total}",
    "iv.panel": "A banca pergunta",
    "iv.read": "Ler em voz alta",
    "iv.replay": "Repetir pergunta",
    "iv.answer": "Sua resposta",
    "iv.answer.placeholder": "Digite sua resposta ou segure o botão do microfone para falar…",
    "iv.hold": "Segure para falar",
    "iv.listening": "Ouvindo… solte para parar",
    "iv.voice.unsupported": "Reconhecimento de voz indisponível neste navegador. Use Chrome ou Edge, ou digite.",
    "iv.voice.denied": "Permissão do microfone negada.",
    "iv.voice.error": "Erro no reconhecimento de voz: {e}",
    "iv.voice.hint": "Você pode editar a transcrição antes de enviar.",
    "iv.send": "Enviar resposta",
    "iv.sending": "A banca está avaliando…",
    "iv.finish": "Encerrar e ver relatório",
    "iv.next": "Próxima pergunta",
    "iv.report": "Ver relatório final",
    "iv.fb.title": "Avaliação",
    "iv.fb.missing": "O que faltou",
    "iv.fb.model": "Resposta modelo",
    "iv.fb.none": "Nada relevante faltou.",
    "iv.transcript": "Até aqui",
    "iv.loading": "Carregando entrevista…",
    "iv.retry": "Tentar novamente",
    "iv.error.network": "Não consegui falar com o servidor. Verifique se o backend está rodando.",
    "iv.error.generic": "Algo deu errado: {e}",
    "iv.error.notfound": "Entrevista não encontrada.",
    "iv.confirm.finish": "Encerrar agora? A pergunta atual será descartada.",
    "iv.score": "Nota",

    "rep.title": "Relatório final",
    "rep.overall": "Nota geral",
    "rep.answered": "{n} respostas avaliadas",
    "rep.criteria": "Por critério",
    "rep.topics": "Por tópico",
    "rep.weak": "Os 3 tópicos para estudar primeiro",
    "rep.weak.none": "Sem pontos fracos relevantes. Continue treinando.",
    "rep.missing": "Pontos que faltaram",
    "rep.study": "O que estudar",
    "rep.transcript": "Transcrição",
    "rep.you": "Você",
    "rep.panel": "Banca",
    "rep.again": "Nova entrevista",
    "rep.history": "Ver histórico",
    "rep.inprogress": "Esta entrevista ainda está em andamento.",
    "rep.continue": "Continuar entrevista",
    "rep.voice": "voz",

    "hist.title": "Seu histórico",
    "hist.subtitle": "Como suas notas evoluem por tópico ao longo das entrevistas.",
    "hist.sessions": "Entrevistas",
    "hist.avg": "Média geral",
    "hist.empty.title": "Nenhuma entrevista ainda",
    "hist.empty.body": "Faça sua primeira entrevista para ver sua evolução aqui.",
    "hist.chart": "Evolução por tópico",
    "hist.chart.empty": "O gráfico aparece depois da primeira entrevista concluída.",
    "hist.list": "Entrevistas anteriores",
    "hist.col.date": "Data",
    "hist.col.role": "Vaga",
    "hist.col.topics": "Tópicos",
    "hist.col.score": "Nota",
    "hist.open": "Abrir",
    "hist.resume": "Continuar",
    "hist.inprogress": "em andamento",
    "hist.sessionN": "Entrevista {n}",
    "hist.loading": "Carregando histórico…",
  },
  en: {
    "nav.new": "New interview",
    "nav.history": "History",
    "nav.skip": "Skip to content",
    "lang.toggle": "Change interface language",
    "provider.fake": "Offline demo mode",
    "provider.claude": "Claude connected",
    "provider.fake.hint": "Deterministic questions and scores, no LLM calls. Set LLM_PROVIDER=claude to use the real model.",

    "home.eyebrow": "AI technical-interview training",
    "home.title": "Face the panel before the real panel.",
    "home.subtitle":
      "An AI panel asks questions that adapt to your answers, grades them by voice or text against a fixed rubric, and shows exactly what to study next.",
    "setup.role": "Role",
    "setup.level": "Level",
    "setup.topics": "Topics",
    "setup.topics.hint": "Pick at least one, or use CV mode.",
    "setup.language": "Interview language",
    "setup.questions": "Number of questions",
    "setup.cv.title": "My CV mode",
    "setup.cv.desc":
      "Paste your CV or LinkedIn. The panel digs into your real experience: architecture, decisions, and how you measured each gain.",
    "setup.cv.label": "CV text",
    "setup.cv.placeholder": "Paste your CV or LinkedIn profile text here…",
    "setup.cv.sample": "Use sample CV (fictional)",
    "setup.cv.clear": "Clear",
    "setup.cv.privacy": "The text is sent to the configured LLM provider only to generate questions.",
    "setup.cv.short": "At least {n} characters.",
    "setup.start": "Start interview",
    "setup.starting": "Preparing the panel…",
    "setup.invalid": "Pick at least one topic or paste your CV.",

    "role.ai_engineer": "AI Engineer",
    "role.backend": "Backend",
    "role.fullstack": "Full-stack",
    "role.software_engineer": "Software Engineer",
    "level.junior": "Junior",
    "level.mid": "Mid-level",
    "level.senior": "Senior",
    "ilang.pt-BR": "Português (BR)",
    "ilang.en": "English",
    "topic.python": "Python",
    "topic.apis": "APIs / FastAPI",
    "topic.sql": "SQL & databases",
    "topic.system_design": "System design",
    "topic.llm": "LLMs / RAG / agents",
    "topic.behavioral": "Behavioral",
    "topic.cv": "My CV",
    "kind.opening": "New question",
    "kind.new_topic": "New topic",
    "kind.probe": "Weak spot",
    "kind.deepen": "Going deeper",
    "criterion.correctness": "Technical correctness",
    "criterion.depth": "Depth",
    "criterion.clarity": "Clarity & structure",
    "criterion.communication": "Communication",
    "verdict.strong": "Strong performance",
    "verdict.solid": "Solid performance",
    "verdict.developing": "Developing",
    "verdict.needs_work": "Needs more practice",

    "iv.progress": "Question {n} of {total}",
    "iv.panel": "The panel asks",
    "iv.read": "Read aloud",
    "iv.replay": "Replay question",
    "iv.answer": "Your answer",
    "iv.answer.placeholder": "Type your answer, or hold the microphone button to speak…",
    "iv.hold": "Hold to talk",
    "iv.listening": "Listening… release to stop",
    "iv.voice.unsupported": "Speech recognition is not available in this browser. Use Chrome or Edge, or type.",
    "iv.voice.denied": "Microphone permission denied.",
    "iv.voice.error": "Speech recognition error: {e}",
    "iv.voice.hint": "You can edit the transcript before sending.",
    "iv.send": "Send answer",
    "iv.sending": "The panel is grading…",
    "iv.finish": "End and see report",
    "iv.next": "Next question",
    "iv.report": "See final report",
    "iv.fb.title": "Feedback",
    "iv.fb.missing": "What was missing",
    "iv.fb.model": "Model answer",
    "iv.fb.none": "Nothing relevant was missing.",
    "iv.transcript": "So far",
    "iv.loading": "Loading interview…",
    "iv.retry": "Try again",
    "iv.error.network": "Could not reach the server. Check that the backend is running.",
    "iv.error.generic": "Something went wrong: {e}",
    "iv.error.notfound": "Interview not found.",
    "iv.confirm.finish": "End now? The current question will be discarded.",
    "iv.score": "Score",

    "rep.title": "Final report",
    "rep.overall": "Overall score",
    "rep.answered": "{n} graded answers",
    "rep.criteria": "By criterion",
    "rep.topics": "By topic",
    "rep.weak": "Top 3 topics to study first",
    "rep.weak.none": "No relevant weak spots. Keep practising.",
    "rep.missing": "Missing points",
    "rep.study": "What to study",
    "rep.transcript": "Transcript",
    "rep.you": "You",
    "rep.panel": "Panel",
    "rep.again": "New interview",
    "rep.history": "See history",
    "rep.inprogress": "This interview is still in progress.",
    "rep.continue": "Continue interview",
    "rep.voice": "voice",

    "hist.title": "Your history",
    "hist.subtitle": "How your scores per topic evolve across interviews.",
    "hist.sessions": "Interviews",
    "hist.avg": "Overall average",
    "hist.empty.title": "No interviews yet",
    "hist.empty.body": "Take your first interview to see your progress here.",
    "hist.chart": "Progress by topic",
    "hist.chart.empty": "The chart appears after your first completed interview.",
    "hist.list": "Past interviews",
    "hist.col.date": "Date",
    "hist.col.role": "Role",
    "hist.col.topics": "Topics",
    "hist.col.score": "Score",
    "hist.open": "Open",
    "hist.resume": "Resume",
    "hist.inprogress": "in progress",
    "hist.sessionN": "Interview {n}",
    "hist.loading": "Loading history…",
  },
};

type Translate = (key: string, vars?: Record<string, string | number>) => string;
interface Ctx {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: Translate;
}

const STORAGE_KEY = "banca.lang";
const listeners = new Set<() => void>();

function readLang(): Lang {
  try {
    const v = window.localStorage.getItem(STORAGE_KEY);
    return v === "en" || v === "pt-BR" ? v : "pt-BR";
  } catch {
    return "pt-BR";
  }
}
function subscribe(cb: () => void) {
  listeners.add(cb);
  return () => listeners.delete(cb);
}
function writeLang(l: Lang) {
  try {
    window.localStorage.setItem(STORAGE_KEY, l);
  } catch {
    /* storage unavailable: keep the in-memory default */
  }
  listeners.forEach((cb) => cb());
}

const I18nContext = createContext<Ctx | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const lang = useSyncExternalStore(subscribe, readLang, () => "pt-BR" as Lang);
  const t = useCallback<Translate>(
    (key, vars) => {
      let s = dict[lang][key] ?? dict["pt-BR"][key] ?? key;
      if (vars) for (const [k, v] of Object.entries(vars)) s = s.replace(`{${k}}`, String(v));
      return s;
    },
    [lang],
  );
  const value = useMemo(() => ({ lang, setLang: writeLang, t }), [lang, t]);
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): Ctx {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error("useI18n must be used inside I18nProvider");
  return ctx;
}
