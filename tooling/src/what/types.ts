/**
 * The What layer of a project: everything the user authors, technology-neutral.
 * Exported as an OpenSpec change in the default spec-driven schema, plus the
 * readable product files in `docs/product/`.
 */

export const WHAT_FORMAT_VERSION = 5;
/** The OpenSpec schema exports declare: OpenSpec's own default. */
export const SCHEMA_NAME = "spec-driven";
export const SCHEMA_VERSION = 3;

export type Trigger = "ask" | "arrives" | "schedule";
export type Knowledge = "documents" | "records" | "web";
export type Effect = "answers" | "drafts" | "acts";

/** Plain-language answers about the AI, as the user picks them. */
export const TRIGGER_LABELS: Record<Trigger, string> = {
  ask: "a person asks",
  arrives: "something arrives",
  schedule: "a schedule",
};

export const KNOWLEDGE_LABELS: Record<Knowledge, string> = {
  documents: "documents",
  records: "records in a system",
  web: "the public web",
};

export const NOTHING_BEYOND_INPUT = "nothing beyond its input";

export const EFFECT_LABELS: Record<Effect, string> = {
  answers: "answers",
  drafts: "drafts for a person to approve",
  acts: "acts on its own",
};

/**
 * The product a project describes: its idea and, when part of it uses AI, how
 * far that AI goes. Everything else about it lives in the answers and the specs.
 */
export type Product = {
  /** The one-sentence idea, from the document or the user. */
  idea: string;
  /** Present when any part of the product uses AI. */
  ai?: { effect: Effect };
};

/** "Uses AI that drafts for a person to approve", or "" for a product without AI. */
export const describeAi = (product: Product) => (product.ai ? `Uses AI that ${EFFECT_LABELS[product.ai.effect]}` : "");

export type Proposal = {
  title: string;
  why: string;
  /** What has changed for people once the agent works. */
  vision: string;
  /** How the problem is handled today, alternatives considered and why they were set aside. */
  currentSituation: string;
  successMeasures: string[];
  whatChanges: string[];
  impact: string;
};

/** Whether the product serves the company's own team or customers it sells to. */
export type ProductKind = "internal" | "customers";

export const PRODUCT_KIND_LABELS: Record<ProductKind, string> = {
  internal: "Internal tool, for our own team.",
  customers: "Product for customers.",
};

/** An internal tool has to justify building over buying; a product sold to customers, why this company wins. */
export const whyUsLabel = (kind: ProductKind) => (kind === "internal" ? "Why build it rather than buy" : "Why we're well placed");

/** The parts of the product direction the assistant may infer, in the order they matter. */
export const DIRECTION_PARTS = ["forWhom", "problem", "successMeasures", "valueProp", "currentSituation", "whyUs", "stakeholders", "vision"] as const;
export type DirectionPart = (typeof DIRECTION_PARTS)[number];

export const DIRECTION_PART_LABELS: Record<DirectionPart, string> = {
  forWhom: "who it's for",
  problem: "their problem",
  successMeasures: "how success is measured",
  valueProp: "the value proposition",
  currentSituation: "what they do today and the alternatives",
  whyUs: "why you're well placed",
  stakeholders: "the stakeholders",
  vision: "the vision",
};

/** Parts that live in the proposal; the rest are in the brief. */
export const PROPOSAL_PARTS: readonly DirectionPart[] = ["successMeasures", "currentSituation", "vision"];

/** What the product is, for whom, and what ships first. Independent of the change being proposed. */
export type ProductBrief = {
  kind: ProductKind;
  /** Who the product is for: the people who use it. */
  forWhom: string;
  /** People with a stake in it who don't use it, one per line: who, and what they care about. */
  stakeholders: string[];
  /** The problem they have. */
  problem: string;
  /** Why they would choose it over what they do today. */
  valueProp: string;
  /** Why this company is well placed to solve it; for an internal tool, why build rather than buy. */
  whyUs: string;
  scope: string[];
  nonGoals: string[];
};

export const SYSTEM_ROLES = ["starts", "knowledge", "acts", "sign-in", "payments", "other"] as const;
export type SystemRole = (typeof SYSTEM_ROLES)[number];

/** Plain-language role names, used in systems.md and the UI. */
export const SYSTEM_ROLE_LABELS: Record<SystemRole, string> = {
  starts: "Where it starts",
  knowledge: "Where knowledge lives",
  acts: "Where it acts",
  "sign-in": "Sign-in",
  payments: "Payments",
  other: "Other system",
};


/**
 * An external system the agent connects to. Unlike everything else in the
 * What, its name may be a product name: it is business context, not a build choice.
 */
export type System = {
  name: string;
  role: SystemRole;
  /** What the agent needs from this system. */
  needs: string;
};

export type AlternateFlow = {
  /** Step it branches from plus a letter, e.g. "2a". */
  id: string;
  title: string;
  steps: string[];
};

export type UseCase = {
  /** "UC-01". Never changes once assigned. */
  id: string;
  name: string;
  primaryActor: string;
  preconditions: string[];
  mainFlow: string[];
  alternateFlows: AlternateFlow[];
  postconditions: string[];
  /** Business rule ids, e.g. ["BR-01"]. */
  businessRules: string[];
  /** Entity names, as defined in the entity model. */
  entities: string[];
  status: UseCaseStatus;
  /** The release id it is planned in; null when confirmed but not planned, and always null for work in progress. */
  release: string | null;
  /** Ids of the use cases it depends on. */
  dependsOn: string[];
  /** The journey step id it belongs to; null while unsorted. */
  step: string | null;
};

/** A step of the journey people go through, shared by every role: the story map's columns, in order. */
export type JourneyStep = {
  /** "STEP-01". Never changes once assigned. */
  id: string;
  name: string;
};

export const USE_CASE_STATUSES = ["core", "optional", "later", "toConfirm", "toDelete"] as const;
export type UseCaseStatus = (typeof USE_CASE_STATUSES)[number];

export const USE_CASE_STATUS_LABELS: Record<UseCaseStatus, string> = {
  core: "Core",
  optional: "Optional",
  later: "Later",
  toConfirm: "To confirm",
  toDelete: "To delete",
};

/** A release of the plan. Its number comes from its position: the first is Release 1, the next release. */
export type Release = {
  /** "REL-01". Never changes once assigned. */
  id: string;
  headline: string;
  objectives: string[];
  reasoning: string;
};

export type BusinessRule = {
  /** "BR-01". Never changes once assigned. */
  id: string;
  name: string;
  text: string;
};

export const AUTONOMY_LEVELS = ["alone", "approval", "never"] as const;
export type AutonomyLevel = (typeof AUTONOMY_LEVELS)[number];

export const AUTONOMY_LEVEL_LABELS: Record<AutonomyLevel, string> = {
  alone: "On its own",
  approval: "After a person approves",
  never: "Never",
};

/** What the product may do in another system, and how far it may go without a person. */
export type AutonomyRule = {
  /** "AR-01". Never changes once assigned. */
  id: string;
  action: string;
  /** The system the action happens in, as named in the systems list. */
  system: string;
  level: AutonomyLevel;
  /** For example "up to 50 a day"; empty when there is no limit. */
  limits: string;
  reversible: boolean;
  note: string;
};

/** Products whose agent or AI features draft or act must say what they may do on their own. */
export const needsAutonomyRules = (product: Product) => product.ai?.effect === "drafts" || product.ai?.effect === "acts";

export type Attribute = { name: string; description: string };

export type Entity = {
  name: string;
  description: string;
  attributes: Attribute[];
};

export type Cardinality = "one-to-one" | "one-to-many" | "many-to-many";

export type Relationship = {
  from: string;
  to: string;
  cardinality: Cardinality;
  label: string;
};

export type Scenario = { name: string; when: string; then: string };

export type Requirement = {
  name: string;
  text: string;
  scenarios: Scenario[];
};

export type Capability = {
  /** Kebab-case capability path, e.g. "answer-questions". */
  id: string;
  purpose: string;
  requirements: Requirement[];
};

/** Counters that make sure deleted identifiers are never reused. */
export type IdCounters = { nextUseCase: number; nextBusinessRule: number; nextAutonomyRule: number; nextRelease: number; nextStep: number };

export type What = {
  formatVersion: number;
  schemaVersion: number;
  product: Product;
  /** Kebab-case OpenSpec change name. */
  changeName: string;
  /** ISO date (YYYY-MM-DD) the change was created; kept stable for round trips. */
  created: string;
  brief: ProductBrief;
  proposal: Proposal;
  /** In map order: the order of each role's lane. */
  useCases: UseCase[];
  /** In order: the first is Release 1. */
  releases: Release[];
  /** The journey's steps, in the order people go through them. */
  journey: JourneyStep[];
  businessRules: BusinessRule[];
  entities: Entity[];
  relationships: Relationship[];
  systems: System[];
  autonomyRules: AutonomyRule[];
  capabilities: Capability[];
  counters: IdCounters;
  /** Direction parts the assistant inferred and the user hasn't confirmed yet. */
  assumed: DirectionPart[];
};
