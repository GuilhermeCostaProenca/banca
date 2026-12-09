// One-time setup: Python venv + backend deps, frontend deps, backend/.env from the example.
import { copyFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { isWin, root, run, venvBin } from "./lib.mjs";

const backend = join(root, "backend");
const python = process.env.PYTHON ?? (isWin ? "python" : "python3");

if (!venvBin("python")) await run(python, ["-m", "venv", ".venv"], { cwd: backend });
await run(venvBin("python"), ["-m", "pip", "install", "-q", "-e", ".[dev]"], { cwd: backend });
if (!existsSync(join(backend, ".env"))) {
  copyFileSync(join(backend, ".env.example"), join(backend, ".env"));
  console.log("Created backend/.env (LLM_PROVIDER=fake). Add ANTHROPIC_API_KEY to use Claude.");
}
await run("npm", ["install"], { cwd: join(root, "frontend") });
console.log("\nDone. Start everything with: npm run dev");
