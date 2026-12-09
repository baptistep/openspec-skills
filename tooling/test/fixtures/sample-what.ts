import type { What } from "../../src/what/types";

/** A complete Knowledge Q&A What used across unit tests. */
export const sampleWhat = (): What => ({
  formatVersion: 5,
  schemaVersion: 3,
  product: {
    idea: "Employees ask HR policy questions and get answers from the HR handbook, with the source shown.",
    ai: { effect: "answers" },
  },
  changeName: "create-hr-policy-assistant",
  created: "2026-10-20",
  brief: {
    kind: "internal",
    forWhom: "Employees of a mid-sized company, and the HR team that answers their questions today.",
    stakeholders: ["HR director: fewer repeated questions to the team.", "Legal: no answer that reads as legal advice."],
    problem: "Employees can't find policy answers quickly, so they email HR, who answer the same questions every week.",
    valueProp: "A trustworthy answer in seconds, taken only from the company's own HR documents, with the source shown.",
    whyUs: "Off-the-shelf HR assistants can't answer from our own policies, and they charge per employee.",
    scope: ["Answering HR policy questions from the HR handbook.", "Keeping the documents up to date."],
    nonGoals: ["Giving legal advice.", "Answering questions about individual salaries."],
  },
  proposal: {
    title: "HR Policy Assistant",
    why: "Employees spend time searching the HR handbook and asking HR the same questions.",
    vision: "Employees get a trustworthy answer to any HR policy question in seconds, and HR spends its time on people instead of repeated emails.",
    currentSituation:
      "Employees email HR or search the intranet, and answers take days.\n\nA longer FAQ page was considered but goes out of date quickly; a dedicated HR helpdesk person was too costly.",
    successMeasures: ["Half as many policy emails to HR within three months.", "Employees rate answers useful."],
    whatChanges: [
      "Employees can ask questions about HR policies in plain language.",
      "HR staff can keep the policy documents the agent answers from up to date.",
    ],
    impact: "Fewer repetitive questions to the HR team.",
  },
  useCases: [
    {
      id: "UC-01",
      name: "Ask a policy question",
      primaryActor: "Employee",
      preconditions: ["At least one policy document is available."],
      mainFlow: [
        "The employee asks a question in plain language.",
        "The agent finds the relevant passages in the policy documents.",
        "The agent answers and lists the documents it used.",
      ],
      alternateFlows: [
        {
          id: "2a",
          title: "No relevant passage is found",
          steps: ["The agent says it cannot answer from the documents and suggests contacting HR."],
        },
      ],
      postconditions: ["The employee has an answer with its sources, or knows to contact HR."],
      businessRules: ["BR-01", "BR-02"],
      entities: ["Policy Document", "Passage"],
      status: "core",
      release: "REL-01",
      dependsOn: [],
      step: "STEP-01",
    },
    {
      id: "UC-02",
      name: "Update policy documents",
      primaryActor: "HR staff",
      preconditions: ["The HR staff member is allowed to manage documents."],
      mainFlow: [
        "HR staff adds, replaces or removes a policy document.",
        "The agent uses the new set of documents for later questions.",
      ],
      alternateFlows: [],
      postconditions: ["Answers reflect the current documents."],
      businessRules: ["BR-03"],
      entities: ["Policy Document"],
      status: "later",
      release: null,
      dependsOn: ["UC-01"],
      step: "STEP-02",
    },
  ],
  releases: [
    {
      id: "REL-01",
      headline: "Employees get policy answers without emailing HR",
      objectives: ["Employees ask a policy question and get an answer with its sources."],
      reasoning: "Answering questions is the value; HR updates documents by hand for now.",
    },
  ],
  journey: [
    { id: "STEP-01", name: "Get an answer" },
    { id: "STEP-02", name: "Keep the documents current" },
  ],
  businessRules: [
    { id: "BR-01", name: "Answers come only from the documents", text: "The agent answers only with information found in the policy documents." },
    { id: "BR-02", name: "Answers cite their sources", text: "Every answer lists the documents it is based on." },
    { id: "BR-03", name: "Only HR manages documents", text: "Only HR staff can add, replace or remove policy documents." },
  ],
  entities: [
    {
      name: "Policy Document",
      description: "A document from the HR handbook.",
      attributes: [
        { name: "title", description: "The document's title." },
        { name: "last updated", description: "When HR last changed it." },
      ],
    },
    {
      name: "Passage",
      description: "A part of a policy document that can answer a question.",
      attributes: [{ name: "text", description: "The content of the passage." }],
    },
  ],
  relationships: [
    { from: "Policy Document", to: "Passage", cardinality: "one-to-many", label: "contains" },
  ],
  systems: [
    { name: "Microsoft Teams", role: "starts", needs: "Employees ask their questions in a Teams chat and get the answer there." },
    { name: "SharePoint", role: "knowledge", needs: "The agent reads the HR policy documents from the HR SharePoint site." },
  ],
  autonomyRules: [],
  capabilities: [
    {
      id: "policy-answers",
      purpose: "Lets employees get answers to HR policy questions grounded in the official policy documents.",
      requirements: [
        {
          name: "Answer from documents only",
          text: "The agent SHALL answer policy questions only with information found in the policy documents (UC-01, BR-01).",
          scenarios: [
            { name: "Question covered by a document", when: "an employee asks a question covered by a policy document", then: "the agent answers using that document" },
            { name: "Question not covered", when: "an employee asks a question no document covers", then: "the agent says it cannot answer and suggests contacting HR" },
          ],
        },
        {
          name: "Cite sources",
          text: "Every answer SHALL list the policy documents it is based on (UC-01, BR-02).",
          scenarios: [
            { name: "Answer with sources", when: "the agent answers a question", then: "the answer lists the titles of the documents used" },
          ],
        },
      ],
    },
    {
      id: "policy-documents",
      purpose: "Lets HR staff manage the set of policy documents the agent answers from.",
      requirements: [
        {
          name: "Only HR manages documents",
          text: "The system SHALL allow only HR staff to add, replace or remove policy documents (UC-02, BR-03).",
          scenarios: [
            { name: "Employee tries to upload", when: "an employee who is not HR staff tries to add a document", then: "the system refuses the change" },
          ],
        },
      ],
    },
  ],
  counters: { nextUseCase: 3, nextBusinessRule: 4, nextAutonomyRule: 1, nextRelease: 2, nextStep: 3 },
  assumed: [],
});
