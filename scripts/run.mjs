// Run a tool from backend/.venv inside backend/:  node scripts/run.mjs backend pytest -q
import { join } from "node:path";
import { root, run, venvBin } from "./lib.mjs";

const [dir, tool, ...args] = process.argv.slice(2);
const bin = venvBin(tool) ?? tool;
await run(bin, args, { cwd: join(root, dir) }).catch((e) => {
  console.error(e.message);
  process.exit(1);
});
