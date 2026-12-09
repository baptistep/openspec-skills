/**
 * Names the What must never contain: languages, frameworks, data stores,
 * hosting providers and AI models. Not exhaustive; it catches the common ones
 * so the assistant can be asked to rephrase.
 */
const TERMS = [
  "Python", "JavaScript", "TypeScript", "Java", "Kotlin", "Swift", "PHP", "C#",
  "React", "Next.js", "Vue", "Angular", "Svelte", "Django", "Flask", "Rails", "Laravel", "Node.js", "Express", "Spring",
  "Postgres", "PostgreSQL", "MySQL", "MongoDB", "Redis", "SQLite", "Supabase", "Firebase", "DynamoDB", "Elasticsearch",
  "Pinecone", "vector database", "embeddings", "SQL", "GraphQL", "REST API", "JSON",
  "Vercel", "Netlify", "AWS", "Azure", "GCP", "Google Cloud", "Heroku", "Cloudflare", "Kubernetes", "Docker",
  "OpenAI", "GPT", "ChatGPT", "Claude", "Anthropic", "Gemini", "Llama", "Mistral", "LangChain", "LLM",
];

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const PATTERNS = TERMS.map((term) => ({
  term,
  regex: new RegExp(`(^|[^A-Za-z0-9])${escape(term)}($|[^A-Za-z0-9])`, /[a-z]/.test(term) && term !== term.toLowerCase() ? "" : "i"),
}));

export function findTechnologyTerms(text: string): string[] {
  return PATTERNS.filter(({ regex }) => regex.test(text)).map(({ term }) => term);
}

/** Removes lines or sentences that name a technology, keeping the rest. */
export function withoutTechnology(text: string): string {
  return text
    .split(/\n/)
    .flatMap((line) => line.split(/(?<=[.!?])\s+/))
    .filter((part) => findTechnologyTerms(part).length === 0)
    .join(" ")
    .trim();
}

/**
 * External system names are the one place product names are allowed (a
 * system called "Azure AD" is business context), so they are left out of the
 * check. What a system is needed for is still checked.
 */
const withoutSystemNames = (value: unknown): unknown => {
  if (typeof value !== "object" || value === null || !("systems" in value) || !Array.isArray(value.systems)) return value;
  return { ...value, systems: value.systems.map((s: object) => ({ ...s, name: "" })) };
};

/** Technologies named anywhere in a draft, What or revision, except in system names. */
export function technologyInValue(value: unknown): string[] {
  return [...new Set(findTechnologyTerms(JSON.stringify(withoutSystemNames(value))))];
}
