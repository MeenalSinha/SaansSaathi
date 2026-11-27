// Regenerates src/lib/api/schema.d.ts from the backend's OpenAPI document.
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { resolve } from "node:path";

const backend = resolve(import.meta.dirname, "..", "..", "backend");
const python = process.env.BACKEND_PYTHON ?? resolve(backend, ".venv", "bin", "python");
const spec = execFileSync(python, ["-m", "app.export_openapi"], { cwd: backend, encoding: "utf8" });
writeFileSync(resolve(import.meta.dirname, "..", "openapi.json"), spec);
execFileSync("npx", ["openapi-typescript", "openapi.json", "-o", "src/lib/api/schema.d.ts"], {
  cwd: resolve(import.meta.dirname, ".."),
  stdio: "inherit",
});
console.log("API types regenerated.");
