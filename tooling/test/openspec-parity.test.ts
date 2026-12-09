import { describe, expect, it } from "vitest";
import { checkCompleteness } from "../src/what/completeness";
import { serializeWhat } from "../src/what/serialize";
import { sampleWhatWithAutonomy } from "./fixtures/sample-autonomy";
import { sampleWhat } from "./fixtures/sample-what";
import { mutations } from "./fixtures/what-mutations";
import { runOpenspec, writeTree } from "./helpers/openspec-cli";

/**
 * The browser can't run the OpenSpec CLI, so the completeness check reimplements
 * its rules. These tests run both on the same fixtures. The check may be stricter
 * than the CLI (use cases, rules, entities), but never more lenient.
 */
// "no capabilities" isn't here: the exported specs always hold the use cases and
// business rules as requirements, so the CLI accepts them; the check still asks for drafted capabilities.
const CLI_ENFORCED = [
  "capability without requirements",
  "requirement without scenario",
  "requirement without SHALL or MUST",
  "requirement over 500 characters",
  "duplicate requirement",
];

const cliValidates = (files: Record<string, string>, change: string) =>
  runOpenspec(writeTree(files), ["validate", change, "--strict"]).code === 0;

describe("completeness check vs openspec validate --strict", () => {
  it("both accept the complete sample", () => {
    const what = sampleWhat();
    expect(checkCompleteness(what).complete).toBe(true);
    expect(cliValidates(serializeWhat(what), what.changeName)).toBe(true);
  });

  it("the CLI accepts a sample with autonomy rules", () => {
    const what = sampleWhatWithAutonomy();
    expect(cliValidates(serializeWhat(what), what.changeName)).toBe(true);
  });

  it("the CLI reports every artifact done and the change ready to apply", () => {
    for (const what of [sampleWhat(), sampleWhatWithAutonomy()]) {
      const status = JSON.parse(runOpenspec(writeTree(serializeWhat(what)), ["status", "--change", what.changeName, "--json"]).stdout);
      const byId = Object.fromEntries(status.artifacts.map((a: { id: string; status: string }) => [a.id, a.status]));
      expect(status.schemaName).toBe("spec-driven");
      expect(byId).toEqual({ proposal: "done", specs: "done", design: "done", tasks: "done" });
      expect(status.isComplete).toBe(true);
    }
  });

  it.each(Object.keys(mutations))("never accepts what the CLI rejects: %s", (name) => {
    const what = sampleWhat();
    mutations[name](what);
    const cliOk = cliValidates(serializeWhat(what), what.changeName);
    const checkOk = checkCompleteness(what).complete;
    if (!cliOk) expect(checkOk).toBe(false);
    expect(cliOk).toBe(!CLI_ENFORCED.includes(name));
  });
});
