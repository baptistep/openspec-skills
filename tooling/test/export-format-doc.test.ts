import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { parseOpenspec } from "../src/what/parse";
import { serializeWhat } from "../src/what/serialize";
import { sampleWhatWithAutonomy } from "./fixtures/sample-autonomy";
import { sampleWhat } from "./fixtures/sample-what";
import { runOpenspec, writeTree } from "./helpers/openspec-cli";

const doc = readFileSync(path.resolve(__dirname, "../../FORMAT.md"), "utf8");

/** Pairs of `File: \`path\`` lines and the ~~~~ block that follows them. */
const all = [...doc.matchAll(/^File: `([^`]+)`( \(a product whose AI drafts or acts\))?\n\n~~~~\w*\n([\s\S]*?)~~~~$/gm)].map((m) => ({
  path: m[1],
  acts: !!m[2],
  content: m[3],
}));
const samples = all.filter((s) => !s.acts);
const actsSamples = all.filter((s) => s.acts);

describe("FORMAT.md sample", () => {
  const files = { ...serializeWhat(sampleWhat()) };
  for (const sample of samples) files[sample.path] = sample.content;

  it("contains sample files", () => {
    expect(samples.length).toBeGreaterThanOrEqual(5);
  });

  it.each(samples.map((s) => s.path))("matches what the tooling writes: %s", (file) => {
    expect(samples.find((s) => s.path === file)?.content).toBe(serializeWhat(sampleWhat())[file]);
  });

  it("parses", () => {
    expect(parseOpenspec(files)).toEqual({ ok: true, what: sampleWhat() });
  });

  it.each(actsSamples.map((s) => s.path))("matches what the tooling writes for a product that acts: %s", (file) => {
    expect(actsSamples.find((s) => s.path === file)?.content).toBe(serializeWhat(sampleWhatWithAutonomy())[file]);
  });

  it("validates with the pinned OpenSpec CLI", () => {
    const result = runOpenspec(writeTree(files), ["validate", sampleWhat().changeName, "--strict"]);
    expect(result.code, result.stdout + result.stderr).toBe(0);
  });
});
