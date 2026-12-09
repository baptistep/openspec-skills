import { describe, expect, it } from "vitest";
import { findTechnologyTerms, technologyInValue, withoutTechnology } from "./technology";

describe("technology terms", () => {
  it("finds named technologies", () => {
    expect(findTechnologyTerms("Store the docs in Postgres and use OpenAI")).toEqual(["Postgres", "OpenAI"]);
  });

  it("does not flag ordinary words", () => {
    expect(findTechnologyTerms("Employees express interest in holidays and swiftly reply")).toEqual([]);
  });

  it("allows product names as external system names only", () => {
    const system = { name: "Azure AD", role: "sign-in", needs: "People sign in with their company account." };
    expect(technologyInValue({ systems: [system] })).toEqual([]);
    expect(technologyInValue({ systems: [{ ...system, needs: "Keep sessions in Azure." }] })).toEqual(["Azure"]);
    expect(technologyInValue({ systems: [system], proposal: { why: "Move to Azure." } })).toEqual(["Azure"]);
  });

  it("drops only the sentences that name a technology", () => {
    expect(withoutTechnology("The HR handbook. Keep it in MongoDB. And the holiday policy.")).toBe(
      "The HR handbook. And the holiday policy.",
    );
  });
});
