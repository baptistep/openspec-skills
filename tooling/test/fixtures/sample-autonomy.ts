import type { What } from "../../src/what/types";
import { sampleWhat } from "./sample-what";

/** The sample What as an outreach product whose AI drafts, with autonomy rules. */
export const sampleWhatWithAutonomy = (): What => ({
  ...sampleWhat(),
  product: { idea: "Find prospects and draft personal follow-up emails for sales to approve.", ai: { effect: "drafts" } },
  systems: [
    ...sampleWhat().systems,
    { name: "Gmail", role: "acts", needs: "The agent sends approved emails from the salesperson's mailbox." },
  ],
  autonomyRules: [
    {
      id: "AR-01",
      action: "Send a follow-up email",
      system: "Gmail",
      level: "alone",
      limits: "Up to 50 a day",
      reversible: false,
      note: "Only to prospects who already replied once.",
    },
    {
      id: "AR-03",
      action: "Send a first email",
      system: "Gmail",
      level: "approval",
      limits: "",
      reversible: false,
      note: "",
    },
  ],
  counters: { ...sampleWhat().counters, nextAutonomyRule: 4 },
});
