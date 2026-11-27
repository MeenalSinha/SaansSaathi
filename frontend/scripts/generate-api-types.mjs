// Regenerates src/lib/api/schema.d.ts from the backend's OpenAPI document.
import { execFileSync } from "node:child_process";
import { existsSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const backend = resolve(import.meta.dirname, "..", "..", "backend");

function findPython() {
  if (process.env.BACKEND_PYTHON) {
    return process.env.BACKEND_PYTHON;
  }
  const venvWin = resolve(backend, ".venv", "Scripts", "python.exe");
  if (existsSync(venvWin)) return venvWin;
  const venvPosix = resolve(backend, ".venv", "bin", "python");
  if (existsSync(venvPosix)) return venvPosix;
  return process.platform === "win32" ? "python" : "python3";
}

const python = findPython();
const spec = execFileSync(python, ["-m", "app.export_openapi"], { cwd: backend, encoding: "utf8" });
writeFileSync(resolve(import.meta.dirname, "..", "openapi.json"), spec);
execFileSync("npx", ["openapi-typescript", "openapi.json", "-o", "src/lib/api/schema.d.ts"], {
  cwd: resolve(import.meta.dirname, ".."),
  stdio: "inherit",
  shell: process.platform === "win32",
});
console.log("API types regenerated.");
