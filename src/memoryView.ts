/**
 * Rendering for the `/memory-view` command.
 *
 * The command only gathers store rows and writes whatever `renderProjectMemoryView`
 * returns, so the output format lives here where a unit test can pin it down.
 *
 * Scope is deliberately narrow: facts under `project.<slug>.*` and lessons whose
 * `project` column equals the slug. Global preferences (`pref.*`, `tool.*`,
 * `user.*`) and lessons extracted without a project are injected separately and
 * are not part of "this project's memories".
 */
import type { LessonEntry, SemanticEntry } from "./store.js";
import { isProjectFact } from "./injector.js";

export interface ProjectMemoryView {
  slug: string;
  projectRoot: string;
  dbPath: string;
  facts: SemanticEntry[];
  lessons: LessonEntry[];
  generatedAt?: Date;
}

/** Facts that belong to `slug`, keeping the store's newest-first order. */
export function projectFacts(facts: readonly SemanticEntry[], slug: string): SemanticEntry[] {
  return slug ? facts.filter((f) => isProjectFact(f.key, slug)) : [];
}

/** Lessons extracted from `slug`. Global (project-less) lessons are excluded. */
export function projectLessons(lessons: readonly LessonEntry[], slug: string): LessonEntry[] {
  return slug ? lessons.filter((l) => l.project === slug) : [];
}

/** `project.<slug>.architecture` → `architecture`, for a heading that reads. */
export function factLabel(key: string, slug: string): string {
  const prefix = `project.${slug}.`;
  return key.startsWith(prefix) ? key.slice(prefix.length) : key;
}

function meta(parts: (string | undefined | null)[]): string {
  return parts.filter(Boolean).join(" · ");
}

/** The markdown a `/memory-view` run opens in the editor. */
export function renderProjectMemoryView(view: ProjectMemoryView): string {
  const { slug, projectRoot, dbPath, facts, lessons } = view;
  const generatedAt = view.generatedAt ?? new Date();

  const lines: string[] = [
    `# Memory for ${slug}`,
    "",
    `- Project root: \`${projectRoot}\``,
    `- Store: \`${dbPath}\``,
    `- Generated: ${generatedAt.toISOString()}`,
    `- ${facts.length} project fact${facts.length === 1 ? "" : "s"}, ${lessons.length} project lesson${lessons.length === 1 ? "" : "s"}`,
    "",
    "Only memories scoped to this project are listed. Global preferences and tool",
    "notes are injected separately — use `memory_search` for those.",
    "",
    "## Project facts",
    "",
  ];

  if (facts.length === 0) {
    lines.push("_No project-scoped facts yet._", "");
  } else {
    for (const fact of facts) {
      lines.push(
        `- **\`${factLabel(fact.key, slug)}\`** — ${fact.value}`,
        `  ${meta([`confidence ${fact.confidence}`, `source ${fact.source}`, `updated ${fact.updated_at}`])}`,
      );
    }
    lines.push("");
  }

  lines.push("## Project lessons", "");

  if (lessons.length === 0) {
    lines.push("_No lessons learned in this project yet._", "");
  } else {
    for (const lesson of lessons) {
      lines.push(
        `- ${lesson.negative ? "❌" : "✅"} **[${lesson.category}]** ${lesson.rule}`,
        `  ${meta([`source ${lesson.source}`, `created ${lesson.created_at}`])}`,
      );
    }
    lines.push("");
  }

  return lines.join("\n");
}
