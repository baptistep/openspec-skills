import { execFileSync } from "node:child_process";
import path from "node:path";
import { LEVELS, build, check, init, loadProject, type Level } from "./project";
import { describeLost } from "./lost";
import { changeDir } from "./what/serialize";

const USAGE = `Usage: node specs.mjs <command> [options]

Commands:
  init <change-name>   Start a spec: every file of the format, empty, with its headings
  build                Rewrite the generated parts from docs/product/ and the requirement specs;
                       refuses when it would drop text it can't place (--force drops it)
  check                Report gaps, named technologies, broken traces and out-of-date files

Options:
  --root <dir>         Project folder (default: the current folder)
  --level <level>      check only up to direction, behaviour, data or engineering (default: engineering)
  --json               check: print the report as JSON
  --no-validate        check: skip "openspec validate --strict"

Exit code: 0 when there is nothing to fix, 1 when check finds problems, 2 on an error.`;

function option(args: string[], name: string): string | undefined {
  const i = args.indexOf(name);
  return i === -1 ? undefined : args[i + 1];
}

/** Runs `openspec validate <change> --strict` when the CLI is installed; null when it isn't. */
function validate(root: string, change: string): { ok: boolean; output: string } | null {
  try {
    const output = execFileSync("openspec", ["validate", change, "--strict"], {
      cwd: root,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
      env: { ...process.env, NO_COLOR: "1", OPENSPEC_TELEMETRY: "0" },
    });
    return { ok: true, output };
  } catch (error) {
    const e = error as { code?: string; stdout?: string; stderr?: string };
    if (e.code === "ENOENT") return null;
    return { ok: false, output: `${e.stdout ?? ""}${e.stderr ?? ""}`.trim() };
  }
}

function main(argv: string[]): number {
  const [command, ...args] = argv;
  const root = path.resolve(option(args, "--root") ?? ".");

  if (command === "init") {
    const change = args.find((a, i) => !a.startsWith("--") && args[i - 1] !== "--root");
    if (!change) {
      console.error("init needs a change name, for example: init create-hr-policy-assistant");
      return 2;
    }
    try {
      for (const p of init(root, change)) console.log(`created ${p}`);
      // The empty spec, built: every file exists with its headings, ready to fill in.
      const result = build(root);
      if ("error" in result) throw new Error(result.error);
      for (const p of result.written) console.log(`created ${p}`);
      return 0;
    } catch (error) {
      console.error((error as Error).message);
      return 2;
    }
  }

  if (command === "build") {
    const result = build(root, { force: args.includes("--force") });
    if ("error" in result) {
      console.error(result.error);
      return result.lost ? 1 : 2;
    }
    for (const p of result.written) console.log(`wrote ${p}`);
    for (const p of result.removed) console.log(`removed ${p}`);
    for (const t of result.dropped) console.log(`dropped task (its use case is gone): ${t}`);
    if (!result.written.length && !result.removed.length) console.log("Everything is up to date.");
    return 0;
  }

  if (command === "check") {
    const level = (option(args, "--level") ?? "engineering") as Level;
    if (!LEVELS.includes(level)) {
      console.error(`--level must be one of ${LEVELS.join(", ")}.`);
      return 2;
    }
    const loaded = loadProject(root);
    if (!loaded.ok) {
      console.error(loaded.error);
      return 2;
    }
    const report = check(loaded, level);
    const validation = level === "engineering" && !args.includes("--no-validate") && report.stale.length === 0 ? validate(root, loaded.what.changeName) : null;
    const ok = report.problems.length === 0 && report.stale.length === 0 && report.lost.length === 0 && (validation?.ok ?? true);
    if (args.includes("--json")) {
      console.log(JSON.stringify({ ok, change: loaded.what.changeName, ...report, validate: validation }, null, 2));
      return ok ? 0 : 1;
    }
    for (const l of LEVELS.slice(0, LEVELS.indexOf(level) + 1)) {
      const mine = report.problems.filter((p) => p.level === l);
      if (mine.length) console.log(`\n${l}:\n${mine.map((p) => `  - ${p.where}: ${p.message}`).join("\n")}`);
    }
    if (report.lost.length) {
      console.log(`\nText build would drop, because it is outside the sections the format reads (move it into one, or delete it, before running build):\n${describeLost(report.lost)}`);
    }
    if (report.stale.length) console.log(`\nOut of date (${report.lost.length ? "run build once the text above is placed" : "run build"}): ${report.stale.join(", ")}`);
    if (validation && !validation.ok) console.log(`\nopenspec validate ${loaded.what.changeName} --strict failed:\n${validation.output}`);
    if (level === "engineering" && validation === null && !args.includes("--no-validate") && report.stale.length === 0) {
      console.log(`\nThe openspec CLI isn't installed, so ${changeDir(loaded.what)} wasn't validated.`);
    }
    console.log(ok ? `\nNo problems up to the ${level} level.` : "");
    return ok ? 0 : 1;
  }

  console.log(USAGE);
  return command === undefined || command === "--help" || command === "help" ? 0 : 2;
}

process.exitCode = main(process.argv.slice(2));
