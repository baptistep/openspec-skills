import { describe, expect, it } from "vitest";
import { sampleWhatWithAutonomy } from "../../test/fixtures/sample-autonomy";
import { sampleWhat } from "../../test/fixtures/sample-what";
import { productSpecExport } from "../../test/helpers/product-spec-export";
import { EARLIER_EXPORT, parseOpenspec } from "./parse";
import { serializeWhat } from "./serialize";

const changeDir = "openspec/changes/create-hr-policy-assistant";
const productDir = "docs/product";

describe("parseOpenspec: the standard layout", () => {
  it("round-trips: serialize, parse, serialize yields identical files", () => {
    const first = serializeWhat(sampleWhat());
    const parsed = parseOpenspec(first);
    if (!parsed.ok) throw new Error(parsed.error);
    expect(serializeWhat(parsed.what)).toEqual(first);
  });

  it("restores the model, identifiers and counters, without the folded requirements", () => {
    expect(parseOpenspec(serializeWhat(sampleWhat()))).toEqual({ ok: true, what: sampleWhat() });
    expect(parseOpenspec(serializeWhat(sampleWhatWithAutonomy()))).toEqual({ ok: true, what: sampleWhatWithAutonomy() });
  });

  it("rebuilds folded requirements from docs/product, ignoring edits made to them in the specs", () => {
    const files = serializeWhat(sampleWhat());
    const spec = `${changeDir}/specs/business-rules/spec.md`;
    files[spec] = files[spec].replace("MUST respect this rule: Only HR staff", "MUST respect this rule: Anyone");
    const parsed = parseOpenspec(files);
    expect(parsed.ok && parsed.what.businessRules.find((r) => r.id === "BR-03")?.text).toBe(sampleWhat().businessRules[2].text);
  });

  it("writes the release plan and each use case's place in it, and reads them back", () => {
    const files = serializeWhat(sampleWhat());
    expect(files[`${productDir}/releases.md`]).toContain("## Release 1: Employees get policy answers without emailing HR");
    expect(files[`${productDir}/releases.md`]).toContain("### Use Cases\n- UC-01: Ask a policy question");
    expect(files[`${productDir}/releases.md`]).toContain("## Not Planned\n\n- UC-02: Update policy documents");
    const uc2 = `${productDir}/use-cases/UC-02-update-policy-documents.md`;
    expect(files[uc2]).toContain("**Status:** Later\n**Release:** Not planned\n**Step:** Keep the documents current\n**Depends on:** UC-01");
    expect(files[`${productDir}/releases.md`]).toContain("## Journey\n\n1. Get an answer\n2. Keep the documents current");
    files[uc2] = files[uc2].replace("**Status:** Later\n**Release:** Not planned", "**Status:** Optional\n**Release:** Release 1");
    const parsed = parseOpenspec(files);
    expect(parsed.ok && parsed.what.useCases.map((u) => [u.status, u.release])).toEqual([
      ["core", "REL-01"],
      ["optional", "REL-01"],
    ]);
  });

  it("keeps work in progress apart, out of the specs, and restores it with the map's order", () => {
    const base = sampleWhat();
    const what = { ...base, useCases: [{ ...base.useCases[1], status: "toConfirm" as const, release: null }, base.useCases[0]] };
    const files = serializeWhat(what);
    expect(files[`${productDir}/work-in-progress/UC-02-update-policy-documents.md`]).toContain("**Status:** To confirm");
    expect(files[`${productDir}/use-cases/UC-02-update-policy-documents.md`]).toBeUndefined();
    // The specs drafted by the assistant come from confirmed use cases; what the build adds from the use cases leaves UC-02 out.
    expect(Object.values(files).some((c) => c.includes("Requirement: UC-02"))).toBe(false);
    expect(files[`${changeDir}/tasks.md`]).not.toContain("UC-02");
    expect(parseOpenspec(files)).toEqual({ ok: true, what });
  });

  it("restores the kind and the parts still assumed", () => {
    const what = { ...sampleWhat(), assumed: ["stakeholders" as const, "vision" as const] };
    const parsed = parseOpenspec(serializeWhat(what));

    expect(parsed.ok && parsed.what.brief.kind).toBe("internal");
    expect(parsed.ok && parsed.what.assumed).toEqual(["stakeholders", "vision"]);
    expect(serializeWhat(what)[`${productDir}/brief.md`]).toContain("## Why Build, Not Buy");
  });

  it("refuses an export made by an earlier version", () => {
    const files = serializeWhat(sampleWhat());
    const meta = JSON.parse(files[`${productDir}/product.json`]);
    files[`${productDir}/product.json`] = JSON.stringify({ ...meta, formatVersion: 4 });
    expect(parseOpenspec(files)).toEqual({ ok: false, error: EARLIER_EXPORT });
  });

  it("refuses the earlier product-spec layout", () => {
    expect(parseOpenspec(productSpecExport(sampleWhat()))).toEqual({ ok: false, error: EARLIER_EXPORT });
  });

  it("takes the idea from brief.md when it was edited there", () => {
    const files = serializeWhat({ ...sampleWhat(), product: { ...sampleWhat().product, idea: "Old idea." } });
    files[`${productDir}/brief.md`] = files[`${productDir}/brief.md`].replace("Old idea.", "New idea.");
    const parsed = parseOpenspec(files);
    expect(parsed.ok && parsed.what.product.idea).toBe("New idea.");
  });

  it("writes autonomy rules in id order with each field, and says when the product takes no actions", () => {
    const md = serializeWhat(sampleWhatWithAutonomy())[`${productDir}/autonomy.md`];
    expect(md).toContain("## AR-01: Send a follow-up email\n**System:** Gmail\n**Level:** On its own\n**Limits:** Up to 50 a day\n**Can be undone:** No");
    expect(md.indexOf("AR-01")).toBeLessThan(md.indexOf("AR-03"));
    expect(serializeWhat(sampleWhat())[`${productDir}/autonomy.md`]).toContain("This product takes no actions in other systems.");
  });

  it("round-trips text that needs escaping", () => {
    const what = sampleWhat();
    what.proposal.why = "# Starts like a heading\n\nSecond paragraph.";
    const parsed = parseOpenspec(serializeWhat(what));
    expect(parsed.ok && parsed.what.proposal.why).toBe(what.proposal.why);
  });

  it("finds the folders inside a wrapping project folder", () => {
    const wrapped = Object.fromEntries(Object.entries(serializeWhat(sampleWhat())).map(([p, c]) => [`my-project/${p}`, c]));
    expect(parseOpenspec(wrapped).ok).toBe(true);
  });

  it("restores systems with their roles, reading an unknown role as other", () => {
    const files = serializeWhat(sampleWhat());
    const parsed = parseOpenspec(files);
    expect(parsed.ok && parsed.what.systems).toEqual(sampleWhat().systems);
    const systems = `${productDir}/systems.md`;
    const unknown = { ...files, [systems]: files[systems].replace("Where it starts", "Chat channel") };
    const first = (f: typeof files) => { const p = parseOpenspec(f); return p.ok ? p.what.systems[0] : null; };
    expect(first(unknown)).toMatchObject({ name: "Microsoft Teams", role: "other" });
  });

  it("rejects files that are neither layout", () => {
    expect(parseOpenspec({ "README.md": "hello" })).toMatchObject({ ok: false });
    const plainOpenspec = {
      "openspec/config.yaml": "schema: spec-driven\n",
      "openspec/changes/add-x/.openspec.yaml": "schema: spec-driven\ncreated: 2026-01-01\n",
      "openspec/changes/add-x/proposal.md": "# Proposal\n",
    };
    expect(parseOpenspec(plainOpenspec)).toMatchObject({ ok: false, error: expect.stringContaining("docs/product") });
  });
});
