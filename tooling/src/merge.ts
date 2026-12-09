/**
 * design.md and tasks.md are written in two layers: the part that follows from
 * the specs is generated, and the AI or the team adds the rest (technology
 * decisions, implementation tasks, ticks). These merges regenerate the first
 * layer and keep the second.
 */

type Section = { heading: string; body: string };

/** The title line and the `## ` sections of a Markdown file. */
function splitSections(markdown: string): { title: string; sections: Section[] } {
  const lines = markdown.replace(/\r\n/g, "\n").split("\n");
  const sections: Section[] = [];
  let title = "";
  let current: Section | null = null;
  let inFence = false;
  for (const line of lines) {
    if (/^(```|~~~)/.test(line)) inFence = !inFence;
    if (!inFence && line.startsWith("## ")) {
      if (current) sections.push(current);
      current = { heading: line.slice(3).trim(), body: "" };
    } else if (current) {
      current.body += `${line}\n`;
    } else if (line.startsWith("# ")) {
      title = line;
    }
  }
  if (current) sections.push(current);
  return { title, sections: sections.map((s) => ({ ...s, body: s.body.trim() })) };
}

const DECISIONS = "Decisions";

/**
 * The generated design, with the existing Decisions section and any section
 * the generator doesn't write kept as they are (extra sections go before
 * Decisions, in their existing order).
 */
export function mergeDesign(generated: string, existing: string | undefined): string {
  if (!existing?.trim()) return generated;
  const fresh = splitSections(generated);
  const old = splitSections(existing);
  const known = new Set(fresh.sections.map((s) => s.heading.toLowerCase()));
  const extra = old.sections.filter((s) => !known.has(s.heading.toLowerCase()));
  const oldDecisions = old.sections.find((s) => s.heading.toLowerCase() === DECISIONS.toLowerCase());
  const out: Section[] = [];
  for (const s of fresh.sections) {
    if (s.heading === DECISIONS) {
      out.push(...extra);
      out.push(oldDecisions?.body ? { heading: s.heading, body: oldDecisions.body } : s);
    } else {
      out.push(s);
    }
  }
  if (!fresh.sections.some((s) => s.heading === DECISIONS)) out.push(...extra);
  return `${fresh.title}\n\n${out.map((s) => `## ${s.heading}\n\n${s.body}`).join("\n\n")}\n`;
}

type Task = { checked: boolean; text: string; more: string[] };
type Group = { key: string; title: string; tasks: Task[]; intro: string[] };

const GROUP = /^## (?:\d+\.\s*)?(.*)$/;
const TASK = /^- \[( |x|X)\]\s*(?:\d+(?:\.\d+)*\.?\s+)?(.*)$/;

/** A use case's group is keyed by its id, so a new release label doesn't orphan it; other groups by title. */
const keyOf = (title: string) => /^(UC-\d+):/.exec(title)?.[1] ?? title.trim().toLowerCase();

function parseTasks(markdown: string): { title: string; groups: Group[] } {
  const groups: Group[] = [];
  let title = "";
  let group: Group | null = null;
  for (const line of markdown.replace(/\r\n/g, "\n").split("\n")) {
    const heading = GROUP.exec(line);
    if (heading) {
      group = { key: keyOf(heading[1]), title: heading[1].trim(), tasks: [], intro: [] };
      groups.push(group);
      continue;
    }
    if (!group) {
      if (line.startsWith("# ")) title = line;
      continue;
    }
    const task = TASK.exec(line);
    if (task) group.tasks.push({ checked: task[1] !== " ", text: task[2].trim(), more: [] });
    else if (line.trim() && group.tasks.length) group.tasks[group.tasks.length - 1].more.push(line);
    else if (line.trim()) group.intro.push(line);
  }
  return { title, groups };
}

const sameTask = (a: string, b: string) => a.replace(/\s+/g, " ").trim() === b.replace(/\s+/g, " ").trim();

export type TasksMerge = { markdown: string; dropped: string[] };

/**
 * The generated tasks, with every tick kept, tasks added to a group kept after
 * its generated tasks, and groups the generator doesn't write kept before the
 * checks. The group of a use case that no longer exists is dropped; its added
 * tasks are reported in `dropped`.
 */
export function mergeTasks(generated: string, existing: string | undefined): TasksMerge {
  if (!existing?.trim()) return { markdown: generated, dropped: [] };
  const fresh = parseTasks(generated);
  const old = parseTasks(existing);
  const freshKeys = new Set(fresh.groups.map((g) => g.key));
  const dropped: string[] = [];

  const merged: Group[] = fresh.groups.map((g) => {
    const before = old.groups.find((o) => o.key === g.key);
    if (!before) return g;
    const tasks = g.tasks.map((t) => {
      const match = before.tasks.find((o) => sameTask(o.text, t.text));
      return match ? { ...t, checked: match.checked, more: match.more } : t;
    });
    const added = before.tasks.filter((o) => !g.tasks.some((t) => sameTask(o.text, t.text)) && !isGenerated(o.text));
    return { ...g, intro: before.intro, tasks: [...tasks, ...added] };
  });

  const custom = old.groups.filter((o) => !freshKeys.has(o.key) && !/^UC-\d+$/.test(o.key));
  for (const o of old.groups.filter((o) => !freshKeys.has(o.key) && /^UC-\d+$/.test(o.key))) {
    dropped.push(...o.tasks.filter((t) => !isGenerated(t.text)).map((t) => `${o.title}: ${t.text}`));
  }
  const checksAt = merged.findIndex((g) => g.key === "checks");
  const at = checksAt === -1 ? merged.length : checksAt;
  merged.splice(at, 0, ...custom);

  const body = merged
    .map((g, i) => {
      const n = i + 1;
      const intro = g.intro.length ? `${g.intro.join("\n")}\n\n` : "";
      const tasks = g.tasks.map((t, j) => [`- [${t.checked ? "x" : " "}] ${n}.${j + 1} ${t.text}`, ...t.more].join("\n")).join("\n");
      return `## ${n}. ${g.title}\n\n${intro}${tasks}`;
    })
    .join("\n\n");
  return { markdown: `${fresh.title}\n\n${body}\n`, dropped };
}

/**
 * Tasks the generator writes, recognised by their wording, so a stale
 * generated task (its requirement renamed or removed) isn't kept as an addition.
 */
function isGenerated(text: string): boolean {
  return (
    /^Implement ".*" \([a-z0-9-]+\) and verify its scenarios pass as tests$/.test(text) ||
    /^Enforce BR-\d+ where UC-\d+ applies it and verify a test named after BR-\d+ passes$/.test(text) ||
    /^Verify the UC-\d+ main flow end to end$/.test(text) ||
    /^Run `openspec validate \S+ --strict` and verify it passes$/.test(text)
  );
}
