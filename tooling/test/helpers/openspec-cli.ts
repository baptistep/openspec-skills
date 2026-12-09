import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const repoRoot = path.resolve(__dirname, "../..");
const cliPath = path.join(repoRoot, "node_modules/.bin/openspec");

export type CliResult = { code: number; stdout: string; stderr: string };

/** Runs the pinned OpenSpec CLI (devDependency) in `cwd`. Never throws on a non-zero exit. */
export function runOpenspec(cwd: string, args: string[]): CliResult {
  try {
    const stdout = execFileSync(cliPath, args, {
      cwd,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
      env: { ...process.env, NO_COLOR: "1", OPENSPEC_TELEMETRY: "0" },
    });
    return { code: 0, stdout, stderr: "" };
  } catch (error) {
    const e = error as { status?: number; stdout?: string; stderr?: string };
    return { code: e.status ?? 1, stdout: e.stdout ?? "", stderr: e.stderr ?? "" };
  }
}

/** Writes a map of relative paths to contents into a fresh temp directory. */
export function writeTree(files: Record<string, string>): string {
  const dir = mkdtempSync(path.join(tmpdir(), "openspec-skills-"));
  for (const [rel, content] of Object.entries(files)) {
    const target = path.join(dir, rel);
    mkdirSync(path.dirname(target), { recursive: true });
    writeFileSync(target, content);
  }
  return dir;
}

/** Reads a directory into a map of "/"-separated relative paths to contents. */
export const readTree = (root: string, rel = ""): Record<string, string> =>
  Object.fromEntries(
    readdirSync(path.join(root, rel)).flatMap((name) => {
      const relPath = rel ? `${rel}/${name}` : name;
      return statSync(path.join(root, relPath)).isDirectory()
        ? Object.entries(readTree(root, relPath))
        : [[relPath, readFileSync(path.join(root, relPath), "utf8")]];
    }),
  );
