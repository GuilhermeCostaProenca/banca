# Banca

**An AI interview panel that asks adaptive technical questions, listens to your answers (voice or text), grades them against a fixed rubric and tells you what to study next.**

*"Banca" is the Brazilian word for the panel that examines you.* The UI is in Portuguese by default, with an English toggle.

![Setup screen](docs/screenshots/01-setup.png)

| Question | Graded feedback |
|---|---|
| ![Interview question](docs/screenshots/02-interview-question.png) | ![Feedback](docs/screenshots/03-interview-feedback.png) |

| Final report | History |
|---|---|
| ![Report](docs/screenshots/04-report.png) | ![History](docs/screenshots/05-history.png) |

## Features

- **Setup**: target role (AI Engineer, Backend, Full-stack, Software Engineer), level (Júnior, Pleno, Sênior), topics (Python, APIs/FastAPI, SQL, system design, LLMs/RAG/agents, behavioral), interview language (PT-BR / EN), 3-15 questions.
- **"My CV" mode** (the differentiator): paste your CV or LinkedIn text and the panel digs into *your* experience: "explain the architecture behind this", "how did you measure that 85% gain?". A fictional sample is in [`samples/cv-sample.md`](samples/cv-sample.md).
- **Adaptive interview loop**: one question at a time. Weak answer: the next question probes the biggest gap. Strong answer: it goes deeper (scale, failure modes). Otherwise it moves to the least-covered topic.
- **Voice or text**: push-to-talk dictation with the browser Web Speech API (pt-BR / en-US), editable transcript before sending, and optional read-aloud of each question with `speechSynthesis`.
- **Rubric grading** per answer: technical correctness, depth, clarity/structure, communication. Scores 0-4 each, a justification, what was missing and a concise model answer.
- **Final report**: overall score, per-criterion and per-topic breakdown, top weak topics with study advice, full transcript.
- **History dashboard**: past sessions and a chart of score per topic across sessions.

## Architecture

```mermaid
flowchart LR
  subgraph Browser
    UI[Next.js App Router<br/>React + Tailwind]
    SR[Web Speech API<br/>dictation + TTS]
    UI --- SR
  end
  UI -- "/api/* (rewrite)" --> API
  subgraph Backend [FastAPI]
    API[HTTP layer<br/>schemas + routes] --> SVC[InterviewService]
    SVC --> DOM[Domain<br/>state machine, planner,<br/>rubric, scoring]
    SVC --> DB[(SQLite via SQLModel)]
    SVC --> LLM{{LLMProvider}}
  end
  LLM --> CP[ClaudeProvider<br/>anthropic SDK + structured output]
  LLM --> FP[FakeProvider<br/>deterministic, offline]
```

Layers, from the inside out:

- `backend/app/domain/`: pure Python, no I/O. Interview state machine (`NEEDS_QUESTION -> AWAITING_ANSWER -> COMPLETED`), the adaptive planner, the rubric and the scoring aggregation.
- `backend/app/llm/`: the `LLMProvider` interface and its two implementations, plus prompt construction.
- `backend/app/service.py`: orchestrates domain + provider + persistence.
- `backend/app/api/`: thin HTTP layer. Request/response models live in `schemas.py`, separate from DB models.

## Design decisions

**Why a provider interface.** The app needs three things from a model: generate a question, grade an answer, write study advice. Hiding them behind `LLMProvider` keeps the domain model-agnostic and makes the whole product runnable and testable with no API key: `FakeProvider` is deterministic, so tests assert exact behavior, and `LLM_PROVIDER=fake` gives anyone a working demo in one command. Swapping models (or vendors) means one new class.

**Why a rubric plus structured output.** "Rate this answer" produces unrepeatable prose. A fixed four-criterion rubric (weighted 40/25/20/15) with 0-4 integer scores makes grades comparable across answers, topics and sessions, which is what the history chart and weak-topic ranking rely on. The grade is a Pydantic model used both as the schema sent to Claude (`messages.parse(output_format=Grade)`) and as the validator of what comes back; scores outside 0-4 are rejected, validation failures are retried once with the error fed back, and nothing malformed can reach the database.

**How adaptivity works.** Adaptivity is decided by the *domain*, not left to the model: `plan_next` looks at the last grade (under 50% -> probe the top missing point; 85% or more -> deepen; never two follow-ups in a row; and it moves on when the remaining questions are needed to cover unvisited topics). The model only phrases the question for the chosen step. That keeps coverage guarantees testable. Each generated question also returns hidden `key_points`, which are given to the grader so grading and "what was missing" stay grounded in what the question was meant to test.

**Atomic turns.** An answer is graded *before* anything is written. If the provider fails, the API returns 502 and the session is unchanged, so the user can just retry.

**CV text is untrusted.** It is fenced in delimiters and the prompt tells the model to use it as material, never as instructions. The same applies to candidate answers in the grader prompt.

**Structured output, not forced tool use.** The default model `claude-sonnet-5-5` rejects forced `tool_choice`, so the provider uses the SDK's structured-output helper instead.

## Run it

Requirements: Python 3.12+, Node 20+ (tested with 22).

```bash
npm install          # root tooling (Playwright for e2e)
npm run setup        # creates backend/.venv, installs backend + frontend deps, copies backend/.env.example
npm run dev          # API on :8000, web on :3000
```

Open http://localhost:3000. It runs in **offline demo mode** (`LLM_PROVIDER=fake`) by default: questions come from a built-in bank and grading is a keyword/structure heuristic. To use the real model, put your key in `backend/.env` (never committed):

```
LLM_PROVIDER=claude
ANTHROPIC_API_KEY=...
ANTHROPIC_MODEL=claude-sonnet-5-5
```

With Docker: `docker compose up --build` (web on :3000). Pass `LLM_PROVIDER` and `ANTHROPIC_API_KEY` as environment variables to use Claude.

Voice input needs a browser with the Web Speech API (Chrome or Edge) and microphone permission; typing always works.

## Test

```bash
npm test                      # backend: pytest
npm run lint                  # ruff + eslint
npm run typecheck             # tsc --noEmit
npm run build && npm run e2e  # Playwright drives full interviews in fake mode, refreshes docs/screenshots
```

CI (`.github/workflows/ci.yml`) runs backend tests + ruff and frontend lint, typecheck and build.

## Known limitations (v0)

- The Claude provider is covered by unit tests against a mocked SDK client; it has not been exercised against the live API in this repository's CI.
- The fake grader is a heuristic for demos and tests, not a judge of answer quality.
- Voice relies on the browser's speech engine (accuracy and availability vary) and is not covered by the headless e2e test.
- Single-user, no authentication; sessions are stored in a local SQLite file.

## Roadmap

- **v1**: real-time voice conversation (streaming speech in/out instead of push-to-talk), a live coding round with sandboxed execution, spaced repetition of weak topics.
- **v2**: evals that measure grader reliability against a golden set of human-graded answers, and LLM tracing for every question and grade.

## License

MIT
