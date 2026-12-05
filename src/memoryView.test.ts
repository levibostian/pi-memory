/**
 * `/memory-view` output and scoping. The command itself only reads the store and
 * writes this string, so the format is pinned here.
 */
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  factLabel,
  projectFacts,
  projectLessons,
  renderProjectMemoryView,
} from "./memoryView.js";
import type { LessonEntry, SemanticEntry } from "./store.js";

function fact(key: string, value: string, overrides: Partial<SemanticEntry> = {}): SemanticEntry {
  return {
    key,
    value,
    confidence: 0.95,
    source: "user",
    created_at: "2026-12-01 10:00:00",
    updated_at: "2026-12-04 13:57:10",
    ...overrides,
  };
}

function lesson(rule: string, overrides: Partial<LessonEntry> = {}): LessonEntry {
  return {
    id: "abc12345",
    rule,
    category: "general",
    source: "consolidation",
    negative: false,
    created_at: "2026-12-02 09:00:00",
    project: "rosie",
    ...overrides,
  };
}

describe("projectFacts", () => {
  it("keeps only facts whose second key segment is the slug", () => {
    const facts = [
      fact("project.pi.architecture", "pi facts"),
      fact("project.pipefittingjobs.jobs", "other project"),
      fact("pref.editor", "nvim"),
    ];
    assert.deepEqual(projectFacts(facts, "pi").map((f) => f.key), ["project.pi.architecture"]);
  });

  it("returns nothing without a slug", () => {
    assert.deepEqual(projectFacts([fact("project.pi.architecture", "x")], ""), []);
  });
});

describe("projectLessons", () => {
  it("keeps this project's lessons and drops global or foreign ones", () => {
    const lessons = [
      lesson("rosie rule", { project: "rosie" }),
      lesson("global rule", { project: null }),
      lesson("other rule", { project: "decaf" }),
    ];
    assert.deepEqual(projectLessons(lessons, "rosie").map((l) => l.rule), ["rosie rule"]);
  });
});

describe("factLabel", () => {
  it("drops the project prefix", () => {
    assert.equal(factLabel("project.rosie.di", "rosie"), "di");
  });

  it("leaves a key outside the prefix alone", () => {
    assert.equal(factLabel("project.other.di", "rosie"), "project.other.di");
  });
});

describe("renderProjectMemoryView", () => {
  const generatedAt = new Date("2026-12-05T12:00:00.000Z");

  it("renders facts, lessons, and provenance", () => {
    const markdown = renderProjectMemoryView({
      slug: "rosie",
      projectRoot: "/Users/levi/code/rosie",
      dbPath: "/Users/levi/.pi/memory/memory.db",
      facts: [fact("project.rosie.di", "Effect DI only")],
      lessons: [lesson("Never use util classes", { category: "style", negative: true })],
      generatedAt,
    });

    assert.match(markdown, /^# Memory for rosie$/m);
    assert.match(markdown, /- Project root: `\/Users\/levi\/code\/rosie`/);
    assert.match(markdown, /- 1 project fact, 1 project lesson/);
    assert.match(markdown, /- \*\*`di`\*\* — Effect DI only/);
    assert.match(markdown, /confidence 0\.95 · source user · updated 2026-12-04 13:57:10/);
    assert.match(markdown, /- ❌ \*\*\[style\]\*\* Never use util classes/);
    assert.match(markdown, /source consolidation · created 2026-12-02 09:00:00/);
    assert.match(markdown, /Generated: 2026-12-05T12:00:00\.000Z/);
  });

  it("says so when a project has no memories yet", () => {
    const markdown = renderProjectMemoryView({
      slug: "rosie",
      projectRoot: "/Users/levi/code/rosie",
      dbPath: "/Users/levi/.pi/memory/memory.db",
      facts: [],
      lessons: [],
      generatedAt,
    });

    assert.match(markdown, /- 0 project facts, 0 project lessons/);
    assert.match(markdown, /_No project-scoped facts yet\._/);
    assert.match(markdown, /_No lessons learned in this project yet\._/);
  });
});
