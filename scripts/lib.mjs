import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

export const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const isWin = process.platform === "win32";

/** Path to an executable inside backend/.venv (python, pytest, ruff, uvicorn...). */
export function venvBin(name) {
  const dir = join(root, "backend", ".venv", isWin ? "Scripts" : "bin");
  const file = join(dir, isWin ? `${name}.exe` : name);
  return existsSync(file) ? file : null;
}

export function run(cmd, args, opts = {}) {
  return new Promise((resolve, reject) => {
    const p = spawn(cmd, args, { stdio: "inherit", shell: isWin && cmd === "npm", ...opts });
    p.on("exit", (code) => (code === 0 ? resolve() : reject(new Error(`${cmd} exited with ${code}`))));
    p.on("error", reject);
  });
}

export { isWin };
