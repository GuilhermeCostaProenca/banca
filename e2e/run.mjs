// End-to-end check in fake-provider mode: starts API + production web build on free ports,
// drives full interviews in a real browser (Chrome via Playwright) and saves screenshots.
//   npm run build && npm run e2e
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, rmSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "playwright";
import { isWin, root, venvBin } from "../scripts/lib.mjs";

const API = 8000;
const WEB = 3765;
const SHOTS = join(root, "docs", "screenshots");
const DB = join(root, "backend", "e2e.db");
mkdirSync(SHOTS, { recursive: true });
rmSync(DB, { force: true });

const children = [];
function start(cmd, args, opts) {
  const p = spawn(cmd, args, { stdio: process.env.E2E_DEBUG ? "inherit" : "ignore", ...opts });
  children.push(p);
  return p;
}
async function waitFor(url, ms = 60000) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) {
    try {
      if ((await fetch(url)).ok) return;
    } catch {}
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error(`timeout waiting for ${url}`);
}
function assert(cond, msg) {
  if (!cond) throw new Error(`ASSERT FAILED: ${msg}`);
  console.log(`ok - ${msg}`);
}

const GOOD_PY =
  "O GIL permite uma thread executando bytecode por vez. Para I/O uso asyncio ou threads, porque elas liberam o GIL durante a espera. " +
  "Para CPU uso multiprocessing ou extensões nativas como numpy. Primeiro faço profiling para medir antes de otimizar, por exemplo com cProfile.";
const GOOD_GENERIC =
  "Primeiro eu avalio o contexto e as alternativas, porque toda decisão tem trade-off. Por exemplo, na arquitetura em serviços eu medi o resultado " +
  "com métricas antes e depois, usei um baseline e um benchmark. Também testei com pytest, criei um pipeline com avaliação e validação com schema, " +
  "usei cache e documentei a decisão com plano de rollback. Meu papel foi liderar a implementação e o que faria diferente é medir mais cedo.";
const WEAK = "Não sei bem.";

async function shot(page, name, opts = {}) {
  await page.waitForTimeout(800); // let entry animations finish
  await page.screenshot({ path: join(SHOTS, name), ...opts });
}

async function interview(page, { topics, cv, count, answers, shots }) {
  await page.goto(`http://localhost:${WEB}/`);
  await page.getByRole("heading", { level: 1 }).waitFor();
  // role/level default: AI Engineer / Pleno. Topics: set exactly as requested.
  for (const id of ["python", "apis", "sql", "system_design", "llm", "behavioral"]) {
    const label = page.locator("label", { has: page.locator(`input[type=checkbox]`) }).filter({
      hasText: { python: "Python", apis: "APIs", sql: "SQL", system_design: "System design", llm: "LLMs", behavioral: "Comportamental" }[id],
    });
    const box = label.locator("input");
    if ((await box.isChecked()) !== topics.includes(id)) await label.click();
  }
  await page.locator("#count").fill(String(count));
  if (cv) {
    await page.getByRole("switch", { name: "Modo meu currículo" }).click();
    await page.getByRole("button", { name: /currículo de exemplo/ }).click();
    await page.waitForFunction(() => document.querySelector("#cv")?.value.includes("Ana Souza"));
  }
  if (shots) await shot(page, "01-setup.png", { fullPage: true });
  await page.getByRole("button", { name: "Começar entrevista" }).click();
  await page.waitForURL(/\/interview\//, { timeout: 15000 }).catch(async (e) => {
    throw new Error(`start failed: ${errors.join(" | ")}`, { cause: e });
  });
  const id = page.url().split("/").pop();

  for (let i = 0; i < answers.length; i++) {
    const q = page.getByRole("heading", { level: 1 });
    await q.waitFor();
    const question = await q.innerText();
    assert(question.length > 20, `question ${i + 1} rendered: "${question.slice(0, 60)}..."`);
    if (i === 0) assert(await page.getByRole("button", { name: /Segure para falar/ }).count() === 1, "push-to-talk button is rendered");
    if (shots && i === 0) await shot(page, "02-interview-question.png");
    await page.getByLabel("Sua resposta").fill(answers[i]);
    await page.getByRole("button", { name: "Enviar resposta" }).click();
    await page.getByRole("heading", { name: "Avaliação" }).waitFor();
    if (shots && i === 1) await shot(page, "03-interview-feedback.png", { fullPage: true });
    const last = i === answers.length - 1;
    await page.getByRole("button", { name: last ? "Ver relatório final" : "Próxima pergunta" }).click();
  }
  await page.waitForURL(/\/report\//);
  await page.getByRole("heading", { name: /Desempenho|Em desenvolvimento|Precisa de mais prática/ }).waitFor();
  if (shots) await shot(page, "04-report.png", { fullPage: true });
  return id;
}

let browser;
const errors = [];
try {
  start(venvBin("uvicorn"), ["app.main:app", "--port", String(API)], {
    cwd: join(root, "backend"),
    env: { ...process.env, LLM_PROVIDER: "fake", DATABASE_URL: `sqlite:///${DB.replaceAll("\\", "/")}` },
  });
  if (!existsSync(join(root, "frontend", ".next"))) throw new Error("Run `npm run build` first");
  start(process.execPath, [join(root, "frontend", "node_modules", "next", "dist", "bin", "next"), "start", "-p", String(WEB)], {
    cwd: join(root, "frontend"),
    env: { ...process.env, BACKEND_URL: `http://127.0.0.1:${API}` },
  });
  await waitFor(`http://127.0.0.1:${API}/api/health`);
  await waitFor(`http://localhost:${WEB}/`);

  browser = await chromium.launch({ channel: "chrome" });
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 860 }, deviceScaleFactor: 2, locale: "pt-BR" });
  const page = await ctx.newPage();

  page.on("response", async (r) => {
    if (r.url().includes("/api/") && r.status() >= 400)
      errors.push(`${r.status()} ${r.url()} ${(await r.text().catch(() => "")).slice(0, 200)}`);
  });
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));

  // Interview A: weak baseline (feeds the history chart).
  await interview(page, { topics: ["python", "sql"], cv: false, count: 3, answers: [WEAK, WEAK, GOOD_GENERIC] });
  // Interview B: CV mode + python/LLM, stronger answers. This one is screenshotted.
  const idB = await interview(page, {
    topics: ["python", "llm"],
    cv: true,
    count: 4,
    answers: [GOOD_PY, GOOD_GENERIC, GOOD_GENERIC, GOOD_GENERIC],
    shots: true,
  });

  // The CV question must quote the sample CV.
  const res = await (await fetch(`http://127.0.0.1:${API}/api/sessions/${idB}`)).json();
  const cvTurn = res.turns.find((t) => t.topic === "cv");
  assert(cvTurn && cvTurn.question.includes("Ana") === false && /\d/.test(cvTurn.question), "CV mode asked about a concrete claim from the CV");
  assert(res.status === "completed" && res.report.answered === 4, "session B completed with 4 graded answers");

  await page.goto(`http://localhost:${WEB}/history`);
  await page.getByRole("heading", { name: "Seu histórico" }).waitFor();
  await page.getByRole("img", { name: /Evolução por tópico/ }).waitFor();
  assert((await page.locator("tbody tr").count()) === 2, "history lists both interviews");
  await shot(page, "05-history.png", { fullPage: true });

  await page.getByRole("button", { name: /Mudar idioma/ }).click();
  await page.getByRole("link", { name: "New interview" }).waitFor();
  assert(true, "UI language toggle switches to English");

  assert(errors.length === 0, `no browser console/page errors (${errors.join(" | ")})`);
  console.log("\nE2E PASSED");
} catch (e) {
  console.error(e);
  process.exitCode = 1;
} finally {
  await browser?.close();
  children.forEach((c) => c.kill());
  setTimeout(() => process.exit(process.exitCode ?? 0), 500);
}
