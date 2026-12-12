// Each skill is installed on its own, so it carries its own copy of what it shares
// with the others. This writes those copies from their single source; CI fails
// when a copy wasn't refreshed. Run by `npm run build`.
import { copyFileSync, mkdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const skills = path.join(root, "skills");
const copy = (from, to) => {
  mkdirSync(path.dirname(to), { recursive: true });
  copyFileSync(from, to);
};

const script = path.join(skills, "spec-draft/scripts/specs.mjs");
const method = path.join(skills, "spec-draft/references/method.md");
for (const skill of ["spec-draft", "spec-check", "spec-review"]) {
  copy(path.join(root, "FORMAT.md"), path.join(skills, skill, "references/format.md"));
  if (skill === "spec-draft") continue;
  copy(script, path.join(skills, skill, "scripts/specs.mjs"));
  copy(method, path.join(skills, skill, "references/method.md"));
}
