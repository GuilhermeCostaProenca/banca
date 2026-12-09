export type Role = "ai_engineer" | "backend" | "fullstack" | "software_engineer";
export type Level = "junior" | "mid" | "senior";
export type InterviewLanguage = "pt-BR" | "en";
export type TopicId =
  | "python"
  | "apis"
  | "sql"
  | "system_design"
  | "llm"
  | "behavioral"
  | "cv";
export type QuestionKind = "opening" | "probe" | "deepen" | "new_topic";
export type Criterion = "correctness" | "depth" | "clarity" | "communication";
export type Verdict = "strong" | "solid" | "developing" | "needs_work";

export const CRITERIA: Criterion[] = ["correctness", "depth", "clarity", "communication"];
export const SELECTABLE_TOPICS: TopicId[] = [
  "python",
  "apis",
  "sql",
  "system_design",
  "llm",
  "behavioral",
];

export interface Grade {
  scores: Record<Criterion, number>;
  justification: string;
  missing: string[];
  model_answer: string;
}

export interface Turn {
  index: number;
  topic: TopicId;
  kind: QuestionKind;
  question: string;
  answer: string | null;
  answer_mode: "text" | "voice" | null;
  grade: Grade | null;
  percent: number | null;
}

export interface Report {
  overall_percent: number;
  verdict: Verdict;
  answered: number;
  by_criterion: { criterion: Criterion; average: number; percent: number }[];
  by_topic: { topic: TopicId; percent: number; questions: number }[];
  weak_topics: { topic: TopicId; percent: number; missing: string[]; study: string }[];
}

export interface Session {
  id: string;
  created_at: string;
  completed_at: string | null;
  status: "in_progress" | "completed";
  role: Role;
  level: Level;
  language: InterviewLanguage;
  topics: TopicId[];
  num_questions: number;
  cv_mode: boolean;
  answered: number;
  current: Turn | null;
  turns: Turn[];
  overall_percent: number | null;
  report: Report | null;
}

export interface AnswerResult {
  graded: Turn;
  session: Session;
}

export interface SessionSummary {
  id: string;
  created_at: string;
  status: "in_progress" | "completed";
  role: Role;
  level: Level;
  language: InterviewLanguage;
  topics: TopicId[];
  cv_mode: boolean;
  num_questions: number;
  answered: number;
  overall_percent: number | null;
}

export interface History {
  sessions: SessionSummary[];
  topic_series: Record<string, { session_id: string; date: string; percent: number }[]>;
  average_percent: number | null;
}

export interface Meta {
  provider: string;
  min_cv_chars: number;
}

export interface SessionCreate {
  role: Role;
  level: Level;
  topics: TopicId[];
  language: InterviewLanguage;
  num_questions: number;
  cv_text: string | null;
}
