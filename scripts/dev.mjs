// Starts API (:8000) and web (:3000) together; Ctrl+C stops both.
import { spawn } from "node:child_process";
import { join } from "node:path";
import { isWin, root, venvBin } from "./lib.mjs";

const uvicorn = venvBin("uvicorn");
if (!uvicorn) {
  console.error("Backend venv not found. Run: npm run setup");
  process.exit(1);
}

const procs = [
  spawn(uvicorn, ["app.main:app", "--reload", "--port", "8000"], {
    cwd: join(root, "backend"),
    stdio: "inherit",
  }),
  spawn("npm", ["run", "dev"], { cwd: join(root, "frontend"), stdio: "inherit", shell: isWin }),
];

const stop = () => procs.forEach((p) => p.kill());
process.on("SIGINT", stop);
process.on("SIGTERM", stop);
procs.forEach((p) => p.on("exit", (code) => { stop(); process.exit(code ?? 0); }));
console.log("Banca: web http://localhost:3000  |  api http://localhost:8000/docs");
