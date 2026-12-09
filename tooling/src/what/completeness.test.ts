import { describe, expect, it } from "vitest";
import { sampleWhatWithAutonomy } from "../../test/fixtures/sample-autonomy";
import { sampleWhat } from "../../test/fixtures/sample-what";
import { mutations } from "../../test/fixtures/what-mutations";
import { checkCompleteness } from "./completeness";

describe("checkCompleteness", () => {
  it("marks a complete What as complete", () => {
    expect(checkCompleteness(sampleWhat())).toEqual({ complete: true, issues: [] });
  });

  it.each(Object.keys(mutations))("reports: %s", (name) => {
    const what = sampleWhat();
    mutations[name](what);
    const result = checkCompleteness(what);
    expect(result.complete).toBe(false);
    expect(result.issues.length).toBeGreaterThan(0);
  });

  it("reports a brief with no target users or value proposition, linking to the brief", () => {
    const what = sampleWhat();
    what.brief.forWhom = "";
    what.brief.valueProp = " ";
    expect(checkCompleteness(what).issues).toEqual([
      { message: "Say who the product is for.", location: { section: "brief" } },
      { message: "Say why people would choose it over what they do today.", location: { section: "brief" } },
    ]);
  });

  it("reports an empty next release and links to the map", () => {
    const what = sampleWhat();
    what.useCases.forEach((u) => (u.release = null));
    expect(checkCompleteness(what).issues).toEqual([
      { message: "The next release is empty: plan at least one confirmed use case in Release 1.", location: { section: "map" } },
    ]);
  });

  it("doesn't check work in progress, which may be unfinished", () => {
    const what = sampleWhat();
    what.useCases[1] = { ...what.useCases[1], status: "toConfirm", mainFlow: [], primaryActor: "" };
    expect(checkCompleteness(what)).toEqual({ complete: true, issues: [] });
  });

  it("accepts a brief without non-goals", () => {
    const what = sampleWhat();
    what.brief.nonGoals = [];
    expect(checkCompleteness(what).complete).toBe(true);
  });

  it("reports a missing business rule with a link to the use case", () => {
    const what = sampleWhat();
    what.useCases[0].businessRules.push("BR-07");
    expect(checkCompleteness(what).issues).toEqual([
      { message: "UC-01 refers to BR-07, which doesn't exist.", location: { section: "useCase", id: "UC-01" } },
    ]);
  });

  it("reports a use case without a primary actor in plain language", () => {
    const what = sampleWhat();
    what.useCases[1].primaryActor = " ";
    expect(checkCompleteness(what).issues).toEqual([
      { message: "UC-02 has no primary actor: say who starts it.", location: { section: "useCase", id: "UC-02" } },
    ]);
  });

  it("reports a system without what the product needs from it, with a link to that entry", () => {
    const what = sampleWhat();
    what.systems[1].needs = "  ";
    expect(checkCompleteness(what).issues).toEqual([
      { message: 'Say what the product needs from "SharePoint".', location: { section: "system", index: 1 } },
    ]);
  });

  it("reports a system without a name", () => {
    const what = sampleWhat();
    what.systems[0].name = "";
    expect(checkCompleteness(what).issues).toEqual([
      { message: "System #1 needs a name.", location: { section: "system", index: 0 } },
    ]);
  });

  it("accepts a What with no external systems", () => {
    expect(checkCompleteness({ ...sampleWhat(), systems: [] }).complete).toBe(true);
  });

  it("matches entity names regardless of case", () => {
    const what = sampleWhat();
    what.useCases[0].entities = ["policy document"];
    expect(checkCompleteness(what).complete).toBe(true);
  });

  describe("autonomy rules", () => {
    const autonomy = { section: "autonomy" } as const;

    it("accepts a drafting agent whose rules cover every system it acts in", () => {
      expect(checkCompleteness(sampleWhatWithAutonomy())).toEqual({ complete: true, issues: [] });
    });

    it("reports a product that drafts or acts without rules", () => {
      const what = { ...sampleWhatWithAutonomy(), autonomyRules: [] };
      expect(checkCompleteness(what).issues).toContainEqual({
        message: "This product drafts or acts: add at least one autonomy rule.",
        location: autonomy,
      });
    });

    it("reports a system where the product acts that no rule mentions, linking to the rules", () => {
      const what = sampleWhatWithAutonomy();
      what.systems.push({ name: "Salesforce", role: "acts", needs: "The agent updates the prospect's status." });
      expect(checkCompleteness(what).issues).toEqual([
        { message: 'No autonomy rule mentions "Salesforce", where the product acts.', location: autonomy },
      ]);
    });

    it("counts a system named in a rule's action as mentioned", () => {
      const what = sampleWhatWithAutonomy();
      what.systems.push({ name: "Salesforce", role: "acts", needs: "The agent updates the prospect's status." });
      what.autonomyRules[1].action = "Update the status in Salesforce";
      expect(checkCompleteness(what).complete).toBe(true);
    });

    it("reports a rule without an action or a system", () => {
      const what = sampleWhatWithAutonomy();
      what.autonomyRules[0].action = "";
      what.autonomyRules[1].system = " ";
      expect(checkCompleteness(what).issues).toEqual([
        { message: "AR-01 needs an action.", location: autonomy },
        { message: "AR-03 needs the system the action happens in.", location: autonomy },
      ]);
    });

    it("doesn't ask for rules when the product only answers", () => {
      expect(checkCompleteness(sampleWhat()).issues.filter((i) => i.location.section === "autonomy")).toEqual([]);
    });

    it("reports rules the product doesn't use", () => {
      const what = { ...sampleWhatWithAutonomy(), product: sampleWhat().product };
      expect(checkCompleteness(what).issues).toEqual([
        {
          message: "This product takes no actions in other systems, so its autonomy rules aren't used. Remove them, or change how far it goes.",
          location: autonomy,
        },
      ]);
    });
  });
});

